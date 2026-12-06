// WORDSPAN's rules, as pure state: no canvas, no DOM. A hand of letter tiles, a word
// that must share a letter with the word before it (the joint that bolts the new planks
// to the old ones), and a bridge that grows one plank per letter. Cross the gap in the
// words you are given, or the river wins.
import { BONUS, GAP_PLANKS, HAND_SIZE, LETTER_WEIGHTS, MAX_WORDS, MIN_WORD, RARE_LETTERS, REDRAWS, VOWELS } from './config.js';
import { WORD_SET } from './words.js';

export const EVENT_NONE = 0;
export const EVENT_WORD = 1;
export const EVENT_WIN = 2;
export const EVENT_LOSE = 4;

/** The joint: letters the new word shares with the word before it. */
export function jointLetters(word, prevWord) {
  if (!prevWord) return [];
  const prev = new Set(prevWord);
  const seen = new Set();
  const out = [];
  for (const ch of word) {
    if (prev.has(ch) && !seen.has(ch)) {
      seen.add(ch);
      out.push(ch);
    }
  }
  return out;
}

/** Points for a word: one per letter, plus the bonuses. */
export function scoreWord(word, joint) {
  let points = word.length;
  if (word.length >= BONUS.longWordAt) points += BONUS.longWord;
  if ([...word].some((ch) => RARE_LETTERS.has(ch))) points += BONUS.rareLetter;
  if (joint.length >= 2) points += BONUS.doubleJoint;
  return points;
}

/** Can `hand` (an array of letters) spell `word`? Letters are spent one each. */
export function handCanSpell(hand, word) {
  const counts = new Map();
  for (const ch of hand) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  for (const ch of word) {
    const left = counts.get(ch) ?? 0;
    if (left === 0) return false;
    counts.set(ch, left - 1);
  }
  return true;
}

/** Every word in the list the hand can spell and the joint rule allows, longest first. */
export function findPlayable(hand, prevWord) {
  const upper = hand.map((ch) => ch.toUpperCase());
  const out = [];
  for (const word of WORD_SET) {
    if (word.length < MIN_WORD) continue;
    if (!handCanSpell(upper, word.toUpperCase())) continue;
    if (prevWord && jointLetters(word.toUpperCase(), prevWord).length === 0) continue;
    out.push(word.toUpperCase());
  }
  out.sort((a, b) => scoreWord(b, jointLetters(b, prevWord)) - scoreWord(a, jointLetters(a, prevWord)) || b.length - a.length);
  return out;
}

/** Draw a weighted letter from the bag. */
function drawLetter(rng) {
  let total = 0;
  for (const [, weight] of LETTER_WEIGHTS) total += weight;
  let roll = rng.next() * total;
  for (const [letter, weight] of LETTER_WEIGHTS) {
    roll -= weight;
    if (roll <= 0) return letter;
  }
  return 'E';
}

/** A fresh hand of 7 tiles, always with at least two vowels so a word is possible. */
export function dealHand(rng) {
  const hand = [];
  for (let index = 0; index < HAND_SIZE; index += 1) hand.push(drawLetter(rng));
  let vowels = hand.filter((ch) => VOWELS.has(ch)).length;
  while (vowels < 2) {
    const spot = rng.int(HAND_SIZE);
    if (!VOWELS.has(hand[spot])) {
      hand[spot] = rng.pick([...VOWELS]);
      vowels += 1;
    }
  }
  return hand;
}

