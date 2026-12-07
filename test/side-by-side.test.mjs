import test from 'node:test';
import assert from 'node:assert/strict';
import {halves, sideBySide} from '../shared/side-by-side.mjs';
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
