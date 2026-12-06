// Boot and the one loop: input is drained every frame, the bridge answers in fixed
// steps only when a word is laid (this game has no ticking clock), and the renderer
// paints what is there. The game moves between three screens: title (how to play),
// play, and the end of a round.
//
// ?seed=N fixes the dealt letters. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createBridge, EVENT_LOSE, EVENT_WIN, EVENT_WORD } from './bridge.js';
import { ACTION_BACKSPACE, ACTION_CONFIRM, ACTION_REDRAW, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const bridge = createBridge(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, bridge);
  let painted = 0;
  function paint() {
    renderer.draw(bridge.state, scene.screen, scene.best, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();

  // Screen readers (and anyone watching the page's text) hear the screen changes and
  // each word laid.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    bridge.reset();
    screen = SCREEN_PLAY;
    announce('Playing. Spell a word from your tiles. Each letter lays one plank.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (bridge.state.score > best) {
      best = bridge.state.score;
      saveBest(best);
    }
    announce(bridge.state.over === 'win' ? `You crossed! Score ${bridge.state.score}.` : `The river wins. Score ${bridge.state.score}.`);
  }

  function clickAt(x, y) {
    // Clicks arrive in device pixels; the field is scaled and centred, so map them
    // into the logical 1280x720 field before testing the tile and button rects.
    const view = renderer.view;
    const lx = (x - view.x) / view.scale;
    const ly = (y - view.y) / view.scale;
    const hit = renderer.hit;
    for (const tile of hit.tiles) {
      if (lx >= tile.x && lx <= tile.x + tile.w && ly >= tile.y && ly <= tile.y + tile.h) {
        bridge.toggleTile(tile.index);
        return true;
      }
    }
    for (const button of hit.buttons) {
      if (lx >= button.x && lx <= button.x + button.w && ly >= button.y && ly <= button.y + button.h) {
        if (button.id === 'submit') return 'submit';
        if (button.id === 'clear') {
          bridge.clearWord();
          return true;
        }
        if (button.id === 'redraw') {
          bridge.redraw();
          return true;
        }
      }
    }
    return false;
  }

  function handleInput() {
    const actions = input.takeActions();
    for (const letter of input.takeLetters()) bridge.typeLetter(letter);
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        continue;
      }
      const result = clickAt(click.x, click.y);
      if (result === 'submit') {
        const events = bridge.submit();
        if (events & EVENT_WORD) announce(bridge.state.feedback.text);
        if (events & (EVENT_WIN | EVENT_LOSE)) endGame();
      }
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & (ACTION_CONFIRM | ACTION_RESTART)) startGame();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      const events = bridge.submit();
      if (events & EVENT_WORD) announce(bridge.state.feedback.text);
      if (events & (EVENT_WIN | EVENT_LOSE)) endGame();
    } else if (actions & ACTION_BACKSPACE) {
      bridge.backspace();
    } else if (actions & ACTION_REDRAW) {
      bridge.redraw();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handleInput();
    renderer.draw(bridge.state, screen, best, now / 1000);
  }

  announce('Wordspan. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
