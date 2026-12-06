// Keyboard and mouse, as one action queue the loop drains each frame. Letters type
// tiles, Enter lays the word, Backspace takes a letter back, R draws fresh letters,
// Space starts or restarts, and every click is reported with its canvas position so the
// loop can tell a tile from a button.
export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_REDRAW = 4;
export const ACTION_BACKSPACE = 8;

export function createInput(canvas) {
  let actions = ACTION_NONE;
  const letters = [];
  const clicks = [];

  function keyDown(event) {
    const key = event.key;
    if (key.length === 1 && /[a-zA-Z]/.test(key)) {
      letters.push(key.toUpperCase());
      event.preventDefault();
      return;
    }
    if (key === 'Enter' || key === ' ') {
      actions |= key === 'Enter' ? ACTION_CONFIRM : ACTION_RESTART;
      event.preventDefault();
    } else if (key === 'Backspace') {
      actions |= ACTION_BACKSPACE;
      event.preventDefault();
    } else if (key === 'r' || key === 'R') {
      actions |= ACTION_REDRAW;
    } else if (key === 'Escape') {
      actions |= ACTION_BACKSPACE;
    }
  }

  function pointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    });
    event.preventDefault();
  }

  window.addEventListener('keydown', keyDown);
  canvas.addEventListener('pointerdown', pointerDown);

  return {
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
    takeLetters() {
      return letters.splice(0, letters.length);
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
