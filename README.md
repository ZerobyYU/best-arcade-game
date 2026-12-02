# Star Shard Salvage

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ZerobyYU/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ZerobyYU/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A 2D canvas arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000): fly a salvage drone through a falling meteor shower, catch the glowing star shards in your cargo net, and dodge — or blast apart — the rocks. Every shard caught in a row builds your combo multiplier; a missed shard breaks it. Waves rise every 20 seconds, and every fourth wave opens with a meteor storm.

## How it plays

- **Fly** with the arrow keys or WASD (touch buttons on touchscreens).
- **Catch** star shards: 10 points each, times your combo multiplier (up to x8).
- **Fire** with Space: a bolt shatters a rock for 15 points and throws off two small shards to catch.
- **Dodge** the rocks: a hit costs one of 3 lives. Catch a shield cell and the next rock breaks on your shield instead.
- **Waves** climb in speed and density; a wave-up pays a bonus. Game over shows your final score, best score, wave reached, shards caught and rocks shattered.

The scoring pays for risk: chasing a shard under a falling rock is worth more than playing safe, because the combo only grows while you keep catching — and shooting a rock is worth less than catching the two shards it throws off, so the bold line is to shatter a rock above a gap and catch what falls out of it.

## Screenshots

Four real renders of the game's own code, staged by the autopilot in `game/src/shots.js` (see `shots.json`): the title screen, mid-game, a wave-4 meteor storm, and game over.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no libraries, no network requests at runtime — plain static files under `game/`, with WebAudio beeps for sound. The best score is kept in `localStorage`.

## Layout

- `game/index.html` — the page, canvas and touch controls.
- `game/src/config.js` — every tuning number and colour.
- `game/src/random.js` — the seeded random generator behind the shower.
- `game/src/input.js` — keyboard and touch input.
- `game/src/audio.js` — WebAudio beeps: catch, fire, shatter, hit, shield, wave, game over.
- `game/src/world.js` — the game state and its rules: drone, shower, bolts, combo, waves, lives.
- `game/src/render.js` — everything on the canvas: backdrop, drone, shards, rocks, HUD, screens.
- `game/src/shots.js` — the screenshot scenes (`?shot=start|play|storm|end`), played by an autopilot.
- `game/src/main.js` — boot and the fixed-step loop.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `shots.json` — the four screenshots and the scene each one stages.
