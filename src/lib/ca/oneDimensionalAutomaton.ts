/**
 * Elementary 1-D cellular automaton (Wolfram).
 * A rule is a number 0..255 whose 8 bits map the 8 possible 3-cell neighbourhoods
 * (left, centre, right) to the new state of the centre cell.
 */

export type Row = Uint8Array;

export function buildRuleLookup(rule: number): Uint8Array {
  const r = rule & 0xff;
  const lut = new Uint8Array(8);
  for (let i = 0; i < 8; i++) lut[i] = (r >> i) & 1;
  return lut;
}

export function ruleToBinaryString(rule: number): string {
  return (rule & 0xff).toString(2).padStart(8, '0');
}

/** Compute the next row, treating off-grid neighbours as 0 (dead). */
export function stepRow(prev: Row, lut: Uint8Array): Row {
  const cols = prev.length;
  const next = new Uint8Array(cols);
  for (let x = 0; x < cols; x++) {
    const l = x > 0 ? prev[x - 1] : 0;
    const c = prev[x];
    const r = x < cols - 1 ? prev[x + 1] : 0;
    const idx = (l << 2) | (c << 1) | r;
    next[x] = lut[idx];
  }
  return next;
}

export function singleSeedRow(cols: number): Row {
  const row = new Uint8Array(cols);
  row[(cols / 2) | 0] = 1;
  return row;
}
