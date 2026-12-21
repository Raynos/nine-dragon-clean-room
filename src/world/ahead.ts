// The floor map round the hero, worked out a little at a time before anybody asks. A column takes a fraction of a
// millisecond; a foe's first look round a new street asked for hundreds at once, which held the frame on a phone.
import { colOf, SIDE, type Columns } from './columns';

/** columns each way that are kept ready: 80 m */
const REACH = 40;
const RINGS: readonly (readonly [number, number])[] = (() => {
  const out: [number, number][] = [];
  for (let i = -REACH; i <= REACH; i++) for (let j = -REACH; j <= REACH; j++) if (i * i + j * j <= REACH * REACH) out.push([i, j]);
  return out.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
})();

export class Ahead {
  private i = NaN;
  private j = NaN;
  private n = 0;
  constructor(private readonly cols: Columns) {}

  /** nearest first, for at most about `ms`; returns whether everything in reach is ready */
  run(x: number, z: number, ms: number): boolean {
    const i = colOf(x), j = colOf(z);
    // NaN: the first call; after that, from the middle again once they have walked 12 m
    if (!(Math.abs(i - this.i) <= 6 && Math.abs(j - this.j) <= 6)) { this.i = i; this.j = j; this.n = 0; }
    const end = performance.now() + ms;
    while (this.n < RINGS.length) {
      const [a, b] = RINGS[this.n++], c = this.i + a, d = this.j + b;
      if (c >= 0 && d >= 0 && c < SIDE && d < SIDE && !this.cols.has(c, d)) { this.cols.at(c, d); if (performance.now() >= end) break; }
    }
    return this.n >= RINGS.length;
  }
}
