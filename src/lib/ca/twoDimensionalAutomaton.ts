/**
 * Generic 2-D outer-totalistic cellular automaton: B{birth}/S{survive}.
 * Used both by Conway's Game of Life (B3/S23) and by cave generation (B678/S2345678).
 *
 * Grid is stored as a flat Uint8Array of length cols*rows where 1 = alive, 0 = dead.
 * Cells on the border (i == 0, j == 0, i == rows-1, j == cols-1) can be configured
 * to stay fixed (used by cave generation to maintain a solid stone border).
 */

export type BSRule = { born: Set<number>; survive: Set<number> };

export function parseBS(s: string): BSRule {
  const m = /^\s*B([0-8]*)\s*\/\s*S([0-8]*)\s*$/i.exec(s);
  if (!m) throw new Error(`Invalid B/S rule: ${s}`);
  return {
    born: new Set([...m[1]].map(Number)),
    survive: new Set([...m[2]].map(Number)),
  };
}

export const LIFE: BSRule = parseBS('B3/S23');
export const CAVE: BSRule = parseBS('B678/S2345678');

export function idx(x: number, y: number, cols: number): number {
  return y * cols + x;
}

/** Moore neighbourhood count (8 neighbours). Out-of-bounds neighbours count as 0. */
export function neighbourCount(grid: Uint8Array, cols: number, rows: number, x: number, y: number): number {
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    const ny = y + dy;
    if (ny < 0 || ny >= rows) continue;
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      if (nx < 0 || nx >= cols) continue;
      n += grid[ny * cols + nx];
    }
  }
  return n;
}

/** Apply one step of the rule into `next`. Returns `next`. */
export function step(
  grid: Uint8Array,
  next: Uint8Array,
  cols: number,
  rows: number,
  rule: BSRule,
  options: { borderAlive?: boolean } = {},
): Uint8Array {
  const { borderAlive } = options;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (borderAlive !== undefined && (x === 0 || y === 0 || x === cols - 1 || y === rows - 1)) {
        next[i] = borderAlive ? 1 : 0;
        continue;
      }
      const n = neighbourCount(grid, cols, rows, x, y);
      const alive = grid[i] === 1;
      next[i] = alive ? (rule.survive.has(n) ? 1 : 0) : rule.born.has(n) ? 1 : 0;
    }
  }
  return next;
}

export function randomGrid(cols: number, rows: number, density: number, seed?: () => number): Uint8Array {
  const rng = seed ?? Math.random;
  const g = new Uint8Array(cols * rows);
  for (let i = 0; i < g.length; i++) g[i] = rng() < density ? 1 : 0;
  return g;
}
