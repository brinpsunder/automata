<script lang="ts">
  import CanvasGrid from '../components/CanvasGrid.svelte';
  import { COLOR_DEAD, COLOR_ALIVE } from '../../types';
  import { LIFE, step, randomGrid } from '../ca/twoDimensionalAutomaton';

  type Props = { onBack: () => void };
  let { onBack }: Props = $props();

  const N = 96;
  const CELL = 10;

  let grid: Uint8Array = new Uint8Array(N * N);
  let next: Uint8Array = new Uint8Array(N * N);
  let running = $state(false);
  let speed = $state(15);
  let generation = $state(0);
  let redrawKey = $state(0);
  let timer: number | null = null;

  function tick() {
    // reuse starega grida ... 
    step(grid, next, N, N, LIFE);
    const tmp = grid;
    grid = next;
    next = tmp;
    generation++;
    redrawKey++;
  }

  function play() {
    if (running) return;
    running = true;
    timer = window.setInterval(tick, Math.max(8, 1000 / speed));
  }

  function stop() {
    running = false;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function stepOnce() {
    stop();
    tick();
  }

  function clear() {
    stop();
    grid = new Uint8Array(N * N);
    generation = 0;
    redrawKey++;
  }

  function randomize() {
    stop();
    grid = randomGrid(N, N, 0.35);
    generation = 0;
    redrawKey++;
  }

  function onPointer(gx: number, gy: number) {
    if (running) return;
    const i = gy * N + gx;
    grid[i] = grid[i] ? 0 : 1;
    redrawKey++;
  }

  function paint(data: Uint8ClampedArray) {
    for (let i = 0; i < grid.length; i++) {
      const c = grid[i] === 1 ? COLOR_ALIVE : COLOR_DEAD;
      const o = i * 4;
      data[o] = c[0];
      data[o + 1] = c[1];
      data[o + 2] = c[2];
      data[o + 3] = 255;
    }
  }

  $effect(() => {
    void speed;
    if (running && timer !== null) {
      clearInterval(timer);
      timer = window.setInterval(tick, Math.max(8, 1000 / speed));
    }
  });
</script>

<div class="canvas-page" style="width: {N * CELL + 24}px">
  <div class="page-header">
    <button class="button button-back" onclick={() => { stop(); onBack(); }}>← Nazaj</button>
    <h1>2D celični avtomat — Igra življenja</h1>
    <span></span>
  </div>

  <div class="card">
    <div class="row">
      <button
        class="button button-toggle {running ? 'button-danger' : 'button-primary'}"
        onclick={() => (running ? stop() : play())}
      >
        {running ? '⏸ Ustavi' : '▶ Zaženi'}
      </button>
      <button class="button" onclick={stepOnce}>Korak</button>
      <button class="button" onclick={randomize}>Naključno</button>
      <button class="button" onclick={clear}>Počisti</button>
      <label for="speed">Hitrost:</label>
      <input id="speed" type="range" min="1" max="60" bind:value={speed} />
      <span class="muted"><span class="num" style="min-width: 2ch">{speed}</span> korakov/s</span>
      <span class="muted">| pravilo B3/S23 | generacija <span class="num" style="min-width: 5ch">{generation}</span></span>
    </div>
    <div class="row">
      <span class="muted">Klikni / vleci po mreži, da postaviš celice (samo, ko ni v teku).</span>
    </div>
  </div>

  <div class="canvas-stage">
    <CanvasGrid
      cols={N}
      rows={N}
      cellSize={CELL}
      paint={paint}
      onPointer={onPointer}
      redrawKey={redrawKey}
      showGrid={true}
    />
  </div>
</div>
