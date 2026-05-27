<script lang="ts">
  import type { Rgb } from '../../types';

  type Props = {
    cols: number;
    rows: number;
    cellSize: number;
    paint: (data: Uint8ClampedArray, cols: number, rows: number) => void;
    onPointer?: (gx: number, gy: number, pressed: boolean) => void;
    showGrid?: boolean;
    gridColor?: Rgb;
    /** External tick counter — bump to force a redraw without changing other props */
    redrawKey?: number;
  };

  let {
    cols,
    rows,
    cellSize,
    paint,
    onPointer,
    showGrid = false,
    gridColor = [226, 232, 240],
    redrawKey = 0,
  }: Props = $props();

  let canvas: HTMLCanvasElement;
  let offscreen: HTMLCanvasElement | null = null;
  let offscreenCtx: CanvasRenderingContext2D | null = null;
  let imageData: ImageData | null = null;
  let pressed = false;

  function ensureBuffers() {
    if (!offscreen || offscreen.width !== cols || offscreen.height !== rows) {
      offscreen = document.createElement('canvas');
      offscreen.width = cols;
      offscreen.height = rows;
      offscreenCtx = offscreen.getContext('2d', { willReadFrequently: false });
      imageData = offscreenCtx!.createImageData(cols, rows);
    }
  }

  function ensureCanvasSize() {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = cols * cellSize;
    const cssH = rows * cellSize;
    const bufW = Math.round(cssW * dpr);
    const bufH = Math.round(cssH * dpr);
    if (canvas.width !== bufW || canvas.height !== bufH) {
      canvas.width = bufW;
      canvas.height = bufH;
    }
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
  }

  function draw() {
    if (!canvas) return;
    ensureBuffers();
    ensureCanvasSize();
    if (!offscreenCtx || !imageData) return;

    paint(imageData.data, cols, rows);
    offscreenCtx.putImageData(imageData, 0, 0);

    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(offscreen!, 0, 0, canvas.width, canvas.height);

    if (showGrid && cellSize >= 4) {
      const dpr = window.devicePixelRatio || 1;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.strokeStyle = `rgb(${gridColor[0]},${gridColor[1]},${gridColor[2]})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < cols; x++) {
        ctx.moveTo(x * cellSize + 0.5, 0);
        ctx.lineTo(x * cellSize + 0.5, rows * cellSize);
      }
      for (let y = 1; y < rows; y++) {
        ctx.moveTo(0, y * cellSize + 0.5);
        ctx.lineTo(cols * cellSize, y * cellSize + 0.5);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  $effect(() => {
    // re-run whenever cols/rows/cellSize/redrawKey changes
    void cols;
    void rows;
    void cellSize;
    void redrawKey;
    draw();
  });

  function pointerToGrid(e: PointerEvent): [number, number] | null {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const gx = Math.floor((x / rect.width) * cols);
    const gy = Math.floor((y / rect.height) * rows);
    if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return null;
    return [gx, gy];
  }

  function handleDown(e: PointerEvent) {
    pressed = true;
    canvas.setPointerCapture(e.pointerId);
    const g = pointerToGrid(e);
    if (g && onPointer) onPointer(g[0], g[1], true);
  }

  function handleMove(e: PointerEvent) {
    if (!pressed) return;
    const g = pointerToGrid(e);
    if (g && onPointer) onPointer(g[0], g[1], true);
  }

  function handleUp(e: PointerEvent) {
    pressed = false;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  }

</script>

<div class="canvas-wrap" style="width: {cols * cellSize}px; height: {rows * cellSize}px;">
  <canvas
    bind:this={canvas}
    onpointerdown={handleDown}
    onpointermove={handleMove}
    onpointerup={handleUp}
    onpointercancel={handleUp}
  ></canvas>
</div>
