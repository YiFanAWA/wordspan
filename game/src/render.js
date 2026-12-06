// Everything the player sees, painted on one canvas: the how-to-play title screen, the
// river and the growing bridge, the hand of tiles, the feedback on every word, and the
// end of a round. The renderer also remembers where it put the tiles and buttons, so
// clicks land on what they look like.
import { FIELD, GAP_PLANKS, MAX_WORDS, PALETTE, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TILE = 88;
const TILE_GAP = 14;
const RIVER_X = 220;
const RIVER_W = 840;
const CLIFF_TOP = 300;
const RIVER_BOTTOM = 404;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 400} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const hit = { tiles: [], buttons: [] };
  // The logical field stays 1280x720; the canvas fills the window and the field is
  // scaled to fit, centred, so the game looks the same on any window size.
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function drawTopBar(state, best) {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, FIELD.width, 64);
    text(ctx, 'WORDSPAN', 24, 33, 26, '#f6efdc', 800);
    text(ctx, `BRIDGE  ${state.planks} / ${GAP_PLANKS}`, 640, 33, 22, '#f6efdc', 700, 'center');
    text(ctx, `SCORE ${state.score}   BEST ${best}   WORDS ${state.wordsLeft} LEFT`, 1256, 33, 20, '#f6efdc', 600, 'right');
    // Progress bar under the count.
    const barX = 470;
    const barW = 340;
    ctx.fillStyle = '#4a4234';
    roundRect(ctx, barX, 48, barW, 8, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, barX, 48, barW * Math.min(1, state.planks / GAP_PLANKS), 8, 4);
    ctx.fill();
  }

  function drawScene(state, time) {
    // Sky and cliffs.
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 64, FIELD.width, FIELD.height - 64);
    ctx.fillStyle = PALETTE.cliff;
    ctx.fillRect(40, CLIFF_TOP, 180, RIVER_BOTTOM - CLIFF_TOP + 40);
    ctx.fillRect(1060, CLIFF_TOP, 180, RIVER_BOTTOM - CLIFF_TOP + 40);
    ctx.fillStyle = PALETTE.cliffDark;
    ctx.fillRect(40, CLIFF_TOP, 180, 10);
    ctx.fillRect(1060, CLIFF_TOP, 180, 10);
    text(ctx, 'START', 130, 330, 18, '#fffaf0', 700, 'center');
    text(ctx, 'FAR BANK', 1150, 330, 18, '#fffaf0', 700, 'center');
    // The river, with two slow waves.
    ctx.fillStyle = PALETTE.river;
    ctx.fillRect(RIVER_X, CLIFF_TOP + 10, RIVER_W, RIVER_BOTTOM - CLIFF_TOP - 10);
    ctx.strokeStyle = PALETTE.riverDeep;
    ctx.lineWidth = 3;
    for (let row = 0; row < 2; row += 1) {
      const y = CLIFF_TOP + 44 + row * 36;
      ctx.beginPath();
      for (let x = RIVER_X + 8; x <= RIVER_X + RIVER_W - 8; x += 16) {
        const wave = Math.sin((x + time * 40) / 48 + row * 2) * 4;
        if (x === RIVER_X + 8) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    // The planks laid so far.
    const plankW = RIVER_W / GAP_PLANKS;
    for (let index = 0; index < state.planks; index += 1) {
      const x = RIVER_X + index * plankW;
      ctx.fillStyle = index % 2 === 0 ? PALETTE.plank : PALETTE.plankDark;
      roundRect(ctx, x + 1, CLIFF_TOP - 2, plankW - 2, 14, 3);
      ctx.fill();
      ctx.fillStyle = '#3d2a14';
      ctx.fillRect(x + plankW / 2 - 1, CLIFF_TOP + 2, 2, 2);
    }
    // The walker, standing on the last plank (or the start cliff before the first word).
    const walkerX = RIVER_X + state.planks * plankW - plankW / 2;
    const walkerY = CLIFF_TOP - 2;
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath();
    ctx.arc(walkerX, walkerY - 26, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(walkerX, walkerY - 17);
    ctx.lineTo(walkerX, walkerY - 2);
    ctx.moveTo(walkerX, walkerY - 12);
    ctx.lineTo(walkerX - 8, walkerY - 4);
    ctx.moveTo(walkerX, walkerY - 12);
    ctx.lineTo(walkerX + 8, walkerY - 6);
    ctx.stroke();
    // The far bank flag.
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(1150, CLIFF_TOP - 44);
    ctx.lineTo(1150, CLIFF_TOP - 2);
    ctx.stroke();
    ctx.fillStyle = state.over === 'win' ? PALETTE.good : PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(1150, CLIFF_TOP - 44);
    ctx.lineTo(1180, CLIFF_TOP - 36);
    ctx.lineTo(1150, CLIFF_TOP - 28);
    ctx.closePath();
    ctx.fill();
  }

  function drawWordLine(state) {
    const played = state.played;
    const last = played.length === 0 ? null : played[played.length - 1];
    if (last) {
      const jointNote = last.joint.length > 0 ? `  —  joint: ${last.joint.join(' · ')}` : '  —  first word, no joint needed';
      text(ctx, `LAST WORD: ${last.word}  (+${last.points} pts)${jointNote}`, 640, 428, 20, PALETTE.muted, 600, 'center');
    } else {
      text(ctx, 'No word yet — any word of 3 or more letters starts the bridge.', 640, 428, 20, PALETTE.muted, 600, 'center');
    }
    // The word being built, as big letters.
    const word = state.picked.map((index) => state.hand[index]).join('');
    const shown = word === '' ? '· · ·' : word.split('').join(' ');
    text(ctx, shown, 640, 470, 40, word === '' ? PALETTE.muted : PALETTE.ink, 800, 'center');
    const feedback = state.feedback;
    text(ctx, feedback.text, 640, 506, 19, feedback.kind === 'good' ? PALETTE.good : feedback.kind === 'bad' ? PALETTE.bad : PALETTE.muted, 600, 'center');
  }

  function drawHand(state) {
    hit.tiles = [];
    const totalW = 7 * TILE + 6 * TILE_GAP;
    const startX = (FIELD.width - totalW) / 2;
    const y = 528;
    state.hand.forEach((letter, index) => {
      const x = startX + index * (TILE + TILE_GAP);
      const picked = state.picked.includes(index);
      const tileY = picked ? y - 14 : y;
      ctx.fillStyle = picked ? '#ffe9d6' : PALETTE.tile;
      roundRect(ctx, x, tileY, TILE, TILE, 10);
      ctx.fill();
      ctx.strokeStyle = picked ? PALETTE.accent : '#c9b98f';
      ctx.lineWidth = picked ? 4 : 2;
      ctx.stroke();
      text(ctx, letter, x + TILE / 2, tileY + TILE / 2 - 2, 44, PALETTE.ink, 800, 'center');
      if (picked) {
        const order = state.picked.indexOf(index) + 1;
        ctx.fillStyle = PALETTE.accent;
        ctx.beginPath();
        ctx.arc(x + TILE - 12, tileY + 12, 11, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, String(order), x + TILE - 12, tileY + 13, 14, '#fffaf0', 800, 'center');
      }
      hit.tiles.push({ x, y: tileY, w: TILE, h: TILE, index });
    });
  }

  function drawButtons(state) {
    hit.buttons = [];
    const labels = [
      { id: 'submit', label: 'LAY THE WORD  (Enter)', enabled: state.picked.length >= 3 },
      { id: 'clear', label: 'CLEAR  (Bksp)', enabled: state.picked.length > 0 },
      { id: 'redraw', label: `NEW LETTERS  (${state.redrawsLeft} left · R)`, enabled: state.redrawsLeft > 0 },
    ];
    const bw = 260;
    const bh = 46;
    const gap = 24;
    const totalW = labels.length * bw + (labels.length - 1) * gap;
    let x = (FIELD.width - totalW) / 2;
    const y = 632;
    for (const button of labels) {
      ctx.fillStyle = button.enabled ? PALETTE.ink : '#b8ac93';
      roundRect(ctx, x, y, bw, bh, 8);
      ctx.fill();
      text(ctx, button.label, x + bw / 2, y + bh / 2 + 1, 18, '#f6efdc', 700, 'center');
      hit.buttons.push({ x, y, w: bw, h: bh, id: button.id });
      x += bw + gap;
    }
    text(ctx, 'Click tiles or type letters  ·  Enter lays the word  ·  R draws fresh letters', 640, 700, 16, PALETTE.muted, 500, 'center');
  }

  function drawTitle(best) {
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'WORDSPAN', 640, 104, 84, PALETTE.ink, 900, 'center');
    text(ctx, 'a bridge built of words', 640, 162, 26, PALETTE.accent, 700, 'center');
    // The how-to panel.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 220, 196, 840, 380, 14);
    ctx.fill();
    ctx.strokeStyle = '#c9b98f';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'THE TWIST', 640, 232, 24, PALETTE.accent, 800, 'center');
    text(ctx, 'Every word must share a letter with the word before it.', 640, 266, 22, PALETTE.ink, 700, 'center');
    text(ctx, 'That shared letter is the joint that bolts the new planks to the old ones.', 640, 294, 20, PALETTE.muted, 500, 'center');
    const rules = [
      '1.  Spell a word of 3 or more letters from your 7 tiles — click tiles or type.',
      '2.  Each letter lays 1 plank. Cross 28 planks in 8 words.',
      '3.  Long words (+2), rare letters Q Z X J (+3), a double joint (+2) earn bonus points.',
      '4.  Stuck? NEW LETTERS swaps your whole hand — 2 per game.',
    ];
    rules.forEach((rule, index) => text(ctx, rule, 260, 336 + index * 34, 20, PALETTE.ink, 500));
    text(ctx, 'CONTROLS   Enter lays the word  ·  Backspace takes a letter back  ·  R new letters', 640, 500, 19, PALETTE.ink, 700, 'center');
    text(ctx, 'Press SPACE or click to start', 640, 542, 22, PALETTE.accent, 800, 'center');
    if (best > 0) text(ctx, `Best score: ${best}`, 640, 620, 18, PALETTE.muted, 600, 'center');
  }

  function drawOver(state, best) {
    drawScene(state, 0);
    ctx.fillStyle = 'rgba(43, 38, 32, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 290, 150, 700, 420, 14);
    ctx.fill();
    ctx.strokeStyle = '#c9b98f';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (state.over === 'win') {
      text(ctx, 'YOU CROSSED!', 640, 210, 52, PALETTE.good, 900, 'center');
      text(ctx, `The bridge is done: ${state.planks} planks in ${state.played.length} words.`, 640, 268, 22, PALETTE.ink, 600, 'center');
    } else {
      text(ctx, 'THE RIVER WINS', 640, 210, 52, PALETTE.bad, 900, 'center');
      text(ctx, state.loseReason, 640, 268, 20, PALETTE.ink, 600, 'center');
      text(ctx, `The bridge stopped at ${state.planks} of ${GAP_PLANKS} planks.`, 640, 298, 20, PALETTE.muted, 500, 'center');
    }
    text(ctx, `SCORE ${state.score}   ·   BEST ${Math.max(best, state.score)}`, 640, 330, 24, PALETTE.ink, 800, 'center');
    const words = state.played.map((entry) => entry.word).join('  →  ');
    text(ctx, words === '' ? 'No words played.' : words, 640, 380, 20, PALETTE.muted, 600, 'center');
    const left = MAX_WORDS - state.played.length;
    text(ctx, state.over === 'win' ? `${left} word${left === 1 ? '' : 's'} to spare.` : `${state.wordsLeft} word${state.wordsLeft === 1 ? '' : 's'} left unused.`, 640, 416, 20, PALETTE.muted, 500, 'center');
    text(ctx, 'Press SPACE or click to play again', 640, 500, 22, PALETTE.accent, 800, 'center');
  }

  resize();
  window.addEventListener('resize', resize);

  return {
    hit,
    view,
    draw(state, screen, best, time) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PALETTE.paperDark;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
      if (screen === SCREEN_TITLE) {
        drawTitle(best);
        return;
      }
      if (screen === SCREEN_OVER) {
        drawTopBar(state, best);
        drawOver(state, best);
        return;
      }
      drawTopBar(state, best);
      drawScene(state, time);
      drawWordLine(state);
      drawHand(state);
      drawButtons(state);
    },
  };
}
