// The leaf and catalogue pages keep their own array format. Fill it while
// laying out the points so that one large pot doesn't regrow five lists.
// Coordinates and colours stay exact for each() and dyed() until build().
import type { V3 } from '../parts/shape';
import type { RGB } from './green';

export const packed = (x: number, max = 255): number => Math.min(max, Math.max(0, Math.round(x * max)));

class Block {
  readonly p: Float64Array;
  readonly n: Int8Array;
  readonly t: Uint16Array;
  readonly c: Float64Array;
  readonly w: Uint8Array;
  used = 0;
  constructor(readonly start: number, readonly space: number) {
    this.p = new Float64Array(space * 3);
    this.n = new Int8Array(space * 4);
    this.t = new Uint16Array(space * 2);
    this.c = new Float64Array(space * 4);
    this.w = new Uint8Array(space * 4);
  }
}

interface Packed {
  p: Float32Array; n: Int8Array; t: Uint16Array; c: Uint8Array; w: Uint8Array;
}
export interface Done extends Packed { index: Uint16Array | Uint32Array }

export class Batch {
  length = 0;
  private readonly blocks: Block[] = [];
  private near = 0;

  room(count: number): Block {
    let b = this.blocks[this.blocks.length - 1];
    if (!b || b.used + count > b.space) {
      const next = b ? Math.min(8192, b.space * 2) : 32;
      b = new Block(this.length, Math.max(next,count));
      this.blocks.push(b);
    }
    this.length += count;
    b.used += count;
    return b;
  }

  at(i: number): V3 {
    let b = this.blocks[this.near]!;
    while (i < b.start) b = this.blocks[--this.near]!;
    while (i >= b.start + b.used) b = this.blocks[++this.near]!;
    const j = (i - b.start) * 3;
    return [b.p[j]!, b.p[j+1]!, b.p[j+2]!];
  }

  dye(by: RGB): void {
    for (const {c,used} of this.blocks)
      for (let i = 0; i < used * 4; i += 4)
        for (let k = 0; k < 3; k++) c[i + k]! *= by[k]!;
  }

  pack(index: Done['index']): Done {
    const p = new Float32Array(this.length * 3), t = new Uint16Array(this.length * 2);
    const n = new Int8Array(this.length * 4), c = new Uint8Array(n.length), w = new Uint8Array(n.length);
    for (const b of this.blocks) {
      p.set(b.p.subarray(0,b.used * 3), b.start * 3);
      t.set(b.t.subarray(0,b.used * 2), b.start * 2);
      n.set(b.n.subarray(0,b.used * 4), b.start * 4);
      w.set(b.w.subarray(0,b.used * 4), b.start * 4);
      for (let i = 0; i < b.used * 4; i++) c[b.start * 4 + i] = packed(b.c[i]!);
    }
    this.blocks.length = this.length = this.near = 0;
    return { p, n, t, c, w, index };
  }

  unpack(d: Done): void {
    const b = this.room(d.p.length / 3);
    b.p.set(d.p);
    b.n.set(d.n);
    b.t.set(d.t);
    b.w.set(d.w);
    for (let i = 0; i < d.c.length; i++) b.c[i] = d.c[i]! / 255;
  }
}
