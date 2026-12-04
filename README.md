# mf-spacescan-1204

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Ethan-Zen/pale-horizon/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Ethan-Zen/pale-horizon/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**PALE HORIZON** is a deep-survey space exploration game: you fly the survey cutter *Kestrel* across a chart of thirty-three suns, spend a finite fuel tank choosing lanes, sweep systems for worlds and sites, land a rover on shelf ice and crater floors, and log every find — ice to crack into fuel, helium vents, wrecks worth cutting open, spore gardens, and the shard signals that open the road to PALE, the horizon the charts name but nobody has reached. Fuel and days are the whole decision: a jump is a route you cannot take back, and what you find decides where you can go next.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Then open http://localhost:8080 and play with the keyboard and mouse: **click** a sun to plot a course, **J** to jump, **S** to sweep the system, **X** to survey a site, **L** to put the rover down, **R** to crack ice into fuel, **TAB** for the in-system plot, **C** for the field notes.

The game is plain static files under `game/` — no build step, no network request, no library. `main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rywn2b8e&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
