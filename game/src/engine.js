// Ember Clash — the fight itself: movement, attacks, blocking, projectiles,
// hitstop, rounds and the timer. Pure state in, pure state out; rendering and
// sound live elsewhere and only read this.
import { MOVES, PHYSICS, PROJECTILE, ROUND, STAGE } from './config.js';
import { attackBox, attackIsActive, bodyBox, makeFighter } from './fighters.js';

/** Deterministic random for the CPU and the sparks, seeded per match. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeMatch(defA, defB, mode, seed) {
  return {
    mode, // 'versus' | 'cpu'
    seed,
    rand: mulberry32(seed),
    fighters: [makeFighter(defA, 0, 300), makeFighter(defB, 1, 660)],
    projectiles: [],
    sparks: [],
    embers: [],
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    round: 1,
    timerFrames: ROUND.timeSeconds * 60,
    hitstop: 0,
    shake: 0,
    banner: 'ROUND 1',
    winner: null,
    matchWinner: null,
    frame: 0,
  };
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function spawnSparks(m, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = m.rand() * Math.PI * 2;
    const v = (0.5 + m.rand()) * speed;
    m.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 14 + m.rand() * 10, colour });
  }
}

function startAttack(f, moveKey) {
  const move = f.def[moveKey];
  if (moveKey === 'special' && f.meter < move.meterCost) return false;
  if (moveKey === 'special') f.meter -= move.meterCost;
  f.state = 'attack';
  f.stateT = 0;
  f.vx = 0; // an attack plants the feet; no sliding forward while striking
  f.move = move;
  f.moveHit = false;
  f.moveKey = moveKey;
  return true;
}

function landHit(m, attacker, defender, move, blocked) {
  const dmg = blocked ? 1 : move.damage;
  defender.hp = Math.max(0, defender.hp - dmg);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + (blocked ? 4 : 7));
  const dir = attacker.facing;
  defender.vx = blocked ? dir * 1.6 : dir * move.knock;
  if (!blocked) {
    defender.state = 'hit';
    defender.stateT = 0;
    defender.move = null;
    m.hitstop = move.hitstop;
    m.shake = 6;
    const box = bodyBox(defender);
    spawnSparks(m, box.x + box.w / 2, box.y + 40, '#ffe066', 12, 5);
  } else {
    m.hitstop = 2;
    m.shake = 2;
    const box = bodyBox(defender);
    spawnSparks(m, box.x + box.w / 2 - dir * 30, box.y + 60, '#9be8e0', 6, 3);
  }
  return blocked ? 'block' : 'hit';
}

function fireProjectile(m, f) {
  m.projectiles.push({
    x: f.x + f.facing * 44,
    y: 470 - f.y - 84,
    vx: f.facing * PROJECTILE.speed,
    life: PROJECTILE.lifeFrames,
    owner: f.side,
    colour: f.def.colour,
    damage: f.def.special.damage,
  });
}

/** One fixed step of the fight. `in0`/`in1` are {left,right,jump,block,punch,kick,special} booleans. */
export function stepMatch(m, in0, in1, sounds) {
  m.frame += 1;
  const [a, b] = m.fighters;

  if (m.hitstop > 0) {
    m.hitstop -= 1;
    return;
  }

  if (m.phase === 'intro') {
    m.phaseT += 1;
    if (m.phaseT > ROUND.introSeconds * 60) {
      m.phase = 'fight';
      m.phaseT = 0;
      m.banner = '';
      sounds.bell();
    }
    return;
  }
  if (m.phase === 'roundEnd' || m.phase === 'matchEnd') {
    m.phaseT += 1;
    updateParticles(m);
    if (m.phase === 'roundEnd' && m.phaseT > ROUND.endSeconds * 60) nextRound(m, sounds);
    return;
  }

  // Timer.
  m.timerFrames -= 1;
  if (m.timerFrames <= 0) {
    endRound(m, a.hp === b.hp ? null : (a.hp > b.hp ? a : b), sounds);
    return;
  }

  const inputs = [in0, in1];
  for (let i = 0; i < 2; i += 1) {
    const f = m.fighters[i];
    const foe = m.fighters[1 - i];
    const inp = inputs[i];
    f.facing = f.x < foe.x ? 1 : -1;
    if (f.flash > 0) f.flash -= 1;

    if (f.state === 'ko' || f.state === 'win') continue;
    if (f.state === 'hit') {
      f.stateT += 1;
      f.vx *= 0.82; // knockback decays instead of shoving the fighter across the stage
      if (f.stateT > 14) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
    } else if (f.state === 'attack') {
      f.stateT += 1;
      const total = f.move.startup + f.move.active + f.move.recovery;
      if (f.moveKey === 'special' && f.stateT === f.move.startup && !f.moveHit) {
        fireProjectile(m, f);
        f.moveHit = true;
        sounds.special();
      }
      if (f.stateT >= total) { f.state = 'idle'; f.stateT = 0; f.move = null; }
    } else {
      // Idle / walk / jump / block.
      f.blocking = false;
      const onGround = f.y <= 0;
      if (inp.block && onGround) {
        f.state = 'block';
        f.blocking = true;
        f.vx = 0;
      } else if (inp.jump && onGround) {
        f.vy = f.def.jump;
        f.y = 0.01;
        f.state = 'jump';
        sounds.jump();
      } else if (inp.left || inp.right) {
        const dir = inp.left ? -1 : 1;
        f.vx = dir * f.def.speed;
        f.state = onGround ? 'walk' : 'jump';
      } else {
        f.vx = 0;
        f.state = onGround ? 'idle' : 'jump';
      }
      if (inp.punch && onGround) { if (startAttack(f, 'punch')) sounds.whoosh(); }
      else if (inp.kick && onGround) { if (startAttack(f, 'kick')) sounds.whoosh(); }
      else if (inp.special && onGround) { startAttack(f, 'special'); }
    }

    // Gravity and floor.
    if (f.y > 0 || f.vy !== 0) {
      f.vy += PHYSICS.gravity;
      f.y -= f.vy;
      if (f.y <= 0) { f.y = 0; f.vy = 0; if (f.state === 'jump') f.state = 'idle'; }
    }
    f.x += f.vx;
    f.x = Math.max(STAGE.leftWall + f.width / 2, Math.min(STAGE.rightWall - f.width / 2, f.x));
  }

  // Fighters cannot pass through each other: push them apart.
  const gap = (a.width + b.width) / 2 - 8;
  if (Math.abs(a.x - b.x) < gap && Math.abs(a.y - b.y) < 60) {
    const push = (gap - Math.abs(a.x - b.x)) / 2;
    const dir = a.x < b.x ? -1 : 1;
    a.x += dir * push;
    b.x -= dir * push;
  }

  // Melee hits.
  for (let i = 0; i < 2; i += 1) {
    const f = m.fighters[i];
    const foe = m.fighters[1 - i];
    if (foe.state === 'ko') continue;
    const box = attackBox(f);
    if (!box || f.moveHit) continue;
    if (overlap(box, bodyBox(foe))) {
      f.moveHit = true;
      const blocked = foe.blocking && foe.facing === -f.facing;
      const result = landHit(m, f, foe, f.move, blocked);
      if (result === 'hit') sounds.punch();
      else sounds.block();
      if (foe.hp <= 0) endRound(m, f, sounds);
    }
  }

  // Projectiles.
  for (const p of m.projectiles) {
    p.x += p.vx;
    p.life -= 1;
    if (m.rand() < 0.5) m.embers.push({ x: p.x, y: p.y + (m.rand() - 0.5) * 20, vy: -0.6 - m.rand(), life: 20, colour: p.colour });
    const foe = m.fighters[1 - p.owner];
    if (foe.state !== 'ko' && overlap({ x: p.x - PROJECTILE.radius, y: p.y - PROJECTILE.radius, w: PROJECTILE.radius * 2, h: PROJECTILE.radius * 2 }, bodyBox(foe))) {
      const blocked = foe.blocking && foe.facing === (p.vx > 0 ? -1 : 1);
      landHit(m, m.fighters[p.owner], foe, { damage: p.damage, meter: 10, knock: 6, hitstop: 7 }, blocked);
      if (blocked) sounds.block(); else sounds.kick();
      p.life = 0;
      if (foe.hp <= 0) endRound(m, m.fighters[p.owner], sounds);
    }
  }
  m.projectiles = m.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < STAGE.width + 40);

  updateParticles(m);
  if (m.shake > 0) m.shake = Math.max(0, m.shake - 0.5);
}

