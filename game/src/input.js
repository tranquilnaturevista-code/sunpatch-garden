// Keyboard and pointer input. Held keys steer the gardener; one-shot presses (start,
// pause, end day, sell, refill, tool picks) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice. Pointer
// position is reported in field coordinates for hover and clicks.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_SELL = 8;
export const ACTION_REFILL = 16;
export const ACTION_MUTE = 32;

const LEFT = new Set(['ArrowLeft']);
const RIGHT = new Set(['ArrowRight']);
const UP = new Set(['ArrowUp']);
const DOWN = new Set(['ArrowDown']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas, toField, onKey, onClick) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  const pointer = { x: 640, y: 200, inside: false };

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyN') {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_REFILL;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else {
      if (onKey) onKey(event.code);
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    // Handled at once, in event order: queuing clicks for the next frame lets a
    // stale packet-click overwrite a tool key pressed after it (a real race when
    // clicks come faster than frames).
    if (onClick) onClick(p);
  });

  return {
    pointer,
    /** -1/0/1 steering on each axis. */
    steer() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
