# NEON SALVAGE

[![Bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/Humaedi95/neon-salvage/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/Humaedi95/neon-salvage/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**NEON SALVAGE** is an original top-down arcade game: pilot a salvage skiff through a derelict asteroid field, collect every glowing Lumen Core, dodge spinning mines, and blast the ember drones that hunt you. Clear the wave to dive deeper — each wave is faster, denser, and meaner.

## How to play

- **Goal:** collect all the Lumen Cores in a wave. When the last core is salvaged, the next wave begins.
- **Score:** each core is worth 100 points times your combo. Pick up cores quickly (within 3 seconds of each other) to raise the combo up to x8. Blasting a drone is worth 150. Mines are armoured — a bolt only knocks one away, so steer around them.
- **Lives:** you start with 3. Touching a mine or a drone costs one life and respawns you in the centre with a short shield. Lose all 3 and the run ends.
- **Risk pays:** cores drift near mines, and the combo timer rewards daring, fast pickups.

## Controls

| Input | Action |
|---|---|
| WASD / arrow keys | Steer the skiff |
| Mouse | Aim |
| Click / Space (hold) | Fire pulse bolts |
| P / Esc | Pause |
| R / Enter | Restart after game over |
| M | Mute |

Touch works too: drag to steer toward your finger and fire.

## Running it

No build step, no network. Serve `game/` with any static server and open `game/index.html` in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Sound is synthesized live with WebAudio — no audio files. Your best score is saved in `localStorage`.

## Structure

- `game/index.html` — the page and its canvas
- `game/src/main.js` — game loop and screen state machine
- `game/src/world.js` — simulation: entities, waves, collisions, scoring
- `game/src/render.js` — all canvas drawing, HUD, title and game-over screens
- `game/src/config.js` — tuning constants (speeds, scores, spawn counts)
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/input.js` — keyboard, mouse and touch input
- `game/src/random.js` — seeded PRNG for deterministic screenshot scenes
- `game/src/shots.js` — deterministic scenes via `?shot=start|play|wave|end&seed=1`
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

## License

MIT © 2026 A HUMAEDI. See [LICENSE](LICENSE).
