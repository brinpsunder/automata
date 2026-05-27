import { CAVE, step, randomGrid } from '../ca/twoDimensionalAutomaton';

/**
 * Cave generator using B678/S2345678. We keep two buffers internally so the caller can
 * advance one step at a time and animate the generation.
 */
export class CaveGenerator {
  readonly cols: number;
  readonly rows: number;
  private current: Uint8Array;
  private next: Uint8Array;

  constructor(cols: number, rows: number, density = 0.45) {
    this.cols = cols;
    this.rows = rows;
    this.current = randomGrid(cols, rows, density);
    this.next = new Uint8Array(cols * rows);
    this.sealBorder(this.current);
  }

  step(): Uint8Array {
    step(this.current, this.next, this.cols, this.rows, CAVE, { borderAlive: true });
    const tmp = this.current;
    this.current = this.next;
    this.next = tmp;
    return this.current;
  }

  snapshot(): Uint8Array {
    return this.current.slice();
  }

  private sealBorder(g: Uint8Array) {
    const { cols, rows } = this;
    for (let x = 0; x < cols; x++) {
      g[x] = 1;
      g[(rows - 1) * cols + x] = 1;
    }
    for (let y = 0; y < rows; y++) {
      g[y * cols] = 1;
      g[y * cols + cols - 1] = 1;
    }
  }
}
