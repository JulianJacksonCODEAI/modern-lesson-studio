import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canSplit,
  halves,
  showView,
  sideBySide,
} from '../shared/side-by-side.mjs';
import {slideFinder} from '../shared/lesson-view.mjs';

const DECK = 'https://docs.google.com/presentation/d/1AbCdEfGhIjKlMnOp/edit';
const screen = {availLeft: 0, availTop: 0, availWidth: 1921, availHeight: 1040};

function fakeApi(tabs) {
  const calls = [];
  let nextWindow = 100;
  return {
    calls,
    tabs: {
      get: async id => tabs.find(t => t.id === id),
      query: async () => tabs,
      update: async (id, props) => calls.push(['tab', id, props]),
    },
    windows: {
      create: async props => {
        calls.push(['create', props]);
        return {id: nextWindow++};
      },
      update: async (id, props) => calls.push(['window', id, props]),
    },
  };
}

test('halves split the screen into a left and a right window', () => {
  assert.deepEqual(halves(screen), {
    left: {left: 0, top: 0, width: 960, height: 1040},
    right: {left: 960, top: 0, width: 961, height: 1040},
  });
});

test('a deck in the lesson window moves to its own left window; the lesson goes right', async () => {
  const api = fakeApi([
    {id: 1, windowId: 7, url: DECK + '#slide=id.p3'},
    {
      id: 2,
      windowId: 7,
      url: 'https://levelbuilder-studio.code.org/lessons/5/edit',
    },
  ]);
  await sideBySide({deckUrl: DECK, lessonTabId: 2, screen, api});
  assert.deepEqual(api.calls, [
    ['create', {tabId: 1, left: 0, top: 0, width: 960, height: 1040}],
    ['window', 7, {state: 'normal'}],
    ['window', 7, {left: 960, top: 0, width: 961, height: 1040}],
    ['tab', 2, {active: true}],
    ['window', 7, {focused: true}],
  ]);
});

test('a deck in another window is resized; a closed deck opens from its link', async () => {
  const lesson = {
    id: 2,
    windowId: 7,
    url: 'https://levelbuilder-studio.code.org/lessons/5/edit',
  };
  const other = fakeApi([{id: 1, windowId: 8, url: DECK}, lesson]);
  await sideBySide({deckUrl: DECK, lessonTabId: 2, screen, api: other});
  assert.deepEqual(other.calls.slice(0, 3), [
    ['window', 8, {state: 'normal'}],
    ['window', 8, {left: 0, top: 0, width: 960, height: 1040}],
    ['tab', 1, {active: true}],
  ]);
  const closed = fakeApi([lesson]);
  await sideBySide({deckUrl: DECK, lessonTabId: 2, screen, api: closed});
  assert.deepEqual(closed.calls[0], [
    'create',
    {url: DECK, left: 0, top: 0, width: 960, height: 1040},
  ]);
  await assert.rejects(
    sideBySide({deckUrl: '', lessonTabId: 2, screen, api: closed}),
    /Import a Slides deck/
  );
});

// A browser with real tab order: move() re-indexes windows, createSplit() pairs two adjacent tabs.
function browser(tabs, {split = true} = {}) {
  const calls = [];
  let nextId = 50,
    nextWindow = 100,
    nextSplit = 1;
  const order = windowId =>
    tabs.filter(t => t.windowId === windowId).sort((a, b) => a.index - b.index);
  const reindex = windowId => order(windowId).forEach((t, i) => (t.index = i));
  const insert = (tab, windowId, index) => {
    const list = order(windowId).filter(t => t !== tab);
    list.splice(index, 0, tab);
    tab.windowId = windowId;
    list.forEach((t, i) => (t.index = i));
  };
  const get = id => tabs.find(t => t.id === id);
  const api = {
    calls,
    tabs: {
      get: async id => ({...get(id)}),
      query: async () => tabs.map(t => ({...t})),
      update: async (id, props) => {
        calls.push(['tab', id, props]);
        Object.assign(
          get(id),
          props.pinned === undefined ? {} : {pinned: props.pinned}
        );
      },
      move: async (id, {windowId, index}) => {
        calls.push(['move', id, {windowId, index}]);
        const tab = get(id),
          from = tab.windowId;
        insert(tab, windowId, index);
        reindex(from);
      },
      create: async props => {
        calls.push(['newtab', props]);
        const tab = {
          id: nextId++,
          url: props.url,
          pinned: false,
          groupId: -1,
          splitViewId: -1,
        };
        tabs.push(tab);
        const near = get(props.splitWithTabId);
        insert(
          tab,
          props.windowId ?? near.windowId,
          props.index ?? near.index + 1
        );
        if (near) {
          tab.splitViewId = near.splitViewId = nextSplit++;
        }
        return {...tab};
      },
      group: async ({groupId, tabIds}) => {
        calls.push(['group', groupId, tabIds]);
        tabIds.forEach(id => (get(id).groupId = groupId));
      },
      ungroup: async id => {
        calls.push(['ungroup', id]);
        get(id).groupId = -1;
      },
    },
    windows: {
      create: async props => {
        calls.push(['window-create', props]);
        if (props.tabId) {
          const from = get(props.tabId).windowId;
          insert(get(props.tabId), nextWindow, 0);
          reindex(from);
        }
        return {id: nextWindow++};
      },
      update: async (id, props) => calls.push(['window', id, props]),
    },
  };
  if (split) {
    api.tabs.createSplit = async ids => {
      calls.push(['split', ids]);
      const [a, b] = ids.map(get);
      assert.equal(a.windowId, b.windowId, 'split tabs share a window');
      assert.equal(
        Math.abs(a.index - b.index),
        1,
        'split tabs are next to each other'
      );
      assert.equal(a.pinned, b.pinned, 'split tabs match in pinned state');
      assert.equal(a.groupId, b.groupId, 'split tabs match in tab group');
      a.splitViewId = b.splitViewId = nextSplit++;
      return a.splitViewId;
    };
    api.tabs.unsplit = async id => {
      calls.push(['unsplit', id]);
      tabs.filter(t => t.splitViewId === id).forEach(t => (t.splitViewId = -1));
    };
  }
  return api;
}
const LESSON = 'https://levelbuilder-studio.code.org/lessons/5/edit';
const tab = (id, windowId, index, url, more = {}) => ({
  id,
  windowId,
  index,
  url,
  pinned: false,
  groupId: -1,
  splitViewId: -1,
  ...more,
});
const view = (name, api) =>
  showView(name, {deckUrl: DECK, lessonTabId: 2, screen, api});

