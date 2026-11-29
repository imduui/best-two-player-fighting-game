// Ember Clash — everything drawn: the sunset arena, the two fighters, health
// and meter bars, sparks, projectiles, banners and the menu screens. All art
// is drawn with canvas shapes, nothing is loaded from a file.
import { COLOURS, STAGE } from './config.js';
import { bodyBox } from './fighters.js';

const W = STAGE.width;
const H = STAGE.height;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, frame) {
  const sky = ctx.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, COLOURS.skyTop);
  sky.addColorStop(0.55, COLOURS.skyMid);
  sky.addColorStop(1, COLOURS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 432);
  // Low sun with a glow.
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = COLOURS.sun;
  ctx.beginPath(); ctx.arc(480, 330, 62, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.18;
  ctx.beginPath(); ctx.arc(480, 330, 110, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Distant rooftops and a pagoda silhouette.
  ctx.fillStyle = '#2c1830';
  const roofs = [[0, 380, 150, 52], [150, 360, 120, 72], [690, 368, 120, 64], [810, 382, 150, 50]];
  for (const [x, y, w, h] of roofs) ctx.fillRect(x, y, w, h);
  ctx.fillRect(420, 300, 120, 132);
  ctx.beginPath(); ctx.moveTo(400, 302); ctx.lineTo(480, 252); ctx.lineTo(560, 302); ctx.closePath(); ctx.fill();
  ctx.fillRect(468, 210, 24, 46);
  // Torches at the arena edges, flame flicker by frame.
  for (const tx of [120, 840]) {
    ctx.fillStyle = '#3a2430';
    ctx.fillRect(tx - 4, 380, 8, 52);
    const fl = 8 + Math.sin(frame * 0.25 + tx) * 2.5;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.ellipse(tx, 372, 7, fl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.ellipse(tx, 374, 3.5, fl * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground: stone slabs and a centre emblem.
  ctx.fillStyle = COLOURS.ground;
  ctx.fillRect(0, 432, W, H - 432);
  ctx.fillStyle = COLOURS.groundLine;
  ctx.fillRect(0, 432, W, 4);
  ctx.strokeStyle = '#3a2a44';
  ctx.lineWidth = 2;
  for (let x = 60; x < W; x += 120) {
    ctx.beginPath(); ctx.moveTo(x, 432); ctx.lineTo(x - 18, H); ctx.stroke();
  }
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#8a5a3c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(480, 470, 120, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(480, 470, 104, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/** A fighter drawn from shapes: Kira the fox with ears and tail, Bram the golem with slab shoulders. */
function drawFighter(ctx, f, frame) {
  const box = bodyBox(f);
  const cx = f.x;
  const feetY = 470 - f.y;
  const dir = f.facing;
  const bob = f.state === 'walk' ? Math.sin(frame * 0.3 + f.side * 3) * 2 : Math.sin(frame * 0.08 + f.side) * 1.5;
  const lean = f.state === 'walk' ? dir * 4 : f.state === 'hit' ? -dir * 8 : 0;
  const crouch = f.state === 'block' ? 8 : 0;
  const topY = feetY - f.height + bob + crouch;
  const flash = f.flash > 0;

  ctx.save();
  ctx.translate(cx + lean, 0);
  if (flash) ctx.globalAlpha = 0.55;

  if (f.def.id === 'kira') {
    // Tail, wagging.
    const wag = Math.sin(frame * 0.2 + f.side * 2) * 8;
    ctx.fillStyle = f.def.dark;
    ctx.beginPath();
    ctx.moveTo(-dir * 14, feetY - 58);
    ctx.quadraticCurveTo(-dir * 44, feetY - 70 + wag, -dir * 52, feetY - 96 + wag);
    ctx.quadraticCurveTo(-dir * 34, feetY - 100 + wag, -dir * 20, feetY - 72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = f.def.light;
    ctx.beginPath(); ctx.arc(-dir * 48, feetY - 94 + wag, 8, 0, Math.PI * 2); ctx.fill();
    // Legs.
    ctx.fillStyle = '#2c1a12';
    ctx.fillRect(-14, feetY - 34, 12, 34);
    ctx.fillRect(2, feetY - 34, 12, 34);
    // Body: orange tunic.
    ctx.fillStyle = f.def.colour;
    rr(ctx, -18, topY + 34, 36, 58, 10); ctx.fill();
    ctx.fillStyle = f.def.light;
    ctx.fillRect(-18, topY + 34, 36, 10);
    // Arms: one extended while attacking.
    const armReach = f.state === 'attack' && f.move ? f.move.range * 0.55 : 0;
    ctx.fillStyle = f.def.colour;
    rr(ctx, dir * 10 - 6, topY + 40, 26 + armReach, 10, 5); ctx.fill();
    ctx.fillStyle = f.def.dark;
    rr(ctx, -dir * 20 - 4, topY + 40, 14, 10, 5); ctx.fill();
    // Head with fox ears.
    ctx.fillStyle = f.def.colour;
    ctx.beginPath(); ctx.arc(0, topY + 20, 17, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13, topY + 10); ctx.lineTo(-17, topY - 12); ctx.lineTo(-3, topY + 4); ctx.closePath();
    ctx.moveTo(13, topY + 10); ctx.lineTo(17, topY - 12); ctx.lineTo(3, topY + 4); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = f.def.light;
    ctx.beginPath(); ctx.arc(dir * 6, topY + 24, 8, 0, Math.PI * 2); ctx.fill();
    // Eyes.
    ctx.fillStyle = '#1c0f08';
    ctx.beginPath(); ctx.arc(dir * 7, topY + 17, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(dir * 7 + 8 * dir * 0, topY + 17, 2.6, 0, Math.PI * 2); ctx.fill();
  } else {
    // Bram: wide stone body, slab shoulders, mossy cracks.
    ctx.fillStyle = f.def.dark;
    ctx.fillRect(-26, feetY - 40, 52, 40); // legs as one slab
    ctx.fillStyle = f.def.colour;
    rr(ctx, -26, topY + 26, 52, 66, 12); ctx.fill();
    // Shoulders.
    ctx.fillStyle = f.def.dark;
    ctx.beginPath(); ctx.arc(-24, topY + 34, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(24, topY + 34, 14, 0, Math.PI * 2); ctx.fill();
    // Arms: a long reach while attacking.
    const armReach = f.state === 'attack' && f.move ? f.move.range * 0.55 : 0;
    ctx.fillStyle = f.def.colour;
    rr(ctx, dir * 18 - 8, topY + 42, 30 + armReach, 14, 7); ctx.fill();
    ctx.fillStyle = f.def.dark;
    rr(ctx, -dir * 30 - 6, topY + 42, 16, 14, 7); ctx.fill();
    // Head: square jaw, glowing eyes.
    ctx.fillStyle = f.def.dark;
    rr(ctx, -16, topY + 2, 32, 26, 6); ctx.fill();
    ctx.fillStyle = '#e8fff2';
    ctx.fillRect(dir * 2 - 4, topY + 12, 7, 3);
    ctx.fillRect(dir * 2 + 6, topY + 12, 7, 3);
    // Moss cracks.
    ctx.strokeStyle = '#7fb069';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, topY + 50); ctx.lineTo(2, topY + 62); ctx.lineTo(-4, topY + 76); ctx.stroke();
  }

  // Block shimmer.
  if (f.state === 'block') {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#9be8e0';
    ctx.beginPath(); ctx.arc(dir * 26, feetY - 70, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // KO: fighter lies flat (drawn rotated by the caller through state).
  if (f.state === 'ko') {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#000';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕', 0, topY - 8);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, 474, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
}

function drawBar(ctx, x, y, w, h, frac, colour, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 4); ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * Math.min(1, Math.max(0, frac)));
  ctx.fillStyle = frac < 0.3 ? '#ff4444' : colour;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
}

function drawHud(ctx, m) {
  const [a, b] = m.fighters;
  // Portraits + names.
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = a.def.colour;
  ctx.fillText(`${a.def.name}  ${'●'.repeat(a.wins)}${'○'.repeat(Math.max(0, 2 - a.wins))}`, 24, 34);
  ctx.textAlign = 'right';
  ctx.fillStyle = b.def.colour;
  ctx.fillText(`${'○'.repeat(Math.max(0, 2 - b.wins))}${'●'.repeat(b.wins)}  ${b.def.name}`, W - 24, 34);
  // Health bars.
  drawBar(ctx, 24, 44, 380, 18, a.hp / 100, '#ffd23d', true);
  drawBar(ctx, W - 404, 44, 380, 18, b.hp / 100, '#ffd23d', false);
  // Meter bars.
  drawBar(ctx, 24, 68, 220, 8, a.meter / 100, a.def.colour, true);
  drawBar(ctx, W - 244, 68, 220, 8, b.meter / 100, b.def.colour, false);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#ddd';
  ctx.textAlign = 'left';
  ctx.fillText('METER — H for special', 24, 88);
  ctx.textAlign = 'right';
  ctx.fillText('METER — / for special', W - 24, 88);
  // Timer.
  const secs = Math.max(0, Math.ceil(m.timerFrames / 60));
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(secs), W / 2, 62);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#bbb';
  ctx.fillText(`ROUND ${m.round}`, W / 2, 80);
}

function drawProjectiles(ctx, m) {
  for (const p of m.projectiles) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, m) {
  for (const s of m.sparks) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.life / 12);
    ctx.fillStyle = s.colour;
    ctx.fillRect(s.x - 2, s.y - 2, 5, 5);
    ctx.restore();
  }
  for (const e of m.embers) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.8, e.life / 30);
    ctx.fillStyle = e.colour;
    ctx.beginPath(); ctx.arc(e.x, e.y, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function centreText(ctx, text, y, font, colour, outline) {
  ctx.font = font;
  ctx.textAlign = 'center';
  if (outline) {
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(text, W / 2, y);
  }
  ctx.fillStyle = colour;
  ctx.fillText(text, W / 2, y);
}

/** One button: rect, label, and whether the mouse is over it. */
export function button(ctx, x, y, w, h, label, hover) {
  ctx.fillStyle = hover ? '#ff7a2f' : 'rgba(20,12,28,0.85)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = hover ? '#ffe066' : '#8a5a3c';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 6);
  return { x, y, w, h };
}

export function inside(btn, mx, my) {
  return mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h;
}

/** The fight frame: stage, fighters, effects and HUD. */
export function drawFight(ctx, m, showBanner = true) {
  ctx.save();
  if (m.shake > 0) ctx.translate((Math.random() - 0.5) * m.shake, (Math.random() - 0.5) * m.shake);
  drawStage(ctx, m.frame);
  drawProjectiles(ctx, m);
  // Draw the fighter further back first.
  const [a, b] = m.fighters;
  drawFighter(ctx, a, m.frame);
  drawFighter(ctx, b, m.frame);
  drawParticles(ctx, m);
  ctx.restore();
  drawHud(ctx, m);
  if (showBanner && m.banner) {
    const big = m.phase === 'matchEnd' || m.phase === 'roundEnd';
    centreText(ctx, m.banner, 250, 'bold 52px sans-serif', '#ffe066', true);
    if (m.phase === 'intro') {
      centreText(ctx, 'First to 2 rounds — fight!', 292, '18px sans-serif', '#fff', false);
    }
    if (big && m.phase === 'roundEnd') {
      centreText(ctx, 'Click REMATCH or press Enter for the next round', 292, '16px sans-serif', '#ddd', false);
    }
  }
}

/** Title screen: the game name, the two fighters facing off, mode buttons. */
export function drawTitle(ctx, mouse, frame) {
  drawStage(ctx, frame);
  // Posing fighters.
  const fakeA = { def: { id: 'kira', colour: '#ff7a2f', dark: '#c23d12', light: '#ffc46b' }, x: 170, y: 0, facing: 1, state: 'idle', stateT: 0, move: null, flash: 0, side: 0, width: 64, height: 118 };
  const fakeB = { def: { id: 'bram', colour: '#3ec6c6', dark: '#1d7f8c', light: '#9be8e0' }, x: 790, y: 0, facing: -1, state: 'idle', stateT: 0, move: null, flash: 0, side: 1, width: 64, height: 118 };
  drawFighter(ctx, fakeA, frame);
  drawFighter(ctx, fakeB, frame);
  centreText(ctx, 'EMBER CLASH', 120, 'bold 64px sans-serif', '#ffe066', true);
  centreText(ctx, 'Kira the Ember Fox  vs  Bram the Stone Sentinel', 158, 'bold 19px sans-serif', '#fff', false);
  centreText(ctx, 'A two-player fighting game — first to 2 rounds takes the match', 186, '16px sans-serif', '#e8d8c8', false);
  const b1 = button(ctx, 280, 330, 180, 52, '2 PLAYERS', inside({ x: 280, y: 330, w: 180, h: 52 }, mouse.x, mouse.y));
  const b2 = button(ctx, 500, 330, 180, 52, 'VS CPU', inside({ x: 500, y: 330, w: 180, h: 52 }, mouse.x, mouse.y));
  centreText(ctx, 'P1: A/D move · W jump · S block · F punch · G kick · H special', 420, '15px sans-serif', '#ddd', false);
  centreText(ctx, 'P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 444, '15px sans-serif', '#ddd', false);
  centreText(ctx, 'Click a mode, or press 1 for 2 players, 2 for CPU', 472, '14px sans-serif', '#999', false);
  return { versus: b1, cpu: b2 };
}

/** Match-end screen over the frozen arena. */
export function drawMatchEnd(ctx, m, mouse) {
  drawFight(ctx, m, false); // the overlay carries its own winner banner
  ctx.fillStyle = 'rgba(10,6,16,0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = m.matchWinner;
  centreText(ctx, `${w.def.name.toUpperCase()} WINS!`, 190, 'bold 58px sans-serif', '#ffe066', true);
  centreText(ctx, `${w.def.name} ${w.def.title} — ${w.def.taunt}`, 232, '18px sans-serif', '#fff', false);
  centreText(ctx, `Final score ${m.fighters[0].wins} — ${m.fighters[1].wins}  ·  ${m.round} round${m.round > 1 ? 's' : ''} played`, 262, '16px sans-serif', '#ddd', false);
  const b = button(ctx, 380, 330, 200, 52, 'REMATCH', inside({ x: 380, y: 330, w: 200, h: 52 }, mouse.x, mouse.y));
  centreText(ctx, 'Click REMATCH or press Enter', 420, '14px sans-serif', '#999', false);
  return { rematch: b };
}
