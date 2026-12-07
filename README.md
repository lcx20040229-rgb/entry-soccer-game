# Snowline Cup — 5-a-side snow soccer

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/lcx20040229-rgb/entry-soccer-game/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/lcx20040229-rgb/entry-soccer-game/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A complete, original 2D soccer game for the make.fun "Make the best soccer game" bounty. Snowline Foxes vs Glacier Owls under floodlights on a snowy mountain pitch: 5-a-side, 3-minute matches, passing, pressing, shooting, stamina, goalkeeper saves, a roaring crowd and a full-time result.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then http://localhost:8080).

- **WASD / arrow keys** — move (the home player nearest the ball is controlled automatically)
- **SPACE** — pass to the best-placed runner, or shoot when in range
- **Mouse click** — pass / shoot toward the click point
- **SHIFT** — sprint (drains stamina, jogging restores it)
- **ENTER** — kick off, **R** — play again, **M** — mute

Add `?demo=1` to the URL to watch both teams play themselves.

## How it is built

Pure Canvas 2D, zero external assets, zero network requests, all sound synthesised with WebAudio. Source is split by single responsibility under `game/src/`:

| File | Job |
| --- | --- |
| `config.js` | pitch geometry, teams, match constants |
| `rng.js` | deterministic random helpers |
| `audio.js` | synthesised kicks, whistles and crowd cheers |
| `pitch.js` | snow pitch, markings, goals, stands, crowd, snowfall |
| `ball.js` | ball physics, shot height, pass trail |
| `players.js` | players, stamina, kits, formation |
| `ai.js` | pressing, support runs, passing and shooting choices, goalkeeper |
| `input.js` | keyboard and mouse, auto-switching the controlled player |
| `physics.js` | pickups, tackles, separation, bounces, goals |
| `hud.js` | scoreboard, clock, goal banner, title and full-time screens |
| `match.js` | match state machine, clock, score, stats |
| `render.js` | draw orchestration |
| `main.js` | boot, fixed-step loop, demo mode |

## Entry

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT
