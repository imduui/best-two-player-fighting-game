// Ember Clash — shared constants for the arena, the clock and the fighters.
// Everything is in logical stage units; the canvas scales them to the window.
export const STAGE = {
  width: 960,
  height: 540,
  groundY: 470,
  leftWall: 30,
  rightWall: 930,
};

export const ROUND = {
  timeSeconds: 60,
  winsNeeded: 2,
  introSeconds: 1.1,
  endSeconds: 1.6,
};

export const PHYSICS = {
  gravity: 0.9,
  walkSpeed: 3.4,
  jumpSpeed: -14.5,
  stepSeconds: 1 / 60,
};

// A move's reach is measured from the attacker's chest to the tip of the limb
// or the edge of the projectile; recovery is the vulnerable time after it.
export const MOVES = {
  punch: { damage: 6, range: 78, startup: 6, active: 4, recovery: 9, meter: 8, knock: 3.2, hitstop: 4 },
  kick: { damage: 10, range: 102, startup: 11, active: 5, recovery: 15, meter: 12, knock: 5.0, hitstop: 6 },
  special: { damage: 13, range: 0, startup: 14, active: 2, recovery: 20, meterCost: 30, knock: 6.0, hitstop: 7 },
};

export const PROJECTILE = {
  speed: 7.5,
  radius: 14,
  lifeFrames: 150,
};

export const FIGHTER_BODY = { width: 64, height: 118 };

export const COLOURS = {
  skyTop: '#1b1035',
  skyMid: '#57244a',
  skyLow: '#c65a3c',
  sun: '#ffd27a',
  ground: '#241a2e',
  groundLine: '#4a2f4d',
  kira: '#ff7a2f',
  kiraDark: '#c23d12',
  bram: '#3ec6c6',
  bramDark: '#1d7f8c',
  spark: '#ffe066',
  ember: '#ff9a3d',
};
