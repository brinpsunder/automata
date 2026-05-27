import {
  ElementKind,
  type ElementKindValue,
  ELEMENT_COLORS,
  waterColor,
  SMOKE_LIFETIME,
  WATER_FULL,
  WATER_MIN_DRAW,
} from '../../types';

/**
 * Element simulation grid.
 *
 * Stores three parallel typed arrays per cell:
 *   kind:  what kind of element occupies the cell (stone, sand, fire, smoke, water, …)
 *   water: amount of water in the cell (may exceed WATER_FULL = 100; rendered as graduated blues)
 *   life:  per-element generation counter (used for smoke time-to-live)
 *
 * One step processes the grid bottom-up using a per-cell "moved" flag, which is
 * the standard falling-sand approach. Bottom-up traversal makes falling elements
 * cascade naturally; rising elements (smoke, balloon) still work because moving up
 * targets a row we've already processed, and the moved flag prevents re-processing.
 *
 * The border (i == 0 or rows-1, j == 0 or cols-1) is filled with Stone and never
 * processed, so all rules can read 8-neighbours without bounds checks.
 */
export class ElementGrid {
  readonly cols: number;
  readonly rows: number;
  kind: Uint8Array;
  water: Float32Array;
  life: Uint8Array;
  private moved: Uint8Array;

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    const n = cols * rows;
    this.kind = new Uint8Array(n);
    this.water = new Float32Array(n);
    this.life = new Uint8Array(n);
    this.moved = new Uint8Array(n);
    this.sealBorder();
  }

  idx(x: number, y: number): number {
    return y * this.cols + x;
  }

  sealBorder() {
    const { cols, rows, kind } = this;
    for (let x = 0; x < cols; x++) {
      kind[x] = ElementKind.Stone;
      kind[(rows - 1) * cols + x] = ElementKind.Stone;
    }
    for (let y = 0; y < rows; y++) {
      kind[y * cols] = ElementKind.Stone;
      kind[y * cols + cols - 1] = ElementKind.Stone;
    }
  }

  /** Replace contents (e.g. after cave generation). Border is re-sealed afterward. */
  loadCave(stone: Uint8Array) {
    if (stone.length !== this.kind.length) {
      throw new Error('cave size mismatch');
    }
    for (let i = 0; i < stone.length; i++) {
      this.kind[i] = stone[i] === 1 ? ElementKind.Stone : ElementKind.Empty;
      this.water[i] = 0;
      this.life[i] = 0;
    }
    this.sealBorder();
  }

  /** Erase all non-stone content (keeps the cave walls). */
  clearInterior() {
    const { cols, rows } = this;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const i = y * cols + x;
        if (this.kind[i] !== ElementKind.Stone) {
          this.kind[i] = ElementKind.Empty;
          this.water[i] = 0;
          this.life[i] = 0;
        }
      }
    }
  }

  /** Place an element at (x, y), respecting the brush radius. Border cells are never overwritten. */
  paintAt(x: number, y: number, kind: ElementKindValue, brushRadius: number) {
    const r = Math.max(0, brushRadius | 0);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx <= 0 || ny <= 0 || nx >= this.cols - 1 || ny >= this.rows - 1) continue;
        const i = ny * this.cols + nx;
        // Don't paint over stones — the cave is fixed terrain.
        if (this.kind[i] === ElementKind.Stone && kind !== ElementKind.Empty) continue;
        this.kind[i] = kind;
        if (kind === ElementKind.Water) {
          this.water[i] = WATER_FULL;
        } else {
          this.water[i] = 0;
        }
        if (kind === ElementKind.LightSmoke || kind === ElementKind.DarkSmoke) {
          this.life[i] = SMOKE_LIFETIME;
        } else {
          this.life[i] = 0;
        }
      }
    }
  }

  swap(a: number, b: number) {
    const { kind, water, life } = this;
    const k = kind[a]; kind[a] = kind[b]; kind[b] = k;
    const w = water[a]; water[a] = water[b]; water[b] = w;
    const l = life[a]; life[a] = life[b]; life[b] = l;
    this.moved[a] = 1;
    this.moved[b] = 1;
  }

  setEmpty(i: number) {
    this.kind[i] = ElementKind.Empty;
    this.water[i] = 0;
    this.life[i] = 0;
  }

  /** Run one simulation step over all interior cells. */
  step() {
    this.moved.fill(0);

    // First pass — wood ignition (read-only over kind, mutates kind→fire for wood adjacent to fire).
    // We collect ignitions first so the order of processing in the second pass doesn't matter
    // for ignition decisions.
    const { cols, rows, kind } = this;
    const toIgnite: number[] = [];
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const i = y * cols + x;
        if (kind[i] !== ElementKind.Wood) continue;
        if (this.hasFireNeighbour(x, y)) toIgnite.push(i);
      }
    }
    for (const i of toIgnite) {
      kind[i] = ElementKind.Fire;
      this.life[i] = 0;
    }

    // Second pass — movement, bottom-up.
    for (let y = rows - 2; y >= 1; y--) {
      const xs = this.shuffledRow();
      for (const x of xs) {
        const i = y * cols + x;
        if (this.moved[i]) continue;
        switch (kind[i]) {
          case ElementKind.Sand: this.stepSand(x, y, i); break;
          case ElementKind.Wood: this.stepWood(x, y, i); break;
          case ElementKind.Fire: this.stepFire(x, y, i); break;
          case ElementKind.Water: this.stepWater(x, y, i); break;
          case ElementKind.LightSmoke:
          case ElementKind.DarkSmoke: this.stepSmoke(x, y, i); break;
          case ElementKind.Balloon: this.stepBalloon(x, y, i); break;
          // Empty / Stone / others: nothing to do
        }
      }
    }
  }

  /* ----------------------- per-element behaviours ----------------------- */

  private stepSand(x: number, y: number, i: number) {
    const below = i + this.cols;
    if (this.canSandSettleInto(below)) { this.settleSand(i, below); return; }
    const bl = below - 1;
    const br = below + 1;
    const leftFirst = Math.random() < 0.5;
    const a = leftFirst ? bl : br;
    const b = leftFirst ? br : bl;
    if (this.canSandSettleInto(a)) { this.settleSand(i, a); return; }
    if (this.canSandSettleInto(b)) { this.settleSand(i, b); return; }
  }

  private canSandSettleInto(target: number): boolean {
    const k = this.kind[target];
    if (k === ElementKind.Empty) return true;
    // Sand sinks through water by displacing it.
    if (k === ElementKind.Water) return true;
    return false;
  }

  private settleSand(from: number, to: number) {
    if (this.kind[to] === ElementKind.Water) {
      // Displace: swap sand and water cells.
      this.swap(from, to);
    } else {
      this.swap(from, to);
    }
  }

  private stepWood(x: number, y: number, i: number) {
    void x; void y;
    const below = i + this.cols;
    const bk = this.kind[below];
    // Floats on water: stand on top, do not sink.
    if (bk === ElementKind.Water && this.water[below] >= 30) return;
    if (bk === ElementKind.Empty) {
      this.swap(i, below);
    }
  }

  private stepFire(x: number, y: number, i: number) {
    // Fire tries one of {down-left, down, down-right} at random.
    const dirs = [i + this.cols - 1, i + this.cols, i + this.cols + 1];
    // shuffle in-place
    for (let j = dirs.length - 1; j > 0; j--) {
      const r = Math.floor(Math.random() * (j + 1));
      [dirs[j], dirs[r]] = [dirs[r], dirs[j]];
    }
    for (const t of dirs) {
      const k = this.kind[t];
      if (k === ElementKind.Wood) {
        // Igniting wood — wood becomes fire, original fire becomes dark smoke.
        this.kind[t] = ElementKind.Fire;
        this.life[t] = 0;
        this.kind[i] = ElementKind.DarkSmoke;
        this.life[i] = SMOKE_LIFETIME;
        this.water[i] = 0;
        this.moved[i] = 1;
        this.moved[t] = 1;
        return;
      }
      if (k === ElementKind.Empty) {
        // Move into empty space.
        this.swap(i, t);
        return;
      }
    }
    // Couldn't move; check what's directly below to decide what kind of smoke it leaves behind.
    const below = i + this.cols;
    const bk = this.kind[below];
    if (bk === ElementKind.Water || bk === ElementKind.Stone) {
      this.kind[i] = ElementKind.LightSmoke;
    } else if (bk === ElementKind.Wood) {
      // edge case: wood directly below but not in the random dir list (it is in the list, but
      // we may have hit a non-empty non-wood; we still favour dark smoke if wood is right below)
      this.kind[i] = ElementKind.DarkSmoke;
    } else {
      this.kind[i] = ElementKind.LightSmoke;
    }
    this.life[i] = SMOKE_LIFETIME;
    this.water[i] = 0;
    this.moved[i] = 1;
  }

  private stepSmoke(x: number, y: number, i: number) {
    void x; void y;
    // Decrement life; smoke dies when life reaches 0.
    if (this.life[i] <= 1) {
      this.setEmpty(i);
      this.moved[i] = 1;
      return;
    }
    this.life[i]--;

    const above = i - this.cols;
    const ul = above - 1;
    const ur = above + 1;
    const left = i - 1;
    const right = i + 1;

    // Prefer up, then up-diagonals.
    const upChoices = [above, ul, ur];
    for (let j = upChoices.length - 1; j > 0; j--) {
      const r = Math.floor(Math.random() * (j + 1));
      [upChoices[j], upChoices[r]] = [upChoices[r], upChoices[j]];
    }
    // up itself first (bias upward), then shuffled diagonals
    for (const t of [above, ...upChoices.filter((c) => c !== above)]) {
      if (this.kind[t] === ElementKind.Empty) {
        this.swap(i, t);
        return;
      }
    }
    // Fallback to lateral diffusion.
    const leftFirst = Math.random() < 0.5;
    const lat = leftFirst ? [left, right] : [right, left];
    for (const t of lat) {
      if (this.kind[t] === ElementKind.Empty) {
        this.swap(i, t);
        return;
      }
    }
  }

  private stepBalloon(x: number, y: number, i: number) {
    void x; void y;
    const above = i - this.cols;
    const ul = above - 1;
    const ur = above + 1;

    const targets = [above, ul, ur];
    for (let j = targets.length - 1; j > 0; j--) {
      const r = Math.floor(Math.random() * (j + 1));
      [targets[j], targets[r]] = [targets[r], targets[j]];
    }
    const pick = targets[0];
    if (this.kind[pick] === ElementKind.Empty) {
      this.swap(i, pick);
      return;
    }
    // Any obstacle → pop.
    this.setEmpty(i);
    this.moved[i] = 1;
  }

  private stepWater(x: number, y: number, i: number) {
    void x;
    const { cols } = this;
    let amount = this.water[i];
    if (amount <= 0) {
      this.setEmpty(i);
      this.moved[i] = 1;
      return;
    }

    // 1) Flow straight down.
    amount = this.flowTo(i, i + cols, amount);
    if (amount <= 0) { this.finaliseWater(i, amount); return; }

    // 2) Flow down-left and down-right (split).
    if (this.isWaterReceiver(i + cols - 1) && this.isWaterReceiver(i + cols + 1)) {
      const half = amount / 2;
      amount -= this.transfer(i + cols - 1, half) + this.transfer(i + cols + 1, half);
    } else {
      const dl = this.flowTo(i, i + cols - 1, amount);
      const dr = this.flowTo(i, i + cols + 1, dl);
      amount = dr;
    }
    if (amount <= 0) { this.finaliseWater(i, amount); return; }

    // 3) Level with horizontal neighbours toward equal amount (limited flow per step).
    amount = this.levelHorizontal(i, amount);
    if (amount <= 0) { this.finaliseWater(i, amount); return; }

    // 4) Overflow: if we hold more than WATER_FULL and the cell above is water/empty with room,
    //    push the excess upward (this is what makes water "rise" when over-pressured and
    //    is also what lets wood float — water pressure climbs around the wood).
    if (amount > WATER_FULL) {
      const above = i - cols;
      const ak = this.kind[above];
      if (ak === ElementKind.Empty) {
        const excess = amount - WATER_FULL;
        this.kind[above] = ElementKind.Water;
        this.water[above] += excess;
        this.moved[above] = 1;
        amount = WATER_FULL;
      } else if (ak === ElementKind.Water && this.water[above] < WATER_FULL) {
        const excess = amount - WATER_FULL;
        const space = WATER_FULL - this.water[above];
        const give = Math.min(excess, space);
        this.water[above] += give;
        amount -= give;
      }
    }

    this.finaliseWater(i, amount);
  }

  private finaliseWater(i: number, amount: number) {
    this.water[i] = amount;
    if (amount < WATER_MIN_DRAW) {
      this.setEmpty(i);
    } else {
      this.kind[i] = ElementKind.Water;
    }
    this.moved[i] = 1;
  }

  /** Move up to `amount` from cell `i` into `target` if it can receive water. Returns remaining amount in `i`. */
  private flowTo(i: number, target: number, amount: number): number {
    if (!this.isWaterReceiver(target)) return amount;
    const moved = this.transfer(target, amount);
    return amount - moved;
  }

  /** Try to transfer `amount` water into `target`. Returns how much was actually transferred. */
  private transfer(target: number, amount: number): number {
    const tk = this.kind[target];
    if (tk === ElementKind.Empty) {
      const give = Math.min(amount, WATER_FULL);
      this.kind[target] = ElementKind.Water;
      this.water[target] = give;
      this.moved[target] = 1;
      return give;
    }
    if (tk === ElementKind.Water) {
      const space = Math.max(0, WATER_FULL - this.water[target]);
      const give = Math.min(amount, space);
      this.water[target] += give;
      return give;
    }
    return 0;
  }

  private isWaterReceiver(i: number): boolean {
    const k = this.kind[i];
    return k === ElementKind.Empty || (k === ElementKind.Water && this.water[i] < WATER_FULL);
  }

  private levelHorizontal(i: number, amount: number): number {
    const left = i - 1;
    const right = i + 1;
    // Each side can take up to (amount - their_amount)/3 toward levelling, capped.
    const maxFlow = 4;
    const leftFlow = this.isWaterReceiver(left)
      ? Math.min(maxFlow, Math.max(0, (amount - (this.kind[left] === ElementKind.Water ? this.water[left] : 0)) / 3))
      : 0;
    const rightFlow = this.isWaterReceiver(right)
      ? Math.min(maxFlow, Math.max(0, (amount - (this.kind[right] === ElementKind.Water ? this.water[right] : 0)) / 3))
      : 0;
    const given = this.transfer(left, leftFlow) + this.transfer(right, rightFlow);
    return amount - given;
  }

  private hasFireNeighbour(x: number, y: number): boolean {
    const { cols, kind } = this;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const ni = (y + dy) * cols + (x + dx);
        if (kind[ni] === ElementKind.Fire) return true;
      }
    }
    return false;
  }

  private shuffledRow(): number[] {
    // Random horizontal order to avoid directional bias when multiple cells contend for the same target.
    const xs: number[] = [];
    for (let x = 1; x < this.cols - 1; x++) xs.push(x);
    for (let j = xs.length - 1; j > 0; j--) {
      const r = Math.floor(Math.random() * (j + 1));
      [xs[j], xs[r]] = [xs[r], xs[j]];
    }
    return xs;
  }

  /* ----------------------- rendering ----------------------- */

  paint(data: Uint8ClampedArray) {
    const { kind, water } = this;
    for (let i = 0; i < kind.length; i++) {
      const k = kind[i];
      let c;
      if (k === ElementKind.Water) {
        c = waterColor(water[i]);
      } else {
        c = ELEMENT_COLORS[k as ElementKindValue];
      }
      const o = i * 4;
      data[o] = c[0];
      data[o + 1] = c[1];
      data[o + 2] = c[2];
      data[o + 3] = 255;
    }
  }
}
