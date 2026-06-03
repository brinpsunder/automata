<script lang="ts">
  import CanvasGrid from '../components/CanvasGrid.svelte';
  import { COLOR_DEAD, COLOR_ALIVE } from '../../types';
  import {
    buildRuleLookup,
    ruleToBinaryString,
    stepRow,
    singleSeedRow,
  } from '../ca/oneDimensionalAutomaton';

  type Props = { onBack: () => void };
  let { onBack }: Props = $props();

  const COLS = 160;
  const ROWS = 120;
  const CELL = 6;

  let rule = $state(30);
  let speed = $state(20);
  let running = $state(false);
  let currentRow = $state(0);
  let history: Uint8Array = new Uint8Array(COLS * ROWS);
  let redrawKey = $state(0);
  let timer: number | null = null;

  const binary = $derived(ruleToBinaryString(rule));

  function reset() {
    stop();
    history = new Uint8Array(COLS * ROWS);
    const seed = singleSeedRow(COLS);
    history.set(seed, 0);
    currentRow = 0;
    redrawKey++;
  }

  function tick() {
    if (currentRow >= ROWS - 1) {
      stop();
      return;
    }
    const lut = buildRuleLookup(rule);
    const prev = history.subarray(currentRow * COLS, (currentRow + 1) * COLS);
    const next = stepRow(prev, lut);
    history.set(next, (currentRow + 1) * COLS);
    currentRow++;
    redrawKey++;
  }

  function play() {
    if (running) return;
    if (currentRow >= ROWS - 1) reset();
    running = true;
    const interval = Math.max(8, 1000 / speed);
    timer = window.setInterval(tick, interval);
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

  function onPointer(gx: number, gy: number) {
    if (running) return;
    if (gy !== 0) return; // only seed row 0
    history[gx] = history[gx] ? 0 : 1;
    if (currentRow !== 0) currentRow = 0;
    redrawKey++;
  }

  function paint(data: Uint8ClampedArray) {
    for (let i = 0; i < history.length; i++) {
      const v = history[i] === 1 ? COLOR_ALIVE : COLOR_DEAD;
      const o = i * 4;
      data[o] = v[0];
      data[o + 1] = v[1];
      data[o + 2] = v[2];
      data[o + 3] = 255;
    }
  }

  // restart speed timer when speed changes during play
  $effect(() => {
    void speed;
    if (running && timer !== null) {
      clearInterval(timer);
      timer = window.setInterval(tick, Math.max(8, 1000 / speed));
    }
  });

  // Restart the simulation whenever the rule changes — debounced so typing a
  // multi-digit number doesn't reset on every keystroke. The simulation is
  // stopped immediately so no rows are drawn with the partially-typed rule
  // before the debounced reset fires.
  let ruleInitialised = false;
  let ruleDebounceTimer: number | null = null;
  let wasRunningBeforeRuleChange = false;
  $effect(() => {
    void rule;
    if (!ruleInitialised) {
      ruleInitialised = true;
      return;
    }
    // First keystroke of a change burst: remember whether we need to resume.
    if (ruleDebounceTimer === null) {
      wasRunningBeforeRuleChange = running;
    }
    stop();
    if (ruleDebounceTimer !== null) clearTimeout(ruleDebounceTimer);
    ruleDebounceTimer = window.setTimeout(() => {
      ruleDebounceTimer = null;
      reset();
      if (wasRunningBeforeRuleChange) play();
    }, 300);
  });

  reset();
</script>

<div class="canvas-page" style="width: {COLS * CELL + 24}px">
  <div class="page-header">
    <button class="button button-back" onclick={() => { stop(); onBack(); }}>← Nazaj</button>
    <h1>1D celični avtomat (Wolfram)</h1>
    <span></span>
  </div>

  <div class="card">
    <div class="row">
      <label for="rule">Pravilo (0–255):</label>
      <input
        id="rule"
        type="number"
        min="0"
        max="255"
        bind:value={rule}
        oninput={() => { rule = Math.min(255, Math.max(0, rule | 0)); }}
      />
      <span class="binary">{binary}</span>
      <span class="muted">trenutna vrstica <span class="num" style="min-width: 3ch">{currentRow + 1}</span>/{ROWS}</span>
    </div>
    <div class="row">
      <button
        class="button button-toggle {running ? 'button-danger' : 'button-primary'}"
        onclick={() => (running ? stop() : play())}
      >
        {running ? '⏸ Ustavi' : '▶ Zaženi'}
      </button>
      <button class="button" onclick={stepOnce}>Korak</button>
      <button class="button" onclick={reset}>Ponastavi</button>
      <label for="speed">Hitrost:</label>
      <input id="speed" type="range" min="1" max="120" bind:value={speed} />
      <span class="muted"><span class="num" style="min-width: 3ch">{speed}</span> korakov/s</span>
    </div>
    <div class="row">
      <span class="muted">Klikni v zgornjo vrstico za dodatne začetne celice (samo, ko ni v teku).</span>
    </div>
  </div>

  <div class="canvas-stage">
    <CanvasGrid
      cols={COLS}
      rows={ROWS}
      cellSize={CELL}
      paint={paint}
      onPointer={onPointer}
      redrawKey={redrawKey}
    />
  </div>
</div>