function updateParticles(m) {
  for (const s of m.sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.life -= 1; }
  m.sparks = m.sparks.filter((s) => s.life > 0);
  for (const e of m.embers) { e.y += e.vy; e.life -= 1; }
  m.embers = m.embers.filter((e) => e.life > 0);
  // Ambient embers drifting up from the torches.
  if (m.rand() < 0.25) {
    const tx = m.rand() < 0.5 ? 120 : 840;
    m.embers.push({ x: tx + (m.rand() - 0.5) * 30, y: 430, vy: -0.8 - m.rand(), life: 50, colour: '#ff9a3d' });
  }
}

function endRound(m, winner, sounds) {
  const [a, b] = m.fighters;
  if (winner) {
    winner.wins += 1;
    winner.state = 'win';
    winner.stateT = 0;
    const loser = winner === a ? b : a;
    loser.state = 'ko';
    loser.stateT = 0;
    m.winner = winner;
    m.banner = winner.wins >= ROUND.winsNeeded ? `${winner.def.name.toUpperCase()} WINS THE MATCH` : `${winner.def.name.toUpperCase()} TAKES ROUND ${m.round}`;
  } else {
    m.banner = 'DRAW';
    m.winner = null;
  }
  m.phase = winner && winner.wins >= ROUND.winsNeeded ? 'matchEnd' : 'roundEnd';
  if (m.phase === 'matchEnd') m.matchWinner = winner;
  m.phaseT = 0;
  sounds.ko();
  sounds.stopMusic();
}

