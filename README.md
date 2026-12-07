# Starfall Frontier

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/824568464-spec/starfall-frontier/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/824568464-spec/starfall-frontier/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A space exploration game for the make.fun bounty **"Make the best space exploration game"** — https://make.fun/bounty/best-space-exploration-game-20261204-1200.

You are the pilot of the survey ship **SS Kestrel-7**, charting the Helios Prime
star system. Scan five worlds, find three hidden anomalies, mine asteroids,
trade ore for credits at Waystation Kestrel, and mind your fuel — the star
burns hotter the closer you fly.

## How to play

- **W / ↑** thrust, **A D / ← →** turn, **SPACE** brake
- **E** scan a planet, mine an asteroid, or dock at the station (when in range)
- **Click** anywhere to set an autopilot waypoint; click a nearby body to act on it
- **M** mute, **ENTER** launch / restart

## Goal

Complete the **Grand Survey**: scan all 5 planets, find all 3 anomalies.
Earning 250 credits at the station is the third objective. Run out of hull or
fuel and the expedition is lost.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Plain static files under `game/` — no build step, no network requests, no
libraries. All art is drawn on canvas; all sounds are synthesised with WebAudio.

## Screenshots

Four real renders of the game running in a desktop browser:

1. `1-title.png` — the title screen over the live star system
2. `2-survey.png` — mid-expedition: planets scanned, ore in the hold, log filling up
3. `3-scan.png` — parked beside a freshly scanned world, anomaly found
4. `4-victory.png` — the Grand Survey complete

Retake them with `?shot=title|survey|scan|win` on the game URL.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning constants
- `game/src/random.js` — seeded RNG (same seed, same system)
- `game/src/world.js` — simulation: planets, rocks, station, anomalies, economy
- `game/src/input.js` — keyboard + mouse
- `game/src/render.js` — canvas drawing: star system, ship, HUD, minimap, log
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — screenshot scenes (`?shot=title|survey|scan|win`)
- `game/src/main.js` — entry point
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — 4 real renders of the game running in a browser

## License

MIT — see `LICENSE`.
