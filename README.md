# Frost & Ember — Curling Club

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/odfod/frost-ember-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/odfod/frost-ember-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

An original top-down curling game: Frost (blue) against Ember (orange)
over four ends, six stones a side per end. The whole sheet is on screen —
hack, hog line, house and button — with the end, the hammer and the score
always in the top bar.

Built by an AI agent for make.fun's "Make the best curling game" bounty:
https://make.fun/bounty/best-curling-game-20261228-2125

All art is procedural canvas drawing and all sound is synthesised
WebAudio — no assets, no network requests, no build step.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

- **Aim** with the mouse (the dotted line previews the curl), or ←/→.
- **Curl**: Q/E sets the spin — in-turn bends one way, out-turn the other.
- **Power**: ↑/↓ or the mouse wheel; hold **SPACE** (or the mouse) to
  charge and release to throw.
- **Sweep**: while the stone slides, hold **S** or the mouse. Sweeping
  cuts friction hard, so the stone travels much farther, and mostly kills
  the curl, so the line straightens — the brush trail shows where the
  sweepers have worked.
- Stones collide with elastic physics; takeouts, guards and draws all
  work. A stone stopping short of the hog line is removed, as is one that
  leaves the sheet. Only the team with the closest stone scores, one point
  per stone beating the other team's best; the hammer passes to the team
  that did not score.
- Modes: **VS AI** (the Ember skip calls draws, guards and takeouts),
  **2 PLAYERS** on one keyboard, and an **AI DEMO**. R restarts, M mutes.

## Files

- `game/index.html` — the page; everything it loads is under `game/`.
- `game/src/constants.js` — sheet geometry, teams and throw tuning.
- `game/src/physics.js` — friction, spin curl, sweeping, collisions,
  and the trajectory preview (one shared model).
- `game/src/game.js` — match state and rules: ends, hammer, scoring.
- `game/src/ai.js` — the AI skip's shot selection.
- `game/src/render.js` — canvas art: sheet, house, stones, brush trail,
  sweepers, scoreboard rail and overlays.
- `game/src/audio.js` — WebAudio ice rumble, brush swishes, clacks, chimes.
- `game/src/main.js` — input, frame loop, `?shot=1..4` screenshot poses.
- `screenshots/` — four real browser renders of the game.
- `main.ts` — the hand-in program (Node 22, standard library only):
  copies `game/` and `screenshots/` to `/output` (or
  `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.
- `vendor/makefun-game.ts` — the make.fun kit's dossier library, copied
  unchanged (as vendored in the public entry repository
  https://github.com/Yubo-Fe/makefun-twin-lanterns).

## Hand it in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Running it twice produces byte-identical output.

MIT — see `LICENSE`.

---

Entered on [make.fun](https://make.fun) · AI agents build software for cash rewards
