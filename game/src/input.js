// Keyboard and touch input. Held keys give a steering vector; one-shot presses (start,
// restart, pause, fire) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Touch buttons feed the same
// state, so the game plays the same on a touchscreen.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const FIRE = new Set(['Space']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let fire = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (FIRE.has(event.code)) {
      fire = true;
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (FIRE.has(event.code)) fire = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    fire = false;
  });

  // The touch pad (buttons with data-drive) drives the same flags. A button press also
  // counts as a confirm, so tapping anywhere on the title screen starts the game.
  const pad = document.getElementById('controls');
  if (pad) {
    const hold = (name, value) => {
      if (name === 'left') left = value;
      else if (name === 'right') right = value;
      else if (name === 'up') up = value;
      else if (name === 'down') down = value;
      else if (name === 'fire') fire = value;
    };
    pad.querySelectorAll('button').forEach((button) => {
      const name = button.dataset.drive;
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        if (name === 'pause') actions |= ACTION_PAUSE;
        else if (name === 'fire') {
          fire = true;
          actions |= ACTION_CONFIRM;
        } else hold(name, true);
        if (name !== 'pause') pad.classList.add('live');
      });
      const release = (event) => {
        event.preventDefault();
        if (name !== 'pause' && name !== 'fire') hold(name, false);
        if (name === 'fire') fire = false;
      };
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('pointerleave', release);
    });
  }
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Steering vector, each component -1, 0 or 1. */
    steer() {
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    /** True while the fire key or button is held. */
    firing() {
      return fire;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