test('Lesson view separates a split and puts the lesson tab in front', async () => {
  const api = browser([
    tab(1, 7, 0, DECK, {splitViewId: 3}),
    tab(2, 7, 1, LESSON, {splitViewId: 3}),
  ]);
  await view('lesson', api);
  assert.deepEqual(api.calls, [
    ['unsplit', 3],
    ['tab', 2, {active: true}],
    ['window', 7, {focused: true}],
  ]);
});

test('Slides view brings the deck into the lesson window, left of the lesson, and puts it in front', async () => {
  const api = browser([
    tab(9, 7, 0, 'https://example.org'),
    tab(2, 7, 1, LESSON),
    tab(1, 8, 0, DECK),
  ]);
  await view('slides', api);
  assert.deepEqual(api.calls, [
    ['move', 1, {windowId: 7, index: 1}],
    ['tab', 1, {active: true}],
    ['window', 7, {focused: true}],
  ]);
  const closed = browser([tab(2, 7, 0, LESSON)]);
  await view('slides', closed);
  assert.deepEqual(closed.calls[0], [
    'newtab',
    {url: DECK, windowId: 7, index: 0, active: true},
  ]);
});

test('Split view puts the deck left of the lesson and splits them; a closed deck opens split', async () => {
  const api = browser([
    tab(2, 7, 0, LESSON),
    tab(9, 7, 1, 'https://example.org'),
    tab(1, 7, 2, DECK),
  ]);
  await view('split', api);
  assert.deepEqual(api.calls, [
    ['move', 1, {windowId: 7, index: 0}],
    ['split', [1, 2]],
    ['tab', 2, {active: true}],
    ['window', 7, {focused: true}],
  ]);
  // Already split together: nothing moves.
  api.calls.length = 0;
  await view('split', api);
  assert.deepEqual(
    api.calls.map(c => c[0]),
    ['tab', 'window']
  );

  const closed = browser([tab(2, 7, 0, LESSON)]);
  await view('split', closed);
  assert.deepEqual(closed.calls[0], [
    'newtab',
    {url: DECK, splitWithTabId: 2, index: 0},
  ]);
});

test('Split view gives the deck the lesson tab group and pinned state before splitting', async () => {
  const api = browser([
    tab(2, 7, 0, LESSON, {groupId: 4}),
    tab(1, 8, 0, DECK, {pinned: true}),
  ]);
  await view('split', api);
  assert.deepEqual(
    api.calls.map(c => c[0]),
    ['move', 'tab', 'group', 'split', 'tab', 'window']
  );
  assert.deepEqual(api.calls[1], ['tab', 1, {pinned: false}]);
  assert.deepEqual(api.calls[2], ['group', 4, [1]]);
});

test('Split view says to use Two windows where the browser has no split API', async () => {
  const api = browser([tab(2, 7, 0, LESSON), tab(1, 7, 1, DECK)], {
    split: false,
  });
  assert.equal(canSplit(api), false);
  assert.equal(canSplit(browser([])), true);
  await assert.rejects(view('split', api), /Choose Two windows/);
  await view('slides', api); // the other views still work
});

test('Two windows separates a split first, then moves the deck to its own window', async () => {
  const api = browser([
    tab(1, 7, 0, DECK, {splitViewId: 3}),
    tab(2, 7, 1, LESSON, {splitViewId: 3}),
  ]);
  await view('windows', api);
  assert.deepEqual(api.calls.slice(0, 2), [
    ['unsplit', 3],
    ['window-create', {tabId: 1, left: 0, top: 0, width: 960, height: 1040}],
  ]);
  await assert.rejects(view('nope', api), /Unknown view/);
  await assert.rejects(
    showView('slides', {deckUrl: '', lessonTabId: 2, screen, api}),
    /Import a Slides deck/
  );
});

test('review changes name the slide each section came from, by position', () => {
  const at = slideFinder({
    activities: [{id: 'w'}, {id: 'a'}],
    sections: [
      {id: 's1', activityId: 'w', slide: 2},
      {id: 's2', activityId: 'a', slide: 4},
      {id: 's2#2', activityId: 'a', slide: 4},
      {id: 's3', activityId: 'a', slide: 6},
    ],
  });
  assert.equal(at(0, 0), 2);
  assert.equal(at(1, 1), 4);
  assert.equal(at(1, 2), 6);
  assert.equal(at(2, 0), null);
  assert.equal(slideFinder(null)(0, 0), null);
});