function nextRound(m, sounds) {
  const [a, b] = m.fighters;
  m.round += 1;
  m.timerFrames = ROUND.timeSeconds * 60;
  m.projectiles = [];
  m.sparks = [];
  a.x = 300; b.x = 660;
  for (const f of m.fighters) {
    f.y = 0; f.vx = 0; f.vy = 0; f.hp = 100; f.meter = Math.min(100, f.meter + 20);
    f.state = 'idle'; f.stateT = 0; f.move = null; f.blocking = false;
  }
  m.banner = `ROUND ${m.round}`;
  m.phase = 'intro';
  m.phaseT = 0;
  m.winner = null;
  sounds.startMusic();
}

// ---- CPU opponent -------------------------------------------------------
// Reads the arena, returns the same input shape a keyboard gives. It walks
// into range, strikes when close, blocks sometimes when the player attacks,
// jumps out of the corner, and fires its special when its meter is full.
export function cpuInput(m, side) {
  const me = m.fighters[side];
  const foe = m.fighters[1 - side];
  const dist = Math.abs(me.x - foe.x);
  const toward = me.x < foe.x ? 'right' : 'left';
  const inp = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (m.phase !== 'fight' || me.state === 'hit' || me.state === 'attack' || me.state === 'ko') return inp;
  const r = m.rand;
  if (foe.state === 'attack' && dist < 140 && r() < 0.35) { inp.block = true; return inp; }
  if (me.meter >= 30 && dist > 260 && r() < 0.5) { inp.special = true; return inp; }
  if (dist > 110) {
    inp[toward] = true;
    if (r() < 0.02) inp.jump = true;
  } else if (dist > 80) {
    inp[toward] = true;
    if (r() < 0.25) inp.kick = true;
  } else if (r() < 0.45) {
    inp.punch = true;
  } else if (r() < 0.6) {
    inp.kick = true;
  } else if (r() < 0.7) {
    inp[toward === 'right' ? 'left' : 'right'] = true; // step back, reset spacing
  }
  return inp;
}
