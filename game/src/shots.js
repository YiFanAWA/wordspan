// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh bridge, steered by a simple autopilot (always lay the
// highest-scoring word the hand allows; draw fresh letters when none fits), so the
// frame is what a short game really looks like and the same seed always gives the
// same frame.
import { findPlayable } from './bridge.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Lay one word the autopilot's way; returns false when it cannot move at all. */
function autopilotMove(bridge) {
  const state = bridge.state;
  if (state.over) return false;
  const options = findPlayable(state.hand, state.played.length === 0 ? null : state.played[state.played.length - 1].word);
  if (options.length === 0) {
    if (state.redrawsLeft > 0) {
      bridge.redraw();
      return true;
    }
    return false;
  }
  const word = options[0];
  for (const ch of word) bridge.typeLetter(ch);
  bridge.submit();
  return true;
}

export function stageShot(name, bridge) {
  bridge.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Three words in: the bridge half built, the joint rule visible, feedback on screen.
    let guard = 0;
    while (bridge.state.played.length < 3 && !bridge.state.over && guard < 40) {
      if (!autopilotMove(bridge)) break;
      guard += 1;
    }
    return { screen: SCREEN_PLAY, best: bridge.state.score };
  }
  // End: play to the end of the round, win or lose.
  let guard = 0;
  while (!bridge.state.over && guard < 60) {
    if (!autopilotMove(bridge)) break;
    guard += 1;
  }
  return { screen: SCREEN_OVER, best: bridge.state.score };
}
