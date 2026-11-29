// Drawing only: the match state in, pixels out. Everything is flat canvas
// shapes and text — no images, no fonts loaded from anywhere. The 1280x720
// arena is scaled to fit the window and centred, the margin filled dark.
// Fighters are drawn from their own state, so an idle stance, a punch, a
// block and a knockout each read differently at a glance.
import { ARENA, ROUND, STAGE } from './config.js';
import { bodyBox } from './fighters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_KO = 'ko';

const FONT_TITLE = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
const FONT_BIG = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
const FONT_MED = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
const FONT_SMALL = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
const FONT_HUD = 'bold 22px "Trebuchet MS", Verdana, sans-serif';

function bar(ctx, x, y, width, height, fraction, colour, flip) {
  ctx.fillStyle = '#101018';
  ctx.fillRect(x - 3, y - 3, width + 6, height + 6);
  ctx.fillStyle = '#3a1520';
  ctx.fillRect(x, y, width, height);
  const shown = Math.max(0, Math.min(1, fraction));
  const fillWidth = width * shown;
  const gradient = ctx.createLinearGradient(x, y, x + width, y);
  gradient.addColorStop(0, '#ffd76a');
  gradient.addColorStop(0.55, colour);
  gradient.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = gradient;
  if (flip) ctx.fillRect(x + width - fillWidth, y, fillWidth, height);
  else ctx.fillRect(x, y, fillWidth, height);
}

function roundPips(ctx, x, y, wins, colour) {
  for (let i = 0; i < ROUND.winsNeeded; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? colour : '#2c2333';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f5ead6';
    ctx.stroke();
  }
}

