# Ember Clash — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/imduui/best-two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/imduui/best-two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Kira the Ember Fox versus Bram the Stone Sentinel in a sunset arena. Two fighters on one screen, health and meter bars, punches, kicks and a special projectile with distinct reach and recovery, blocking, best-of-3 rounds, a 60-second timer, and a winner at the end. Play against a friend on one keyboard, or against the CPU.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## Controls

- Player 1: A/D move · W jump · S block · F punch · G kick · H special
- Player 2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special
- Mouse: click 2 PLAYERS or VS CPU, and REMATCH at the end
- 1 / 2 on the title screen also pick the mode

## How it is built

Plain static files under `game/` — one canvas, no libraries, no network requests. All art is drawn with canvas shapes and all sound is synthesised with WebAudio. The source is split by job: `config.js` (arena and move numbers), `fighters.js` (the two fighters), `engine.js` (movement, combat, rounds, CPU), `render.js` (drawing), `audio.js` (synth sounds and music), `input.js` (keyboard and mouse), `shots.js` (deterministic screenshot scenes) and `main.js` (loop and screens).

---

<sub>Entered on [make.fun](https://make.fun/?ref=4scqj2d7&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
