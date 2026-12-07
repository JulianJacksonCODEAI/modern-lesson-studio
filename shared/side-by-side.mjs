// Puts the imported deck and the Level Builder lesson in two windows, half the screen each, so the slides can be
// compared with the editor (tester feedback, 2026-12-04: they were in different tabs). Uses the windows API, which
// needs no extra permission, and only moves and resizes windows: nothing on either page changes.
import {tabKey} from './link-field.mjs';

// screen: the side panel's window.screen (the display Lesson Studio is on).
export function halves({availLeft = 0, availTop = 0, availWidth, availHeight}) {
  const half = Math.floor(availWidth / 2);
  return {
    left: {left: availLeft, top: availTop, width: half, height: availHeight},
    right: {
      left: availLeft + half,
      top: availTop,
      width: availWidth - half,
      height: availHeight,
    },
  };
}

// Deck on the left, lesson on the right. The deck's tab moves to its own window if it shares the lesson's window;
// a closed deck opens from its link. Windows are set to normal first, since a maximized window ignores sizes.
export async function sideBySide({deckUrl, lessonTabId, screen, api}) {
  const deckKey = tabKey('slides', deckUrl);
  if (!deckKey) {
    throw Error('Import a Slides deck first.');
  }
  const {left, right} = halves(screen);
  const lessonTab = await api.tabs.get(lessonTabId);
  const deckTabs = (await api.tabs.query({})).filter(
    t => tabKey('slides', t.url) === deckKey
  );
  const deck =
    deckTabs.find(t => t.windowId !== lessonTab.windowId) || deckTabs[0];
  const place = async (windowId, bounds) => {
    await api.windows.update(windowId, {state: 'normal'});
    await api.windows.update(windowId, bounds);
  };
  if (!deck) {
    await api.windows.create({url: deckUrl, ...left});
  } else if (deck.windowId === lessonTab.windowId) {
    await api.windows.create({tabId: deck.id, ...left});
  } else {
    await place(deck.windowId, left);
    await api.tabs.update(deck.id, {active: true});
  }
  await place(lessonTab.windowId, right);
  await api.tabs.update(lessonTabId, {active: true});
  await api.windows.update(lessonTab.windowId, {focused: true});
}

// ---- View menu (tester feedback, 2026-12-07): four ways to see the deck and the lesson next to the panel ----
// lesson: the lesson tab in front. slides: the deck tab in front, in the lesson's window. split: the deck and the
// lesson in one window with Chrome's split view (deck left). windows: two windows, as sideBySide above.
// Window sizes are left as they are, except in Two windows.
export const VIEWS = ['lesson', 'slides', 'split', 'windows'];
const NONE = -1; // tabs.SPLIT_VIEW_ID_NONE and tabGroups.TAB_GROUP_ID_NONE

// Chrome 155+ can put two tabs in one split view; Firefox and older Chrome can't yet.
export const canSplit = api =>
  typeof api?.tabs?.createSplit === 'function' &&
  typeof api?.tabs?.unsplit === 'function';
const inSplit = tab => tab?.splitViewId != null && tab.splitViewId !== NONE;

// Separates any split view the given tabs are in, so they can move between windows.
async function unsplit(api, tabs) {
  if (typeof api.tabs.unsplit !== 'function') {
    return;
  }
  const ids = new Set(tabs.filter(inSplit).map(t => t.splitViewId));
  for (const id of ids) {
    await api.tabs.unsplit(id);
  }
}

// Moves the deck tab into the lesson's window, just left of the lesson tab. Returns the fresh tabs.
async function deckBeside(api, deckId, lessonId) {
  let deck = await api.tabs.get(deckId),
    lesson = await api.tabs.get(lessonId);
  const same = deck.windowId === lesson.windowId;
  if (!same || deck.index !== lesson.index - 1) {
    // Within one window, the index is where the tab ends up after it leaves its old place.
    const index =
      same && deck.index < lesson.index ? lesson.index - 1 : lesson.index;
    await api.tabs.move(deckId, {windowId: lesson.windowId, index});
    deck = await api.tabs.get(deckId);
    lesson = await api.tabs.get(lessonId);
  }
  return {deck, lesson};
}

export async function showView(view, {deckUrl, lessonTabId, screen, api}) {
  if (!VIEWS.includes(view)) {
    throw Error('Unknown view: ' + view);
  }
  let lesson = await api.tabs.get(lessonTabId);
  const focusLesson = async () => {
    await api.tabs.update(lessonTabId, {active: true});
    await api.windows.update(lesson.windowId, {focused: true});
  };
  if (view === 'lesson') {
    await unsplit(api, [lesson]);
    return focusLesson();
  }
  const deckKey = tabKey('slides', deckUrl);
  if (!deckKey) {
    throw Error('Import a Slides deck first.');
  }
  const deckTabs = (await api.tabs.query({})).filter(
    t => tabKey('slides', t.url) === deckKey
  );
  const deck =
    deckTabs.find(t => t.windowId === lesson.windowId) || deckTabs[0];
  if (view === 'split' && !canSplit(api)) {
    throw Error(
      "This browser can't show two tabs in one window. Choose Two windows instead."
    );
  }
  if (
    view === 'split' &&
    inSplit(deck) &&
    deck.splitViewId === lesson.splitViewId
  ) {
    return focusLesson();
  }
  await unsplit(api, [lesson, deck].filter(Boolean));
  if (view === 'windows') {
    return sideBySide({deckUrl, lessonTabId, screen, api});
  }
  lesson = await api.tabs.get(lessonTabId);
  if (view === 'slides') {
    if (deck) {
      await deckBeside(api, deck.id, lessonTabId);
      await api.tabs.update(deck.id, {active: true});
    } else {
      await api.tabs.create({
        url: deckUrl,
        windowId: lesson.windowId,
        index: lesson.index,
        active: true,
      });
    }
    return api.windows.update(lesson.windowId, {focused: true});
  }
  // split: the deck goes just left of the lesson, so it shows on the left. Both tabs must match in pinned and
  // tab-group state, so the deck takes the lesson's.
  if (!deck) {
    await api.tabs.create({
      url: deckUrl,
      splitWithTabId: lessonTabId,
      index: lesson.index,
    });
    return focusLesson();
  }
  let placed = await deckBeside(api, deck.id, lessonTabId);
  if (placed.deck.pinned !== placed.lesson.pinned) {
    await api.tabs.update(deck.id, {pinned: placed.lesson.pinned});
    placed = await deckBeside(api, deck.id, lessonTabId);
  }
  const group = placed.lesson.groupId ?? NONE;
  if ((placed.deck.groupId ?? NONE) !== group) {
    if (group === NONE) {
      await api.tabs.ungroup(deck.id);
    } else {
      await api.tabs.group({groupId: group, tabIds: [deck.id]});
    }
    await deckBeside(api, deck.id, lessonTabId);
  }
  await api.tabs.createSplit([deck.id, lessonTabId]);
  return focusLesson();
}
