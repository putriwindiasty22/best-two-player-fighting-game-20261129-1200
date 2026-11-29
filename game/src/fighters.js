// The fighters: their state, their state machine, and their physics. A
// fighter is a small object with a position, a velocity, a facing, health, and
// one state at a time — idle, walk, jump, block, punch, kick, special, hit,
// ko, win. Combat (hits, damage, sparks) lives in combat.js; this file only
// decides what a fighter is doing and where it stands.
import { ARENA, MOVES } from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_BLOCK = 'block';
export const STATE_PUNCH = 'punch';
export const STATE_KICK = 'kick';
export const STATE_SPECIAL = 'special';
export const STATE_HIT = 'hit';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

const ATTACK_STATE = { punch: STATE_PUNCH, kick: STATE_KICK, special: STATE_SPECIAL };

// Frames a fighter stays in a state once it starts: an attack lasts its
// startup + active + recovery; being hit staggers for a short fixed time.
function stateLength(state, moveName) {
  if (moveName) {
    const move = MOVES[moveName];
    return move.startup + move.active + move.recovery;
  }
  if (state === STATE_HIT) return 14;
  return 0;
}

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing,
    health: 100,
    state: STATE_IDLE,
    timer: 0,
    move: null,
    hasHit: false,
    grounded: true,
    walkPhase: 0,
  };
}

export function resetFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = ARENA.floorY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.health = 100;
  fighter.state = STATE_IDLE;
  fighter.timer = 0;
  fighter.move = null;
  fighter.hasHit = false;
  fighter.grounded = true;
}

function startAttack(fighter, moveName) {
  fighter.state = ATTACK_STATE[moveName];
  fighter.move = moveName;
  fighter.timer = stateLength(fighter.state, moveName);
  fighter.hasHit = false;
  fighter.vx = 0;
}

// The fighter's body box, centred on x, feet on y. Combat tests attacks
// against this box; the renderer draws inside it.
export function bodyBox(fighter) {
  const half = fighter.def.width / 2;
  return {
    left: fighter.x - half,
    right: fighter.x + half,
    top: fighter.y - fighter.def.height,
    bottom: fighter.y,
  };
}

// Is the fighter in the active window of an attack right now?
export function attackIsActive(fighter) {
  if (!fighter.move) return false;
  const move = MOVES[fighter.move];
  const elapsed = move.startup + move.active + move.recovery - fighter.timer;
  return elapsed >= move.startup && elapsed < move.startup + move.active;
}

// The strike box an active attack threatens: in front of the fighter, as far
// as the move's reach. A punch is short, a kick longer, a special longest.
export function strikeBox(fighter) {
  const move = MOVES[fighter.move];
  const front = fighter.x + fighter.facing * (fighter.def.width / 2);
  const reach = move.reach;
  return {
    left: Math.min(front, front + fighter.facing * reach),
    right: Math.max(front, front + fighter.facing * reach),
    top: fighter.y - fighter.def.height + 18,
    bottom: fighter.y - 20,
  };
}

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function overlaps(a, b) {
  return boxesOverlap(a, b);
}

// One frame of one fighter. `controls` is that player's snapshot from input.js
// and `foe` is the other fighter, used only to face the right way and to keep
// the two bodies from passing through each other.
export function updateFighter(fighter, controls, foe) {
  if (fighter.state === STATE_KO || fighter.state === STATE_WIN) {
    fighter.timer = Math.max(0, fighter.timer - 1);
    return;
  }
  if (fighter.timer > 0) fighter.timer -= 1;

  const busy = fighter.state === STATE_PUNCH || fighter.state === STATE_KICK || fighter.state === STATE_SPECIAL;
  const staggered = fighter.state === STATE_HIT;
  const airborne = !fighter.grounded;

  // Face the foe whenever free to act.
  if (!busy && !staggered) fighter.facing = foe.x >= fighter.x ? 1 : -1;

  if (!busy && !staggered) {
    if (controls.jump && fighter.grounded) {
      fighter.vy = -ARENA.jumpSpeed;
      fighter.grounded = false;
      fighter.state = STATE_JUMP;
    } else if (controls.block && fighter.grounded) {
      fighter.state = STATE_BLOCK;
      fighter.vx = 0;
    } else if (controls.punch) {
      startAttack(fighter, 'punch');
    } else if (controls.kick) {
      startAttack(fighter, 'kick');
    } else if (controls.special) {
      startAttack(fighter, 'special');
    } else if (controls.steer !== 0 && fighter.grounded) {
      fighter.state = STATE_WALK;
      fighter.vx = controls.steer * ARENA.walkSpeed * fighter.def.speed;
      fighter.walkPhase += 0.25;
    } else if (fighter.grounded) {
      fighter.state = STATE_IDLE;
      fighter.vx = 0;
    }
  }

  // An attack or a stagger ends on its own timer.
  if ((busy || staggered) && fighter.timer <= 0) {
    fighter.state = fighter.grounded ? STATE_IDLE : STATE_JUMP;
    fighter.move = null;
  }

  // Air control is weaker than ground control, and a jump keeps its arc.
  if (airborne && !busy && !staggered) {
    fighter.vx = controls.steer * ARENA.walkSpeed * 0.6 * fighter.def.speed;
  }

  fighter.vy += ARENA.gravity;
  fighter.x += fighter.vx;
  fighter.y += fighter.vy;

  // Knockback slides the fighter along the floor and dies away instead of
  // carrying them forever: friction only while grounded and staggered.
  if (fighter.grounded && fighter.state === STATE_HIT) fighter.vx *= 0.85;

  // Land on the floor; never leave the arena walls.
  if (fighter.y >= ARENA.floorY) {
    fighter.y = ARENA.floorY;
    fighter.vy = 0;
    if (!fighter.grounded) {
      fighter.grounded = true;
      if (fighter.state === STATE_JUMP) fighter.state = STATE_IDLE;
    }
  }
  if (fighter.x < ARENA.leftWall) fighter.x = ARENA.leftWall;
  if (fighter.x > ARENA.rightWall) fighter.x = ARENA.rightWall;

  // Bodies push apart instead of overlapping.
  const push = (fighter.def.width + foe.def.width) / 2 - 6;
  const gap = foe.x - fighter.x;
  if (Math.abs(gap) < push && fighter.grounded && foe.grounded) {
    const shove = (push - Math.abs(gap)) / 2;
    if (gap >= 0) {
      fighter.x -= shove;
      foe.x += shove;
    } else {
      fighter.x += shove;
      foe.x -= shove;
    }
  }

  // A spent one-shot flag is gone after this frame either way.
  controls.jump = false;
  controls.punch = false;
  controls.kick = false;
  controls.special = false;
}
