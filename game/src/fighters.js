// Ember Clash — the two fighters. Kira is a quick ember fox spirit; Bram is a
// slow stone sentinel. Same skeleton, different reach, speed, damage and look,
// so the match-up is about spacing: Kira darts in and out, Bram holds ground.
import { FIGHTER_BODY, MOVES } from './config.js';

export const FIGHTER_KIRA = {
  id: 'kira',
  name: 'Kira',
  title: 'the Ember Fox',
  colour: '#ff7a2f',
  dark: '#c23d12',
  light: '#ffc46b',
  speed: 4.1,
  jump: -15.5,
  punch: { ...MOVES.punch, damage: 6 },
  kick: { ...MOVES.kick, damage: 9, range: 96 },
  special: { ...MOVES.special },
  specialName: 'Ember Dash',
  taunt: 'Catch me if you can.',
};

export const FIGHTER_BRAM = {
  id: 'bram',
  name: 'Bram',
  title: 'the Stone Sentinel',
  colour: '#3ec6c6',
  dark: '#1d7f8c',
  light: '#9be8e0',
  speed: 2.9,
  jump: -13.5,
  punch: { ...MOVES.punch, damage: 8, range: 84 },
  kick: { ...MOVES.kick, damage: 13, range: 112, startup: 13, recovery: 18 },
  special: { ...MOVES.special, damage: 16 },
  specialName: 'Quake Boulder',
  taunt: 'The mountain does not move.',
};

export const FIGHTERS = [FIGHTER_KIRA, FIGHTER_BRAM];

/** A live fighter in the arena: position, health, meter and its current state. */
export function makeFighter(def, side, x) {
  return {
    def,
    side, // 0 = left player, 1 = right player
    x,
    y: 0, // height above the ground (0 = standing on it)
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1,
    hp: 100,
    meter: 0,
    wins: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | ko | win
    stateT: 0,
    move: null,
    moveHit: false,
    blocking: false,
    crouching: false,
    width: FIGHTER_BODY.width,
    height: FIGHTER_BODY.height,
    flash: 0,
  };
}

/** The fighter's body box in stage coordinates (feet at y). */
export function bodyBox(f) {
  return {
    x: f.x - f.width / 2,
    y: 470 - f.y - f.height,
    w: f.width,
    h: f.height,
  };
}

/** True while the fighter is mid-attack and the limb is out. */
export function attackIsActive(f) {
  if (f.state !== 'attack' || !f.move) return false;
  const t = f.stateT;
  return t >= f.move.startup && t < f.move.startup + f.move.active;
}

/** The reach box of the limb currently extended, or null. */
export function attackBox(f) {
  if (!attackIsActive(f)) return null;
  const reach = f.move.range;
  const x = f.facing === 1 ? f.x + f.width / 2 - 6 : f.x - f.width / 2 + 6 - reach;
  return { x, y: 470 - f.y - 96, w: reach, h: 34 };
}
