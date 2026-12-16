# Twin Peaks — Spot the Difference

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/hot-arch/twin-peaks-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/hot-arch/twin-peaks-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

Built for the [make.fun](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400) spot-the-difference bounty.

A complete, original spot-the-difference game that runs fully offline.
All artwork is hand-drawn inline SVG generated in code — no images, no
fonts, no CDN, no network requests of any kind.

## How to play

Open `index.html` in any desktop browser (double-click works), or build
with `main.ts` as described below and open the generated
`game/index.html`.

- Pick one of three scenes: **Lighthouse at Dusk**, **The Forest Cabin**,
  **Orbital Station**.
- Each scene hides **7 differences** between the Original and Changed
  pictures: things vanish, change colour, change count, flip, or drift.
- Click a changed spot on **either** picture to mark it. A wrong click
  adds **+5 seconds**. You get **3 hints** per scene (golden ring).
- Clear a scene to earn up to **3 stars** based on time, mistakes and
  hints. Clear all three for the final summary. Replay any scene to
  improve your best result.
- Keyboard: `Tab` to a picture, arrow keys move the crosshair,
  `Enter` confirms, `H` uses a hint.

## Build (submission entry point)

Requires Node.js 22.18+; zero dependencies (Node built-ins only).

```sh
node main.ts
# older Node 22: node --experimental-strip-types main.ts
```

This writes:

- `/output/game/index.html` — the complete game (single file)
- `/output/screenshots/*.png` — pre-rendered screenshots shipped in
  this repo (`screenshot.png` plus one per scene)

For local testing the output root can be redirected:

```sh
OUTPUT_DIR=./out node main.ts
# or: node main.ts --output ./out
```

`main.ts` also verifies that `index.html` contains no external URLs or
external asset references before writing it out.

## Files

| File | Purpose |
| --- | --- |
| `main.ts` | Build entry point: writes the game and screenshots to `/output` |
| `index.html` | The whole game: inline CSS/JS, three SVG scenes, game logic |
| `validate.js` | Self-test: data/artwork correspondence and hit-testing |
| `screenshot.png` | Side-by-side gameplay screenshot (scene 1) |
| `screenshots/` | One rendered screenshot per scene |
| `package.json` | Marks the repo as an ES module; `npm run build` / `npm test` |

## Self-test

```sh
node validate.js
```

Checks that the inline JS parses, that there are no external references,
that every level has exactly 7 differences whose data-table coordinates
match the tagged SVG elements in both pictures (disappearing elements
absent on the changed side), and that click hit-testing hits each
difference centre and misses far-away points.

## Design notes

- One scene-builder function per level renders both pictures; the
  changed side flips exactly the elements listed in the level's
  difference table, and each changed element carries a `data-diff` tag
  so the validator can prove data and artwork agree.
- Coordinate space is 800×600 per picture; hit radii are generous
  (36–88px) so the game feels fair at any window size.
- Responsive layout: pictures stack vertically on narrow windows.
