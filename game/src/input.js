// Ember Clash — keyboard and mouse input.
// Player 1: A/D move, W jump, S block, F punch, G kick, H special.
// Player 2: arrows move/jump/block, Comma punch, Period kick, Slash special.
// The mouse drives every menu button, so the game is playable with either.
// The engine reads only this module's `pressed` / `held` state, which the
// screenshot stager drives with scripted input instead of real keys.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'Comma', kick: 'Period', special: 'Slash',
};

export function makeInput(canvas) {
  const held = new Set();
  const pressedQueue = [];
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let anyKey = false;

  function keyPos(e) {
    return { x: (e.clientX / canvas.clientWidth) * 960, y: (e.clientY / canvas.clientHeight) * 540 };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      pressedQueue.push(e.code);
      anyKey = true;
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', (e) => {
    const p = keyPos(e);
    mouse.x = p.x; mouse.y = p.y;
    mouse.clicked = true; mouse.clickX = p.x; mouse.clickY = p.y;
    anyKey = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = keyPos(e);
    mouse.x = p.x; mouse.y = p.y;
  });

  // Scripted input for screenshots: feed the same held/pressed state the
  // engine reads, so a staged frame is a real frame of real play.
  function scripted(codes) {
    held.clear();
    for (const c of codes) held.add(c);
  }

  return {
    held,
    mouse,
    get anyKey() { return anyKey; },
    consumeAnyKey() { const v = anyKey; anyKey = false; return v; },
    /** Codes pressed since the last frame; the engine clears this each step. */
    takePressed() {
      const out = pressedQueue.splice(0, pressedQueue.length);
      return out;
    },
    /** True if this action's key is down right now. */
    actionDown(map, action) { return held.has(map[action]); },
    /** True if this action's key was pressed since the last step. */
    actionPressed(pressed, map, action) { return pressed.includes(map[action]); },
    scripted,
    clearPressed() { pressedQueue.length = 0; },
  };
}
