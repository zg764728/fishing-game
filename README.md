# Mallowmere: Last Light Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/zg764728/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/zg764728/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game for make.fun's [best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200) ($100 in USDC).
One angler, one wooden dock, and a whole day on a mountain lake that runs from
first pink light to firefly dark. Everything is drawn with canvas shapes and
every sound is synthesized with WebAudio — no images, no fonts, no libraries,
no network requests.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). Keyboard and mouse:

- **Aim** with the mouse; **hold** mouse or Space to charge the cast, release to throw.
  Where the bobber lands matters: the reed shallows, the lily beds and the deep
  middle each hold different fish, and dawn, noon, dusk and night change the odds again.
- **Wait** for the bite: ripples tighten, the bobber dips, a bright **!** pops.
  Click or press Space inside the bite window to hook. Too early scares the fish.
- **Reel** by holding mouse or Space. Holding pulls the fish closer but winds
  the line tension up; when the fish surges and leaps, let go or the line snaps.
  Keep tension in the green and walk the fish to the dock.
- Every catch is weighed, measured, priced and written into the day log.
  Coins buy better gear in the tackle shop: rod, line, lure and lantern.

Keys: `L` day log & shop, `B` shop, `1`–`4` buy upgrades while the panel is
open, `P` pause, `M` mute, `Enter` confirm, `R` new day after the summary.

## What is inside

- Ten invented species, from the Petalfin Minnow to the Lantern King, each with
  its own colours, pattern, size range, price, favourite water and favourite hour.
- A full day cycle: sky, sun and moon, mist, reflections, fireflies and a
  lantern that matters after dark.
- A tension-and-surge reeling fight, streak bonuses, a catch card, a day log
  that totals what the day was worth, and a four-line upgrade shop.
- Deterministic screenshot states: `game/index.html?shot=cover&seed=7`
  (also `catch`, `logshop`, `title`).

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` — or to `MAKEFUN_OUTPUT_DIR` outside the grader — and writes
`dossier.json` with the vendored make.fun library:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

MIT licensed; see `LICENSE`.
