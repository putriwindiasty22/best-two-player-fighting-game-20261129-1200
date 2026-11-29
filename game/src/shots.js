// The screenshot scenes behind ?shot=start|fight|ko. Each one sets the
// match state directly — fighter positions, health, round, timer, and the
// effects on screen — then the caller renders exactly one frame. Nothing is
// simulated forward, so the same URL always gives the same picture.
import { ROUND } from './config.js';
import { STATE_HIT, STATE_KO, STATE_PUNCH, STATE_WIN, resetFighter } from './fighters.js';
import { SCREEN_FIGHT, SCREEN_KO, SCREEN_TITLE } from './render.js';

// A hit spark frozen mid-burst, placed between the two fighters.
function stageSpark(game, x, y, colour) {
  game.effects.sparks.length = 0;
  game.effects.rings.length = 0;
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2 + 0.4;
    game.effects.sparks.push({
      x: x + Math.cos(angle) * 24,
      y: y + Math.sin(angle) * 18,
      vx: 0,
      vy: 0,
      life: 12,
      colour,
      size: 5 + (i % 3),
    });
  }
  game.effects.rings.push({ x, y, radius: 26, life: 8, colour });
}

function baseMatch(game, round, wins) {
  game.round = round;
  game.wins = wins;
  game.timeLeft = ROUND.timeSeconds;
  game.announce = null;
  game.matchWinner = null;
  game.effects.hitstop = 0;
  game.effects.shake = 0;
}

/**
 * Set `game` to the named scene (start, fight or ko; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, game) {
  if (name === 'fight') {
    baseMatch(game, 2, [1, 0]);
    resetFighter(game.p1, 520, 1);
    resetFighter(game.p2, 760, -1);
    game.p1.health = 62;
    game.p2.health = 48;
    game.timeLeft = 41;
    game.p1.state = STATE_PUNCH;
    game.p1.move = 'punch';
    game.p1.timer = 8;
    game.p2.state = STATE_HIT;
    game.p2.timer = 8;
    game.p2.vx = 2;
    stageSpark(game, 700, 500, '#ff7a1a');
    return SCREEN_FIGHT;
  }
  if (name === 'ko') {
    baseMatch(game, 3, [2, 0]);
    resetFighter(game.p1, 480, 1);
    resetFighter(game.p2, 820, -1);
    game.p1.health = 34;
    game.p2.health = 0;
    game.timeLeft = 12;
    game.p1.state = STATE_WIN;
    game.p1.timer = 999;
    game.p2.state = STATE_KO;
    game.p2.timer = 999;
    game.matchWinner = game.p1;
    return SCREEN_KO;
  }
  baseMatch(game, 1, [0, 0]);
  resetFighter(game.p1, 420, 1);
  resetFighter(game.p2, 860, -1);
  game.announce = null;
  return SCREEN_TITLE;
}
