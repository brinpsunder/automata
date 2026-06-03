<script lang="ts">
  import CanvasGrid from '../components/CanvasGrid.svelte';
  import { ElementGrid } from '../elements/grid';
  import { CaveGenerator } from '../elements/caveGen';
  import {
    ElementKind,
    ELEMENT_COLORS,
    ELEMENT_LABELS,
    waterColor,
    type ElementKindValue,
  } from '../../types';

  type Props = { onBack: () => void };
  let { onBack }: Props = $props();

  const N = 96;
  const CELL = 10;
  const CAVE_STEPS = 15;

  type Phase = 'generating' | 'ready';

  let phase = $state<Phase>('generating');
  let caveStep = $state(0);
  let generation = $state(0);
  let running = $state(false);
  let speed = $state(20);
  let brush = $state(2);
  let selected = $state<ElementKindValue>(ElementKind.Sand);
  let redrawKey = $state(0);

  let cave: CaveGenerator;
  let grid: ElementGrid;
  let caveTimer: number | null = null;
  let simTimer: number | null = null;

  function startCaveGeneration() {
    phase = 'generating';
    caveStep = 0;
    running = false;
    cave = new CaveGenerator(N, N, 0.45);
    grid = new ElementGrid(N, N);
    grid.loadCave(cave.snapshot());
    redrawKey++;
    caveTimer = window.setInterval(() => {
      cave.step();
      grid.loadCave(cave.snapshot());
      caveStep++;
      redrawKey++;
      if (caveStep >= CAVE_STEPS) {
        finishCaveGeneration();
      }
    }, 80);
  }

  function finishCaveGeneration() {
    if (caveTimer !== null) {
      clearInterval(caveTimer);
      caveTimer = null;
    }
    phase = 'ready';
    generation = 0;
  }

  function play() {
    if (running || phase !== 'ready') return;
    running = true;
    simTimer = window.setInterval(simTick, Math.max(8, 1000 / speed));
  }

  function stop() {
    running = false;
    if (simTimer !== null) {
      clearInterval(simTimer);
      simTimer = null;
    }
  }

  function simTick() {
    grid.step();
    generation++;
    redrawKey++;
  }

  function stepOnce() {
    if (phase !== 'ready') return;
    stop();
    simTick();
  }

  function clearInterior() {
    if (phase !== 'ready') return;
    stop();
    grid.clearInterior();
    generation = 0;
    redrawKey++;
  }

  function regenerateCave() {
    stop();
    if (caveTimer !== null) {
      clearInterval(caveTimer);
      caveTimer = null;
    }
    startCaveGeneration();
  }

  function onPointer(gx: number, gy: number) {
    if (phase !== 'ready') return;
    grid.paintAt(gx, gy, selected, brush);
    redrawKey++;
  }

  function paint(data: Uint8ClampedArray) {
    grid.paint(data);
  }

  function elementSwatch(k: ElementKindValue): string {
    if (k === ElementKind.Water) {
      const [r, g, b] = waterColor(60);
      return `rgb(${r},${g},${b})`;
    }
    const [r, g, b] = ELEMENT_COLORS[k];
    return `rgb(${r},${g},${b})`;
  }

  $effect(() => {
    void speed;
    if (running && simTimer !== null) {
      clearInterval(simTimer);
      simTimer = window.setInterval(simTick, Math.max(8, 1000 / speed));
    }
  });

  function cleanup() {
    stop();
    if (caveTimer !== null) {
      clearInterval(caveTimer);
      caveTimer = null;
    }
  }

  startCaveGeneration();

  // Svelte 5 cleanup on destroy
  $effect(() => {
    return cleanup;
  });

  const placeable: ElementKindValue[] = [
    ElementKind.Sand,
    ElementKind.Wood,
    ElementKind.Water,
    ElementKind.Fire,
    ElementKind.Stone,
    ElementKind.Balloon,
    ElementKind.Empty,
  ];
</script>

<div class="canvas-page" style="width: {N * CELL + 24}px">
  <div class="page-header">
    <button class="button button-back" onclick={() => { cleanup(); onBack(); }}>← Nazaj</button>
    <h1>Simulacija elementov v jami</h1>
    <span></span>
  </div>

  <div class="card">
    {#if phase === 'generating'}
      <div class="row">
        <strong>Generiram jamo…</strong>
        <span class="muted">korak <span class="num" style="min-width: 2ch">{caveStep}</span>/{CAVE_STEPS} (pravilo B678/S2345678)</span>
        <button class="button" onclick={finishCaveGeneration}>Preskoči animacijo</button>
      </div>
    {:else}
      <div class="row">
        <button
          class="button button-toggle {running ? 'button-danger' : 'button-primary'}"
          onclick={() => (running ? stop() : play())}
        >
          {running ? '⏸ Ustavi' : '▶ Zaženi'}
        </button>
        <button class="button" onclick={stepOnce}>Korak</button>
        <button class="button" onclick={clearInterior}>Počisti</button>
        <button class="button" onclick={regenerateCave}>Nova jama</button>
        <label for="speed">Hitrost:</label>
        <input id="speed" type="range" min="1" max="60" bind:value={speed} />
        <span class="muted"><span class="num" style="min-width: 2ch">{speed}</span> korakov/s</span>
        <label for="brush">Velikost čopiča:</label>
        <input id="brush" type="range" min="0" max="6" bind:value={brush} />
        <span class="muted"><span class="num" style="min-width: 1ch">{brush}</span></span>
        <span class="muted">| generacija <span class="num" style="min-width: 5ch">{generation}</span></span>
      </div>
      <div class="row">
        <span class="muted">Element:</span>
        {#each placeable as k}
          <button
            class="button"
            aria-pressed={selected === k}
            onclick={() => (selected = k)}
          >
            <span class="swatch" style="background: {elementSwatch(k)};"></span>
            {ELEMENT_LABELS[k]}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <div class="canvas-stage">
    <CanvasGrid
      cols={N}
      rows={N}
      cellSize={CELL}
      paint={paint}
      onPointer={onPointer}
      redrawKey={redrawKey}
    />
  </div>
</div>