export function createBridge(rng) {
  const state = {
    hand: dealHand(rng),
    /** Indices into the hand, in the order the player picked them. */
    picked: [],
    played: [],
    planks: 0,
    score: 0,
    wordsLeft: MAX_WORDS,
    redrawsLeft: REDRAWS,
    over: null,
    loseReason: '',
    feedback: { text: 'Spell a word from your tiles. Each letter lays one plank.', kind: 'info' },
  };

  function prevWord() {
    return state.played.length === 0 ? null : state.played[state.played.length - 1].word;
  }

  function refreshHand(usedIndices) {
    const used = new Set(usedIndices);
    state.hand = state.hand.map((ch, index) => (used.has(index) ? drawLetter(rng) : ch));
    let vowels = state.hand.filter((ch) => VOWELS.has(ch)).length;
    let guard = 0;
    while (vowels < 2 && guard < 20) {
      const spot = rng.int(HAND_SIZE);
      if (!VOWELS.has(state.hand[spot])) {
        state.hand[spot] = rng.pick([...VOWELS]);
        vowels += 1;
      }
      guard += 1;
    }
  }

  /** No word left to play and no fresh hand to draw: the river wins. */
  function checkStuck() {
    if (state.over) return;
    if (findPlayable(state.hand, prevWord()).length === 0 && state.redrawsLeft === 0) {
      state.over = 'lose';
      state.loseReason = 'No word left in these tiles, and no fresh letters to draw.';
      state.feedback = { text: state.loseReason, kind: 'bad' };
    }
  }

  return {
    state,

    reset() {
      state.hand = dealHand(rng);
      state.picked = [];
      state.played = [];
      state.planks = 0;
      state.score = 0;
      state.wordsLeft = MAX_WORDS;
      state.redrawsLeft = REDRAWS;
      state.over = null;
      state.loseReason = '';
      state.feedback = { text: 'Spell a word from your tiles. Each letter lays one plank.', kind: 'info' };
    },

    /** The word the player has picked so far, as a string. */
    currentWord() {
      return state.picked.map((index) => state.hand[index]).join('');
    },

    /** Pick a tile (by index) into the word, or unpick it if it is already in. */
    toggleTile(index) {
      if (state.over) return;
      const at = state.picked.indexOf(index);
      if (at >= 0) state.picked.splice(at, 1);
      else if (state.picked.length < 7) state.picked.push(index);
    },

    /** Pick the first unused tile holding `letter`, for keyboard play. */
    typeLetter(letter) {
      if (state.over) return false;
      const upper = letter.toUpperCase();
      for (let index = 0; index < state.hand.length; index += 1) {
        if (state.hand[index] === upper && !state.picked.includes(index)) {
          state.picked.push(index);
          return true;
        }
      }
      return false;
    },

    backspace() {
      state.picked.pop();
    },

    clearWord() {
      state.picked = [];
    },

    /** Swap the whole hand for fresh letters. Returns false when none are left. */
    redraw() {
      if (state.over || state.redrawsLeft <= 0) return false;
      state.redrawsLeft -= 1;
      state.hand = dealHand(rng);
      state.picked = [];
      state.feedback = { text: `Fresh letters! ${state.redrawsLeft} redraw${state.redrawsLeft === 1 ? '' : 's'} left.`, kind: 'info' };
      checkStuck();
      return true;
    },

    /** Lay the picked word as planks. Returns an event flag. */
    submit() {
      if (state.over) return EVENT_NONE;
      const word = this.currentWord();
      if (word.length < MIN_WORD) {
        state.feedback = { text: `Too short — words need at least ${MIN_WORD} letters.`, kind: 'bad' };
        return EVENT_NONE;
      }
      if (!WORD_SET.has(word.toLowerCase())) {
        state.feedback = { text: `${word} is not in the word list. Try another.`, kind: 'bad' };
        return EVENT_NONE;
      }
      const prev = prevWord();
      const joint = jointLetters(word, prev);
      if (prev && joint.length === 0) {
        state.feedback = { text: `No joint! ${word} must share a letter with ${prev}.`, kind: 'bad' };
        return EVENT_NONE;
      }
      const points = scoreWord(word, joint);
      const used = [...state.picked];
      state.played.push({ word, joint, planks: word.length, points });
      state.planks += word.length;
      state.score += points;
      state.wordsLeft -= 1;
      state.picked = [];
      refreshHand(used);
      const jointNote = joint.length > 0 ? ` Joint on ${joint.join(', ')}.` : '';
      const bonusNote = points > word.length ? ` (+${points - word.length} bonus)` : '';
      if (state.planks >= GAP_PLANKS) {
        state.over = 'win';
        state.feedback = { text: `${word} lays ${word.length} planks — the bridge is done!${jointNote}`, kind: 'good' };
        return EVENT_WORD | EVENT_WIN;
      }
      if (state.wordsLeft === 0) {
        state.over = 'lose';
        state.loseReason = `Out of words — the bridge stopped at ${state.planks} of ${GAP_PLANKS} planks.`;
        state.feedback = { text: `${word} lays ${word.length} planks.${jointNote}${bonusNote} ${state.loseReason}`, kind: 'bad' };
        return EVENT_WORD | EVENT_LOSE;
      }
      state.feedback = { text: `${word} lays ${word.length} planks.${jointNote}${bonusNote} ${state.planks} of ${GAP_PLANKS} done.`, kind: 'good' };
      checkStuck();
      if (state.over === 'lose') return EVENT_WORD | EVENT_LOSE;
      return EVENT_WORD;
    },
  };
}
