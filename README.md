# Emberbrook Allotments

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/gokonk-7/best-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/gokonk-7/best-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A quiet, original gardening game for make.fun's **"Make the best gardening game"**
bounty. Tend 24 beds through four seasons: plant seeds, water them, harvest when
ripe, and sell at the market stall — while each crop loves one season, hates another,
and winter stops everything but the Moonpetal.

## How to play

- **Plant** — pick a seed from the pouch (click it, or keys `5`–`0`), then click an
  empty bed with the Trowel (`2`).
- **Water** — the Watering Can (`1`) is the tool in hand; click a bed to splash it.
  The can holds 10 splashes and refills at dawn. Watered soil grows, dry soil stalls,
  and a crop left thirsty for two days withers.
- **Harvest** — the Harvest Basket (`3`) picks ripe crops. Dewberry bushes fruit twice
  from one plant.
- **Hoe** — the Hoe (`4`) clears withered plants and feeds empty beds, restoring
  fertility that harvests wear down.
- **End Day** — `Space` (or the button) grows what is watered, dries or soaks the
  soil, rolls tomorrow's weather (rain waters free, heatwave bakes beds dry) and
  re-prices the market. Sell from the basket when the stall pays well.
- **Help** — `H` opens the how-to-play panel.

Six original crops pay off on different schedules: fast cheap Sunradish, sweet Star
Carrot, night-blooming Moonpetal (the only crop that grows in winter), heavy Ember
Tomato, twice-fruiting Dewberry, and the slow, huge Gold Pumpkin.

## Run

The game is static files under `game/` — no build step, no network request. Serve
`game/` with any static server and open `index.html` in a desktop browser, for
example:

```sh
cd game && python3 -m http.server 8123
# open http://localhost:8123/
```

Screenshots are deterministic scenes of the game's own code:
`?shot=cover|plant|harvest|winter&seed=7` (see `shots.json`).

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the loop.
- `game/src/config.js` — every tuning number, crop, season and colour.
- `game/src/random.js` — the seeded random source behind weather and prices.
- `game/src/world.js` — the rules: beds, soil, crops, seasons, market, coins.
- `game/src/render.js` — everything drawn: beds, plants, calendar, panels, the can.
- `game/src/input.js` — pointer and keyboard input, hit-tested to the panels.
- `game/src/audio.js` — synthesised WebAudio blips; no audio files.
- `game/src/shots.js` — the four screenshot scenes, played from the real rules.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game (cover first).

## License

MIT — see [LICENSE](LICENSE).

---

Built for [make.fun](https://make.fun/?ref=sqj6a0rx).
