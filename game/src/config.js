// Ember vs Tide — every tunable in one place: the arena, the physics, the
// round rules, and the two fighters' move data. Nothing here draws or listens;
// other modules read these numbers and act on them.
export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 618,
  gravity: 0.85,
  walkSpeed: 4.4,
  jumpSpeed: 15.5,
  leftWall: 60,
  rightWall: 1220,
};

export const ROUND = {
  timeSeconds: 60,
  winsNeeded: 2,
  introSeconds: 1.6,
  endSeconds: 2.4,
};

// One move entry: how long it takes to come out (startup), how long it can
// land (active), how long you are stuck after it (recovery), how far it
// reaches, and how hard it hits. Distinct reach and recovery per move is
// what makes the match-up worth learning.
export const MOVES = {
  punch: { startup: 4, active: 4, recovery: 8, reach: 78, damage: 6, knockback: 4, hitstop: 4 },
  kick: { startup: 9, active: 5, recovery: 15, reach: 112, damage: 11, knockback: 8, hitstop: 6 },
  special: { startup: 12, active: 8, recovery: 22, reach: 150, damage: 15, knockback: 12, hitstop: 8 },
};

export const BLOCK_CHIP = 1;
// How far a blocked hit shoves the defender back: small, so a block holds
// ground instead of sliding you to the wall.
export const BLOCK_PUSHBACK = 2;

// The two fighters. Ember is the heavy brawler: slower feet, harder hits, a
// short flame burst for a special. Tide is the quick striker: faster feet, a
// longer reaching surge for a special. Their colours and crests are drawn
// from these entries, so the silhouettes never match.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'the Ember Brawler',
    body: '#e2482a',
    dark: '#8f1f10',
    trim: '#ffb347',
    crest: 'flame',
    width: 64,
    height: 148,
    speed: 1.0,
    damage: 1.15,
    specialName: 'Ember Burst',
    specialColour: '#ff7a1a',
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    title: 'the Tide Striker',
    body: '#2a7de2',
    dark: '#123a6e',
    trim: '#7fe3ff',
    crest: 'wave',
    width: 56,
    height: 158,
    speed: 1.12,
    damage: 1.0,
    specialName: 'Tide Surge',
    specialColour: '#38b6ff',
  },
};

export const STAGE = {
  skyTop: '#1c1033',
  skyMid: '#7a2d4d',
  skyLow: '#ff8a3d',
  sun: '#ffd76a',
  mountainFar: '#4a2350',
  mountainNear: '#33173d',
  floor: '#241a2e',
  floorLine: '#ffb347',
  banner: '#f5ead6',
};
