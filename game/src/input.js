// Keyboard and pointer input for Pinball Pasar Malam.
// Flippers are held keys; the plunger is charged while held and fires on
// release; one-shot presses (start, restart, pause, nudge) are queued as bit
// flags and taken once by the loop, so a press between two frames is never
// lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_PAUSE = 4;
export const ACTION_NUDGE_LEFT = 8;
export const ACTION_NUDGE_RIGHT = 16;
export const ACTION_NUDGE_UP = 32;

const LEFT_FLIPPER = new Set(['KeyZ', 'ShiftLeft']);
const RIGHT_FLIPPER = new Set(['Slash', 'ShiftRight']);
const PLUNGER_KEYS = new Set(['ArrowDown', 'Space']);
const CONFIRM = new Set(['Enter', 'Space']);
const RESTART = new Set(['KeyR']);
const PAUSE = new Set(['KeyP', 'Escape']);
const NUDGE = new Map([
  ['ArrowLeft', ACTION_NUDGE_LEFT],
  ['ArrowRight', ACTION_NUDGE_RIGHT],
  ['ArrowUp', ACTION_NUDGE_UP],
]);

export function createInput(target) {
  let leftFlipper = false;
  let rightFlipper = false;
  let plungerHeld = false;
  let actions = 0;

  function press(code) {
    if (code === 'KeyZ' || code === 'ShiftLeft') leftFlipper = true;
    if (code === 'Slash' || code === 'ShiftRight') rightFlipper = true;
    if (PLUNGER_KEYS.has(code)) plungerHeld = true;
    if (CONFIRM.has(code) && code !== 'Space') actions |= ACTION_CONFIRM;
    if (code === 'Space') actions |= ACTION_CONFIRM;
    if (RESTART.has(code)) actions |= ACTION_RESTART;
    if (PAUSE.has(code)) actions |= ACTION_PAUSE;
    if (NUDGE.has(code)) actions |= NUDGE.get(code);
  }

  function release(code) {
    if (code === 'KeyZ' || code === 'ShiftLeft') leftFlipper = false;
    if (code === 'Slash' || code === 'ShiftRight') rightFlipper = false;
    if (PLUNGER_KEYS.has(code)) plungerHeld = false;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat && !PLUNGER_KEYS.has(event.code)) return;
    press(event.code);
    if (
      LEFT_FLIPPER.has(event.code) || RIGHT_FLIPPER.has(event.code) ||
      PLUNGER_KEYS.has(event.code) || CONFIRM.has(event.code) ||
      RESTART.has(event.code) || PAUSE.has(event.code) || NUDGE.has(event.code)
    ) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => release(event.code));
  window.addEventListener('blur', () => {
    leftFlipper = false;
    rightFlipper = false;
    plungerHeld = false;
  });

  // Mouse / touch: pressing the left half of the table flips left, the right
  // half flips right; pressing the plunger lane charges the plunger.
  let pointerLeft = false;
  let pointerRight = false;
  let pointerPlunger = false;
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 800;
    if (x >= 856 && x <= 928 && y >= 96 && y <= 784) {
      pointerPlunger = true;
      plungerHeld = true;
    } else if (x < 640) {
      pointerLeft = true;
      leftFlipper = true;
    } else {
      pointerRight = true;
      rightFlipper = true;
    }
    actions |= ACTION_CONFIRM;
  });
  const endPointer = () => {
    if (pointerLeft) leftFlipper = false;
    if (pointerRight) rightFlipper = false;
    if (pointerPlunger) plungerHeld = false;
    pointerLeft = false;
    pointerRight = false;
    pointerPlunger = false;
  };
  target.addEventListener('pointerup', endPointer);
  target.addEventListener('pointercancel', endPointer);
  target.addEventListener('pointerleave', endPointer);

  return {
    leftFlipper() { return leftFlipper; },
    rightFlipper() { return rightFlipper; },
    plungerHeld() { return plungerHeld; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
