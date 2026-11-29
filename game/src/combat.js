// Combat: what happens when a strike lands. Hitboxes are tested here, and a
// landing hit deals damage (chip damage through a block), shoves the defender
// back, freezes both fighters for a few frames (hitstop), and throws off
// sparks. Rounds are settled here too: a fighter at zero health, or the
// timer running out, decides the round.
import { BLOCK_CHIP, BLOCK_PUSHBACK, MOVES } from './config.js';
import { STATE_HIT, STATE_KO, STATE_WIN, attackIsActive, bodyBox, overlaps, strikeBox } from './fighters.js';

export function makeEffects() {
  return { sparks: [], rings: [], hitstop: 0, shake: 0 };
}

function spawnSparks(effects, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + 0.4;
    effects.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed * (0.5 + (i % 3) * 0.4),
      vy: Math.sin(angle) * speed * 0.7 - 1.5,
      life: 14 + (i % 5),
      colour,
      size: 3 + (i % 3),
    });
  }
  effects.rings.push({ x, y, radius: 6, life: 10, colour });
}

export function updateEffects(effects) {
  for (let i = effects.sparks.length - 1; i >= 0; i -= 1) {
    const spark = effects.sparks[i];
    spark.x += spark.vx;
    spark.y += spark.vy;
    spark.vy += 0.25;
    spark.life -= 1;
    if (spark.life <= 0) effects.sparks.splice(i, 1);
  }
  for (let i = effects.rings.length - 1; i >= 0; i -= 1) {
    const ring = effects.rings[i];
    ring.radius += 3.5;
    ring.life -= 1;
    if (ring.life <= 0) effects.rings.splice(i, 1);
  }
  if (effects.shake > 0) effects.shake -= 1;
}

// Try one attacker's strike against one defender. Returns 'hit', 'block' or
// null. A strike lands at most once per swing.
export function resolveStrike(attacker, defender, effects) {
  if (!attackIsActive(attacker) || attacker.hasHit) return null;
  if (!overlaps(strikeBox(attacker), bodyBox(defender))) return null;
  if (defender.state === STATE_KO) return null;
  attacker.hasHit = true;

  const move = MOVES[attacker.move];
  const blocking = defender.state === 'block' && defender.facing === -attacker.facing;
  const damage = Math.round(move.damage * attacker.def.damage);
  const midY = defender.y - defender.def.height / 2;
  const hitX = defender.x - attacker.facing * (defender.def.width / 2);

  if (blocking) {
    defender.health = Math.max(0, defender.health - BLOCK_CHIP);
    defender.x += attacker.facing * BLOCK_PUSHBACK;
    spawnSparks(effects, hitX, midY, '#9fd8ff', 6, 3);
    effects.hitstop = 3;
    return 'block';
  }

  defender.health = Math.max(0, defender.health - damage);
  defender.state = STATE_HIT;
  defender.timer = 14;
  defender.move = null;
  defender.vx = attacker.facing * move.knockback;
  if (!defender.grounded) defender.vx *= 0.6;
  spawnSparks(effects, hitX, midY, attacker.def.specialColour, 12, 5);
  effects.hitstop = move.hitstop;
  effects.shake = 5;
  return 'hit';
}

// A round ends when a fighter's health hits zero, or when the clock runs out
// and the healthier fighter takes it (a dead heat goes to neither). Returns
// the winning fighter, the string 'draw', or null while the round runs.
export function roundWinner(p1, p2, timeLeft) {
  if (p1.health <= 0 && p2.health <= 0) return 'draw';
  if (p1.health <= 0) return p2;
  if (p2.health <= 0) return p1;
  if (timeLeft <= 0) {
    if (p1.health === p2.health) return 'draw';
    return p1.health > p2.health ? p1 : p2;
  }
  return null;
}

export function settleRound(winner, loser) {
  if (winner === 'draw') return;
  winner.state = STATE_WIN;
  winner.timer = 999;
  loser.state = STATE_KO;
  loser.timer = 999;
  loser.vx = 0;
}
