// Corners and triangles that become more and more, and nobody knows how many. Ordinary lists took 8 bytes for each number and, when one was full, a longer one beside the old: the Night
// Market drawn into such lists had some 600 MB of them for half a second, more than a phone has left (25 December 2026). Here they lie in blocks: a new one comes when the last is full,
// and none is ever copied. A corner has one place in all lists of its block, so that it is looked for once and not for each of its 26 numbers: with a class for one list, drawing took twice as long.
//
//   const all = new Corners(), b = all.room(), i = all.takes();  b.p[i * 3] = x; …      // one corner more, at place i of block b
//   const p = all.joins('p', new Float32Array(all.length * 3));                          // in one piece, and the blocks let go of theirs

/** corners in the first block, and at most in one: each is twice as long as the one before, for most shapes are small */ const FIRST = 32, MOST = 8192;
const none = { p: new Float64Array(0), n: new Int8Array(0), t: new Float64Array(0), c: new Uint8Array(0), tint: new Float32Array(0), s: new Uint8Array(0), r: new Float32Array(0) };

/** Several lists side by side, all with room for `size` corners */
export class Block {
  /** where it is, exact while it is drawn: `Shape.each` is asked where things stand (street/over-way.ts) */ p: Float64Array; n: Int8Array; t: Float64Array; c: Uint8Array; /** the tints as they were given, for `Shape.repaint` */ tint: Float32Array; s: Uint8Array; r: Float32Array;
  constructor(readonly size: number) { this.p = new Float64Array(size * 3); this.n = new Int8Array(size * 4); this.t = new Float64Array(size * 2); this.c = new Uint8Array(size * 4); this.tint = new Float32Array(size * 3); this.s = new Uint8Array(size * 4); this.r = new Float32Array(size * 2); }
}
const larger = (was: number): number => (was ? Math.min(MOST, was * 2) : FIRST);

export class Corners {
  length = 0; private blocks: Block[] = []; private last: Block | null = null; private used = 0;
  /** the block that was asked for last, and the number of its first corner: whoever reads goes from one to the next */ private near = 0; from = 0;
  /** the block the next corner goes into, and then `takes` says to which place in it */
  room(): Block { let b = this.last; if (!b || this.used === b.size) { b = this.last = new Block(larger(b?.size ?? 0)); this.blocks.push(b); this.used = 0; } return b; }
  takes(): number { this.length++; return this.used++; }
  /** the block of a corner that is there; in it the corner has the place `i - from` */
  of(i: number): Block { while (i < this.from) this.from -= this.blocks[--this.near]!.size; let b = this.blocks[this.near]!; while (i >= this.from + b.size) { this.from += b.size; b = this.blocks[++this.near]!; } return b; }
  /** one list of all of them into `to`, which is exactly as long. The blocks have it no longer */
  joins<T extends Float32Array | Int8Array | Uint8Array>(list: keyof typeof none, to: T): T { const wide = to.length / (this.length || 1); let at = 0; for (const b of this.blocks) { const n = Math.min(b.size * wide, to.length - at), from = b[list]; to.set(n === from.length ? from : from.subarray(0, n), at); at += n; (b as unknown as Record<string, unknown>)[list] = none[list]; } return to; }
  clears(): void { this.blocks = []; this.last = null; this.length = this.used = this.near = this.from = 0; }
}

/** The triangles, by the numbers of their corners */
export class Triangles {
  length = 0; private blocks: Uint32Array[] = []; private last: Uint32Array | null = null; private used = 0; private near = 0; private from = 0;
  add(a: number, b: number, c: number): void {
    let q = this.last; if (!q || this.used === q.length) { q = this.last = new Uint32Array(larger((q?.length ?? 0) / 3) * 3); this.blocks.push(q); this.used = 0; }
    const i = this.used; q[i] = a; q[i + 1] = b; q[i + 2] = c; this.used = i + 3; this.length += 3;
  }
  at(i: number): number { while (i < this.from) this.from -= this.blocks[--this.near]!.length; let b = this.blocks[this.near]!; while (i >= this.from + b.length) { this.from += b.length; b = this.blocks[++this.near]!; } return b[i - this.from]!; }
  joins<T extends Uint16Array | Uint32Array>(to: T): T { let at = 0; for (const b of this.blocks) { const n = Math.min(b.length, to.length - at); to.set(n === b.length ? b : b.subarray(0, n), at); at += n; } this.blocks = []; this.last = null; this.length = this.used = this.near = this.from = 0; return to; }
}