function drawStage(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.floorY);

  ctx.fillStyle = STAGE.sun;
  ctx.beginPath();
  ctx.arc(640, 470, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 470, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = STAGE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, ARENA.floorY);
  ctx.lineTo(180, 380);
  ctx.lineTo(360, ARENA.floorY);
  ctx.lineTo(820, ARENA.floorY);
  ctx.lineTo(1020, 340);
  ctx.lineTo(1280, ARENA.floorY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = STAGE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, ARENA.floorY);
  ctx.lineTo(300, 470);
  ctx.lineTo(560, ARENA.floorY);
  ctx.lineTo(760, ARENA.floorY);
  ctx.lineTo(980, 450);
  ctx.lineTo(1280, ARENA.floorY);
  ctx.closePath();
  ctx.fill();

  // Arena floor with a centre emblem and a glowing edge.
  ctx.fillStyle = STAGE.floor;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = STAGE.floorLine;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 4);
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, ARENA.floorY + 52, 300, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(640, ARENA.floorY + 52, 150, 14, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// A fighter drawn from its state: legs that step when walking, a torso that
// leans into a punch, an arm that reaches for a kick's leg, a guard raised
// for a block, and a body that falls flat on a knockout. The two crests —
// Ember's flame, Tide's wave — keep the silhouettes apart.
function drawFighter(ctx, fighter) {
  const def = fighter.def;
  const dir = fighter.facing;
  const box = bodyBox(fighter);
  const cx = fighter.x;
  const feet = fighter.y;
  const h = def.height;
  const w = def.width;
  const crouch = fighter.state === 'block' ? 14 : 0;
  const top = feet - h + crouch;
  const lean = fighter.state === 'punch' || fighter.state === 'kick' ? dir * 10 : 0;
  const fallen = fighter.state === 'ko';

  ctx.save();
  if (fighter.state === 'hit') ctx.translate((fighter.timer % 2 === 0 ? -3 : 3), 0);
  if (fallen) {
    // Flat on the floor, head away from the winner.
    ctx.translate(cx, feet - 12);
    ctx.rotate(dir > 0 ? 0.12 : -0.12);
    ctx.fillStyle = def.dark;
    ctx.fillRect(-w / 2 - 26, -16, w + 52, 26);
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.arc(-w / 2 - 30, -4, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Legs: a walk cycle steps them, a kick throws one leg out front.
  const step = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 10 : 0;
  const kickOut = fighter.state === 'kick' ? 46 : 0;
  ctx.fillStyle = def.dark;
  ctx.fillRect(cx - 16 + step, feet - 52, 14, 52);
  ctx.fillRect(cx + 4 - step + dir * kickOut * 0.5, feet - 52, 14, 52 - (kickOut ? 8 : 0));
  if (kickOut) {
    ctx.fillRect(cx + dir * 20, feet - 46, dir * 44, 12);
  }

  // Torso, leaning into a strike.
  ctx.fillStyle = def.body;
  ctx.fillRect(cx - w / 2 + lean, top + 44, w, 62);
  ctx.fillStyle = def.trim;
  ctx.fillRect(cx - w / 2 + lean, top + 44, w, 8);

  // Arms: guard up when blocking, one arm reaching on a punch, both tucked
  // for a special's charge.
  ctx.fillStyle = def.dark;
  if (fighter.state === 'block') {
    ctx.fillRect(cx + dir * 10 - 8, top + 52, 16, 44);
    ctx.fillRect(cx + dir * 26 - 8, top + 58, 16, 38);
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(cx + dir * 30 - 4, top + 48, 8, 52);
  } else if (fighter.state === 'punch') {
    ctx.fillRect(cx + dir * 18, top + 58, dir * 52, 13);
    ctx.beginPath();
    ctx.arc(cx + dir * 74, top + 64, 10, 0, Math.PI * 2);
    ctx.fillStyle = def.trim;
    ctx.fill();
  } else if (fighter.state === 'special') {
    ctx.fillRect(cx + dir * 8, top + 56, dir * 30, 12);
    ctx.beginPath();
    ctx.arc(cx + dir * 46, top + 62, 16 + Math.sin(fighter.timer) * 3, 0, Math.PI * 2);
    ctx.fillStyle = def.specialColour;
    ctx.fill();
  } else {
    ctx.fillRect(cx - w / 2 + lean - 4, top + 56, 13, 40);
    ctx.fillRect(cx + w / 2 + lean - 9, top + 56, 13, 40);
  }

  // Head and crest: Ember wears a flame, Tide a breaking wave.
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.arc(cx + lean, top + 24, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#101018';
  ctx.beginPath();
  ctx.arc(cx + lean + dir * 9, top + 22, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (def.crest === 'flame') {
    ctx.fillStyle = def.trim;
    ctx.beginPath();
    ctx.moveTo(cx + lean - 18, top + 12);
    ctx.lineTo(cx + lean - 8, top - 16);
    ctx.lineTo(cx + lean, top + 4);
    ctx.lineTo(cx + lean + 10, top - 20);
    ctx.lineTo(cx + lean + 18, top + 12);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = def.trim;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx + lean, top + 8, 18, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + lean + 14, top + 2, 10, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSparks(ctx, effects) {
  for (const ring of effects.rings) {
    ctx.strokeStyle = ring.colour;
    ctx.globalAlpha = Math.max(0, ring.life / 10);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const spark of effects.sparks) {
    ctx.fillStyle = spark.colour;
    ctx.globalAlpha = Math.max(0, spark.life / 16);
    ctx.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game) {
  const p1 = game.p1;
  const p2 = game.p2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = STAGE.banner;
  ctx.font = FONT_HUD;
  ctx.fillText(p1.def.name, 48, 56);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1232, 56);
  ctx.textAlign = 'left';

  bar(ctx, 48, 66, 480, 22, p1.health / 100, '#ff5a3c', false);
  bar(ctx, 752, 66, 480, 22, p2.health / 100, '#38b6ff', true);
  // Each fighter's special, named under their bar, so the match-up reads
  // before a single punch is thrown.
  ctx.fillStyle = '#c9b8a8';
  ctx.font = FONT_SMALL;
  ctx.fillText(`Special: ${p1.def.specialName}`, 48, 142);
  ctx.textAlign = 'right';
  ctx.fillText(`Special: ${p2.def.specialName}`, 1232, 142);
  ctx.textAlign = 'left';
  roundPips(ctx, 60, 112, game.wins[0], p1.def.trim);
  roundPips(ctx, 1194, 112, game.wins[1], p2.def.trim);

  // Round timer in a sun disc at the centre — hidden on the title screen,
  // where the big title sits there instead.
  if (game.screen !== SCREEN_TITLE) {
    ctx.fillStyle = '#101018';
    ctx.beginPath();
    ctx.arc(640, 78, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = STAGE.floorLine;
    ctx.stroke();
    ctx.fillStyle = STAGE.banner;
    ctx.font = FONT_BIG;
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), 640, 96);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#f5ead6';
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'center';
    ctx.fillText(`ROUND ${game.round}`, 640, 140);
    ctx.textAlign = 'left';
  }

  if (game.announce) {
    ctx.fillStyle = 'rgba(16, 16, 24, 0.55)';
    ctx.fillRect(0, 300, ARENA.width, 110);
    ctx.fillStyle = STAGE.banner;
    ctx.font = FONT_BIG;
    ctx.textAlign = 'center';
    ctx.fillText(game.announce, 640, 372);
    ctx.textAlign = 'left';
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(16, 16, 24, 0.45)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = STAGE.banner;
  ctx.font = FONT_TITLE;
  ctx.fillText('EMBER vs TIDE', 640, 195);
  ctx.font = FONT_MED;
  ctx.fillStyle = '#ffb347';
  ctx.fillText('A two-player fighting game — best of three rounds', 640, 248);
  ctx.fillStyle = STAGE.banner;
  ctx.font = FONT_SMALL;
  ctx.fillText('P1 — A / D move · W jump · S block · F punch · G kick · H special', 640, 505);
  ctx.fillText('P2 — Arrow keys move / jump / block · , punch · . kick · / special', 640, 535);
  ctx.fillStyle = '#ffd76a';
  ctx.font = FONT_MED;
  ctx.fillText(game.blink ? 'Click or press Enter to fight' : '', 640, 600);
  ctx.textAlign = 'left';
}

function drawKo(ctx, game) {
  ctx.fillStyle = 'rgba(16, 16, 24, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  const winner = game.matchWinner;
  ctx.fillStyle = '#ff5a3c';
  ctx.font = FONT_TITLE;
  ctx.fillText('K.O.', 640, 210);
  if (winner) {
    ctx.fillStyle = winner.def.trim;
    ctx.font = FONT_BIG;
    ctx.fillText(`${winner.def.name} WINS`, 640, 300);
    ctx.fillStyle = STAGE.banner;
    ctx.font = FONT_MED;
    ctx.fillText(`${winner.def.name}, ${winner.def.title} — ${winner.def.specialName} seals it`, 640, 350);
  } else {
    ctx.fillStyle = STAGE.banner;
    ctx.font = FONT_BIG;
    ctx.fillText('DRAW', 640, 300);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.font = FONT_MED;
  ctx.fillText(game.blink ? 'Press R to fight again' : '', 640, 560);
  ctx.textAlign = 'left';
}

// Paint one frame. `game` carries the screen, both fighters, the timer, the
// round wins, the effects and any announcement text.
export function render(ctx, game) {
  ctx.save();
  if (game.effects.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.effects.shake * 2, (Math.random() - 0.5) * game.effects.shake * 2);
  }
  drawStage(ctx);
  drawFighter(ctx, game.p1);
  drawFighter(ctx, game.p2);
  drawSparks(ctx, game.effects);
  drawHud(ctx, game);
  if (game.screen === SCREEN_TITLE) drawTitle(ctx, game);
  if (game.screen === SCREEN_KO) drawKo(ctx, game);
  ctx.restore();
}
