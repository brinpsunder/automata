# Cellular Automata

![Element simulation demo](docs/simulation.gif)

Built with Svelte 5 + TypeScript + Vite. Every cell is rendered directly through
HTML Canvas 2D — no drawing libraries, just pixel buffers scaled with `drawImage`.

For a detailed technical walk-through of the code see
[code_explanation.md](../code_explanation.md) (in the parent
`automata_new/` directory). A Slovene version of this README is in
[README-SLO.md](README-SLO.md).

## The three modes

1. **1D Cellular Automaton (Wolfram)** — the user enters a rule in decimal form
   (0–255); the app shows the rule's binary form and computes the grid one row
   at a time, starting from a single live cell.
2. **2D Conway's Game of Life (B3/S23)** — classic Life on a 96 × 96 square
   grid; supports manual drawing, random fill, and adjustable speed.
3. **Element simulation in a cave** — first generates a cave using the
   `B678/S2345678` rule (15 generations with a sealed border), then lets the
   user drop sand, wood, water, fire and a bonus *balloon* (drifts upward,
   pops on contact). Water carries a real-valued mass (can exceed 100 %) and
   is rendered in six shades of blue depending on fullness.

## Running

### With Make (recommended)

```bash
make install   # install dependencies (npm install)
make dev       # dev server at http://localhost:5173 (alias: make run)
make build     # production build into dist/
make preview   # preview the built app
make check     # type checks (svelte-check + tsc)
make serve     # serve dist/ with npx http-server
make clean     # remove node_modules, package-lock.json and dist/
```

### Direct npm

```bash
npm install
npm run dev       # dev server at http://localhost:5173
npm run check     # svelte-check + tsc type checks
npm run build     # production build into dist/
npm run preview   # preview the built app
```

## Project layout

```
src/
├── App.svelte                 — top-level router: menu ↔ active mode
├── main.ts                    — entry point
├── app.css                    — global styles
├── types.ts                   — Mode, ElementKind, palette, constants
└── lib/
    ├── components/
    │   ├── Menu.svelte        — mode picker
    │   └── CanvasGrid.svelte  — generic Canvas 2D renderer
    ├── ca/
    │   ├── oneDimensionalAutomaton.ts   — Wolfram rule LUT + row step
    │   └── twoDimensionalAutomaton.ts   — B/S evaluator (Life and cave gen)
    ├── modes/
    │   ├── OneD.svelte
    │   ├── GameOfLife.svelte
    │   └── ElementSim.svelte
    └── elements/
        ├── caveGen.ts         — cave generator
        └── grid.ts            — element physics (sand, water, fire, smoke, wood, balloon)
```

## Element rules

- **Sand** — falls straight down; if blocked, tries down-left and down-right
  diagonals at random (forms a pyramid); sinks through water by swapping cells.
- **Wood** — falls straight down; floats on water with amount ≥ 30; ignites
  when any 8-neighbour is fire.
- **Fire** — picks a random target among {down-left, down, down-right}; if the
  target is wood, the wood ignites and the original fire becomes dark smoke;
  if it can't move and is over a non-flammable, it becomes light smoke.
- **Smoke (light and dark)** — has a finite lifetime in generations; prefers
  to move up or upper-diagonal, falls back to lateral motion.
- **Water** — real-valued mass; flows down → down-diagonal split → horizontal
  level → upward overflow when mass > 100 % (this is what lets wood float).
- **Balloon** *(bonus)* — drifts randomly upward; pops on contact with any
  non-empty cell.
- **Stone** — static; forms the cave border and the cave walls.

## References

- Wolfram catalogue of 1D rules:
  <https://mathworld.wolfram.com/ElementaryCellularAutomaton.html>
- Conway's Game of Life:
  <https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life>
- Cave generation via cellular automata:
  <https://www.jeremykun.com/2012/07/29/the-cellular-automaton-method-for-cave-generation/>
