// Ember Clash — screenshot staging. Each scene plays the real engine forward
// from a fresh match with scripted inputs, so every screenshot is a frame of
// real play, and the same seed always gives the same frame.
import { cpuInput, makeMatch, stepMatch } from './engine.js';
import { FIGHTERS } from './fighters.js';

const SILENT = {
  bell() {}, ko() {}, punch() {}, kick() {}, block() {}, whoosh() {},
  special() {}, jump() {}, startMusic() {}, stopMusic() {},
};

/** Walk toward the foe and strike when in reach; deterministic by frame. */
function chaseAndStrike(m, side, frame) {
  const me = m.fighters[side];
  const foe = m.fighters[1 - side];
  const dist = Math.abs(me.x - foe.x);
  const toward = me.x < foe.x ? 'right' : 'left';
  const inp = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (m.phase !== 'fight') return inp;
  if (dist > 100) {
    inp[toward] = true;
    if (frame % 240 === 0) inp.jump = true;
  } else if (frame % 5 === 0) {
    if (frame % 10 === 0) inp.kick = true;
    else inp.punch = true;
  } else if (frame % 7 === 0) {
    inp.block = true;
  }
  return inp;
}

function runFrames(m, frames, inputFn) {
  for (let f = 0; f < frames; f += 1) {
    stepMatch(m, inputFn(m, 0, f), inputFn(m, 1, f), SILENT);
  }
}

export function stageShot(name, seed) {
  if (name === 'start') {
    return { match: null, screen: 'title', mode: 'versus' };
  }

  const match = makeMatch(FIGHTERS[0], FIGHTERS[1], 'versus', seed);

  if (name === 'fight') {
    // Seven seconds of both fighters closing in and trading blows.
    runFrames(match, 420, (m, side, f) => chaseAndStrike(m, side, f));
    return { match, screen: 'fight', mode: 'versus' };
  }

  if (name === 'special') {
    // Both fighters start with full meter, hold their ground, and fire their
    // specials across the arena; the frame is caught with both projectiles
    // mid-flight. (Frames 0-66 are the round intro, so the specials go off
    // at frames 100 and 105 and the capture lands at frame 125.)
    match.fighters[0].meter = 100;
    match.fighters[1].meter = 100;
    runFrames(match, 125, (m, side, f) => {
      const inp = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
      if (side === 0 && f === 100) inp.special = true;
      if (side === 1 && f === 105) inp.special = true;
      return inp;
    });
    return { match, screen: 'fight', mode: 'versus' };
  }

  if (name === 'win') {
    // Kira fights an idle Bram until the match is decided: two round wins.
    for (let f = 0; f < 3600; f += 1) {
      const p1 = chaseAndStrike(match, 0, f);
      const p2 = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
      stepMatch(match, p1, p2, SILENT);
      if (match.phase === 'matchEnd') break;
    }
    return { match, screen: match.phase === 'matchEnd' ? 'matchEnd' : 'fight', mode: 'versus' };
  }

  return { match, screen: 'fight', mode: 'versus' };
}
