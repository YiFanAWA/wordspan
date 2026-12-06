// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Planks the bridge needs before the walker can cross the river. */
export const GAP_PLANKS = 28;
/** Words the player gets to lay the whole bridge. */
export const MAX_WORDS = 8;
/** Letters in the hand. */
export const HAND_SIZE = 7;
/** Shortest word the bridge accepts. */
export const MIN_WORD = 3;
/** Fresh hands per game (the R key / NEW LETTERS button). */
export const REDRAWS = 2;

/** Bonus points: a long word, a rare letter, a double joint. */
export const BONUS = { longWord: 2, longWordAt: 5, rareLetter: 3, doubleJoint: 2 };
export const RARE_LETTERS = new Set(['Q', 'Z', 'X', 'J']);

/** How the hand is dealt: letter weights follow rough English frequency. */
export const LETTER_WEIGHTS = [
  ['E', 12], ['T', 9], ['A', 8], ['O', 8], ['I', 7], ['N', 7], ['S', 6], ['H', 6],
  ['R', 6], ['D', 4], ['L', 4], ['U', 3], ['C', 3], ['M', 2], ['W', 2], ['F', 2],
  ['G', 2], ['Y', 2], ['P', 2], ['B', 2], ['V', 1], ['K', 1], ['J', 1], ['X', 1],
  ['Q', 1], ['Z', 1],
];
export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export const PALETTE = {
  paper: '#f6efdc',
  paperDark: '#efe4c8',
  ink: '#2b2620',
  muted: '#7a6f5c',
  river: '#3e7d8c',
  riverDeep: '#2f6470',
  cliff: '#b98a56',
  cliffDark: '#8f6a3e',
  plank: '#8a5a2b',
  plankDark: '#6e4520',
  tile: '#fffdf4',
  tileUsed: '#e3d9bd',
  accent: '#d95f2b',
  good: '#3e7d4e',
  bad: '#b23a2e',
  gold: '#c9a227',
  panel: '#fffaf0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordspan.best';
