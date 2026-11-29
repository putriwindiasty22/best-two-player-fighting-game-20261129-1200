// Keyboard and mouse input for two players on one keyboard. Held keys steer;
// attack, jump and special keys are edge-triggered: a press is queued once
// and consumed once by the game loop, so a tap between two frames is never
// lost and never fires twice. Arrow keys are captured so the page never scrolls.
const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

const ALL_CODES = new Set([...Object.values(P1_KEYS), ...Object.values(P2_KEYS), 'KeyR', 'Enter', 'Space']);

// A per-player control snapshot the loop reads each frame: -1/0/1 steering,
// whether block is held, and one-shot flags the loop clears after using.
export function makeControls() {
  return {
    steer: 0,
    block: false,
    jump: false,
    punch: false,
    kick: false,
    special: false,
  };
}

export class Input {
  constructor() {
    this.held = new Set();
    this.p1 = makeControls();
    this.p2 = makeControls();
    this.confirm = false;
    this.restart = false;
    this.clicked = false;
    this.onKeyDown = (event) => {
      if (!ALL_CODES.has(event.code)) return;
      event.preventDefault();
      if (event.repeat) return;
      this.held.add(event.code);
      if (event.code === 'Enter' || event.code === 'Space') this.confirm = true;
      if (event.code === 'KeyR') this.restart = true;
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    this.onClick = () => {
      this.clicked = true;
    };
    // A key held when the window loses focus must not stay held forever:
    // forget everything so no fighter keeps walking on its own.
    this.onBlur = () => {
      this.held.clear();
    };
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onClick);
    window.addEventListener('blur', this.onBlur);
  }

  // Refresh the two control snapshots from the held keys, queueing one-shot
  // presses. Call once per frame, before the fighters update.
  poll() {
    this.readInto(this.p1, P1_KEYS);
    this.readInto(this.p2, P2_KEYS);
  }

  readInto(controls, keys) {
    const held = this.held;
    controls.steer = (held.has(keys.right) ? 1 : 0) - (held.has(keys.left) ? 1 : 0);
    controls.block = held.has(keys.block);
    if (held.has(keys.jump)) {
      controls.jump = true;
      held.delete(keys.jump);
    }
    if (held.has(keys.punch)) {
      controls.punch = true;
      held.delete(keys.punch);
    }
    if (held.has(keys.kick)) {
      controls.kick = true;
      held.delete(keys.kick);
    }
    if (held.has(keys.special)) {
      controls.special = true;
      held.delete(keys.special);
    }
  }

  // One-shot flags the loop takes after acting on them.
  takeConfirm() {
    const value = this.confirm || this.clicked;
    this.confirm = false;
    this.clicked = false;
    return value;
  }

  takeRestart() {
    const value = this.restart;
    this.restart = false;
    return value;
  }
}
