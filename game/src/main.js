// Boot and the one loop: input is read every frame, the match advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between three screens: title, fight, and the KO screen after a match.
//
// ?shot=start|fight|ko stages that scene and paints exactly one frame, so a
// screenshot is always the same picture.
import { ARENA, FIGHTERS, ROUND } from './config.js';
import { Input } from './input.js';
import { STATE_IDLE, createFighter, resetFighter, updateFighter } from './fighters.js';
import { makeEffects, resolveStrike, roundWinner, settleRound, updateEffects } from './combat.js';
import { SCREEN_FIGHT, SCREEN_KO, SCREEN_TITLE, render } from './render.js';
import { playBell, playBlock, playHit, playKick, playKo, playSpecial, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / ARENA.width, window.innerHeight / ARENA.height);
  canvas.width = Math.round(ARENA.width * scale);
  canvas.height = Math.round(ARENA.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

const input = new Input();
input.attach();

const game = {
  screen: SCREEN_TITLE,
  p1: createFighter(FIGHTERS.ember, 420, 1),
  p2: createFighter(FIGHTERS.tide, 860, -1),
  round: 1,
  wins: [0, 0],
  timeLeft: ROUND.timeSeconds,
  frame: 0,
  phase: 'title',
  phaseTimer: 0,
  announce: null,
  matchWinner: null,
  effects: makeEffects(),
  blink: true,
};

function startRound() {
  resetFighter(game.p1, 420, 1);
  resetFighter(game.p2, 860, -1);
  game.timeLeft = ROUND.timeSeconds;
  game.phase = 'intro';
  game.phaseTimer = Math.round(ROUND.introSeconds * 60);
  game.announce = `ROUND ${game.round}`;
  game.effects = makeEffects();
  playBell();
}

function startMatch() {
  game.round = 1;
  game.wins = [0, 0];
  game.matchWinner = null;
  game.screen = SCREEN_FIGHT;
  startRound();
}

function endRound(winner) {
  game.phase = 'end';
  game.phaseTimer = Math.round(ROUND.endSeconds * 60);
  // A round decided by the clock is a time-up, not a knockout.
  game.announce = winner === 'draw' ? 'DRAW' : game.timeLeft <= 0 ? 'TIME UP' : 'K.O.';
  if (winner !== 'draw') {
    const loser = winner === game.p1 ? game.p2 : game.p1;
    settleRound(winner, loser);
    const index = winner === game.p1 ? 0 : 1;
    game.wins[index] += 1;
    playKo();
  }
  if (game.wins[0] >= ROUND.winsNeeded || game.wins[1] >= ROUND.winsNeeded) {
    game.matchWinner = game.wins[0] > game.wins[1] ? game.p1 : game.p2;
  }
}

function stepFight() {
  // Hitstop freezes both fighters for a few frames after a clean hit — the
  // frame the punch lands in is felt, not just seen.
  if (game.effects.hitstop > 0) {
    game.effects.hitstop -= 1;
    updateEffects(game.effects);
    return;
  }

  if (game.phase === 'intro') {
    game.phaseTimer -= 1;
    if (game.phaseTimer <= 0) {
      game.phase = 'fight';
      game.announce = 'FIGHT!';
      game.phaseTimer = 30;
    }
    return;
  }
  if (game.phase === 'end') {
    game.phaseTimer -= 1;
    updateEffects(game.effects);
    if (game.phaseTimer <= 0) {
      game.announce = null;
      if (game.matchWinner) {
        game.screen = SCREEN_KO;
        game.phase = 'over';
      } else {
        game.round += 1;
        startRound();
      }
    }
    return;
  }
  if (game.phase === 'over') {
    updateEffects(game.effects);
    return;
  }

  game.frame += 1;
  if (game.frame % 60 === 0) game.timeLeft -= 1;
  if (game.phaseTimer > 0) {
    game.phaseTimer -= 1;
    if (game.phaseTimer === 0) game.announce = null;
  }

  input.poll();
  updateFighter(game.p1, input.p1, game.p2);
  updateFighter(game.p2, input.p2, game.p1);

  const first = resolveStrike(game.p1, game.p2, game.effects);
  const second = resolveStrike(game.p2, game.p1, game.effects);
  const landed = first === 'hit' || second === 'hit';
  const blocked = first === 'block' || second === 'block';
  if (landed) {
    if (game.p1.move === 'kick' || game.p2.move === 'kick') playKick();
    else if (game.p1.move === 'special' || game.p2.move === 'special') playSpecial();
    else playHit();
  } else if (blocked) {
    playBlock();
  }

  updateEffects(game.effects);

  const winner = roundWinner(game.p1, game.p2, game.timeLeft);
  if (winner) endRound(winner);
}

function drawFrame() {
  const scale = canvas.width / ARENA.width;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, ARENA.width, ARENA.height);
  render(ctx, game);
}

function loop() {
  game.blink = Math.floor(performance.now() / 500) % 2 === 0;

  if (game.screen === SCREEN_TITLE) {
    input.poll();
    if (input.takeConfirm()) {
      unlockAudio();
      startMatch();
    }
  } else if (game.screen === SCREEN_FIGHT) {
    if (input.takeRestart()) startMatch();
    stepFight();
  } else if (game.screen === SCREEN_KO) {
    input.poll();
    if (input.takeRestart() || input.takeConfirm()) {
      unlockAudio();
      startMatch();
    }
  }

  drawFrame();
  requestAnimationFrame(loop);
}

function boot() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    // A staged screenshot: set the scene, paint one frame, and stop. No
    // loop, no input, no sound — the picture is deterministic.
    game.screen = stageShot(shot, game);
    game.blink = true;
    drawFrame();
    return;
  }
  requestAnimationFrame(loop);
}

boot();
