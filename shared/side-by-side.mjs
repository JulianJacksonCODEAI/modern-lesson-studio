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
