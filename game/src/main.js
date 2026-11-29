// Ember Clash — the game loop and screens. Title -> fight -> match end, with
// the keyboard and the mouse both able to drive every choice. A `?shot=`
// query stages a deterministic scene instead of the live game, for screenshots.
import { makeAudio } from './audio.js';
import { cpuInput, makeMatch, stepMatch } from './engine.js';
import { FIGHTERS } from './fighters.js';
import { makeInput, P1_KEYS, P2_KEYS } from './input.js';
import { drawFight, drawMatchEnd, drawTitle, inside } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = makeInput(canvas);
const audio = makeAudio();

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

let screen = 'title'; // title | fight | matchEnd
let match = null;
let mode = 'versus';
let buttons = {};
let frame = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = 960 * dpr;
  canvas.height = 540 * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function readPlayerInput(keys, pressed) {
  return {
    left: input.actionDown(keys, 'left'),
    right: input.actionDown(keys, 'right'),
    jump: input.actionPressed(pressed, keys, 'jump'),
    block: input.actionDown(keys, 'block'),
    punch: input.actionPressed(pressed, keys, 'punch'),
    kick: input.actionPressed(pressed, keys, 'kick'),
    special: input.actionPressed(pressed, keys, 'special'),
  };
}

function startMatch(chosenMode) {
  mode = chosenMode;
  match = makeMatch(FIGHTERS[0], FIGHTERS[1], chosenMode, seed);
  screen = 'fight';
  audio.unlock();
  audio.startMusic();
  statusEl.textContent = 'Round 1. Kira versus Bram. Fight!';
}

function stepTitle(pressed) {
  const clicked = input.mouse.clicked;
  const mx = input.mouse.clickX;
  const my = input.mouse.clickY;
  if (clicked && buttons.versus && inside(buttons.versus, mx, my)) { audio.select(); startMatch('versus'); }
  else if (clicked && buttons.cpu && inside(buttons.cpu, mx, my)) { audio.select(); startMatch('cpu'); }
  else if (pressed.includes('Digit1')) startMatch('versus');
  else if (pressed.includes('Digit2')) startMatch('cpu');
  input.mouse.clicked = false;
}

function stepFight(pressed) {
  const in0 = readPlayerInput(P1_KEYS, pressed);
  const in1 = mode === 'cpu' ? cpuInput(match, 1) : readPlayerInput(P2_KEYS, pressed);
  const silent = { bell() {}, ko() {}, punch() {}, kick() {}, block() {}, whoosh() {}, special() {}, jump() {}, startMusic() {}, stopMusic() {} };
  stepMatch(match, in0, in1, audio);
  if (match.phase === 'matchEnd') {
    screen = 'matchEnd';
    statusEl.textContent = `${match.matchWinner.def.name} wins the match ${match.fighters[0].wins} to ${match.fighters[1].wins}.`;
  }
}

function stepMatchEnd(pressed) {
  const clicked = input.mouse.clicked;
  if ((clicked && buttons.rematch && inside(buttons.rematch, input.mouse.clickX, input.mouse.clickY)) || pressed.includes('Enter')) {
    audio.select();
    startMatch(mode);
  }
  input.mouse.clicked = false;
}

function render() {
  ctx.clearRect(0, 0, 960, 540);
  if (screen === 'title') buttons = drawTitle(ctx, input.mouse, frame);
  else if (screen === 'fight') drawFight(ctx, match);
  else if (screen === 'matchEnd') buttons = drawMatchEnd(ctx, match, input.mouse);
}

function loop() {
  frame += 1;
  const pressed = input.takePressed();
  if (screen === 'title') stepTitle(pressed);
  else if (screen === 'fight') stepFight(pressed);
  else if (screen === 'matchEnd') stepMatchEnd(pressed);
  render();
  requestAnimationFrame(loop);
}

if (shotName) {
  // Screenshot mode: stage the named scene with the real engine, draw one
  // frame, and stop. No animation loop, so the frame is deterministic.
  const staged = stageShot(shotName, seed);
  match = staged.match;
  screen = staged.screen;
  if (staged.mode) mode = staged.mode;
  render();
} else {
  loop();
}
