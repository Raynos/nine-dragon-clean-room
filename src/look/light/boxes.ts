// What stands in the way of light and rain: plain upright boxes in one flat array, and a coarse index to find those near a
// place. A turned box is cut into short upright ones, so that everything after this may forget about turning.
import { atOnce } from '../../core/breath';
import { writeAskew } from './round';

export interface Turned { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { x: number; y: number; z: number; w: number }; /** or only turned in the plan, as three.js turns about y; `rot` goes before it */ yaw?: number }

/** m: the side of one square of the index */
const STEP = 8;
/** no cell: a key has 30 bits */
const NONE = 0xffffffff;
/** m: a turned box is cut this short */
const CUT = 1;

export class Boxes {
  /** six numbers a box: low x, y, z and high x, y, z */
  readonly at: Float32Array;
  readonly count: number;
  /** Which boxes touch a cell, without a list for each: a city has some hundred thousand cells, and their lists left 67 MB of garbage in each of the light's two threads.
   *  `keys` is a table of cells (its slot is looked for from `Boxes.slot` on), a slot's boxes are `items[from[slot]]` up to `from[slot] + many[slot]`, the first ones first */
  private keys = new Uint32Array(1 << 12).fill(NONE); private many = new Uint32Array(1 << 12); private readonly from: Uint32Array; private readonly items: Uint32Array; private cells = 0;
  private readonly seen: Uint32Array;
  private turn = 0;

  constructor(at: Float32Array | readonly number[]) {
    this.at = at instanceof Float32Array ? at : Float32Array.from(at); this.count = this.at.length / 6; this.seen = new Uint32Array(this.count);
    let all = 0; this.each((key) => { const k = this.slot(key, true); /* (only now: the table may have grown) */ this.many[k]!++; all++; });
    this.from = new Uint32Array(this.keys.length); this.items = new Uint32Array(all); let to = 0; for (let k = 0; k < this.keys.length; k++) { this.from[k] = to; to += this.many[k]!; }
    this.many.fill(0); this.each((key, n) => { const k = this.slot(key, false); this.items[this.from[k]! + this.many[k]!++] = n; });
  }
  /** every cell of every box, the first box first */
  private each(f: (key: number, n: number) => void): void {
    const a = this.at, q = (v: number): number => Math.floor(v / STEP);
    for (let n = 0, o = 0; n < this.count; n++, o += 6) { const i1 = q(a[o + 3]!), j0 = q(a[o + 1]!), j1 = q(a[o + 4]!), k0 = q(a[o + 2]!), k1 = q(a[o + 5]!); for (let i = q(a[o]!); i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) f(Boxes.key(i, j, k), n); }
  }
  /** where this cell lies in the table; -1 if it has no box, unless `makes` */
  private slot(key: number, makes: boolean): number {
    const { keys } = this, most = keys.length - 1; let k = Math.imul(key, 0x9e3779b1) >>> 7 & most; while (keys[k] !== key && keys[k] !== NONE) k = (k + 1) & most;
    if (keys[k] === key) return k; if (!makes) return -1; if ((this.cells + 1) * 2 > keys.length) { this.grows(); return this.slot(key, true); }
    keys[k] = key; this.cells++; return k;
  }
  private grows(): void {
    const { keys, many } = this; this.keys = new Uint32Array(keys.length * 2).fill(NONE); this.many = new Uint32Array(keys.length * 2); this.cells = 0;
    for (let k = 0; k < keys.length; k++) if (keys[k] !== NONE) this.many[this.slot(keys[k]!, true)] = many[k]!;
  }
  /** (what lies more than 4 km out shares a cell with something else: `near` looks at every box itself anyway) */
  private static key(i: number, j: number, k: number): number { return (((i + 512) * 1024 + j + 512) * 1024 + k + 512) & 0x3fffffff; }

  /** every box that touches this space, once each */
  near(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
    const out: number[] = [], a = this.at, turn = ++this.turn, f = (v: number): number => Math.floor(v / STEP);
    for (let i = f(x0); i <= f(x1); i++) for (let j = f(y0); j <= f(y1); j++) for (let k = f(z0); k <= f(z1); k++) { const s = this.slot(Boxes.key(i, j, k), false); if (s >= 0) for (let q = this.from[s]!, end = q + this.many[s]!; q < end; q++) {
      const n = this.items[q]!; if (this.seen[n] === turn) continue; this.seen[n] = turn;
      const o = n * 6; if (a[o] <= x1 && a[o + 3] >= x0 && a[o + 1] <= y1 && a[o + 4] >= y0 && a[o + 2] <= z1 && a[o + 5] >= z0) out.push(n);
    } }
    return out;
  }

  /** how far a ray gets, at most `far`. A box it starts in does not count: a lamp may be sunk in its wall. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, among?: readonly number[]): number {
    const a = this.at, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    const list = among ?? this.near(Math.min(x, x + dx * far), Math.min(y, y + dy * far), Math.min(z, z + dz * far), Math.max(x, x + dx * far), Math.max(y, y + dy * far), Math.max(z, z + dz * far));
    let best = far;
    for (let q = 0; q < list.length; q++) {
      const o = list[q] * 6;
      let t0 = (a[o] - x) * ix, t1 = (a[o + 3] - x) * ix; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; }
      let u0 = (a[o + 1] - y) * iy, u1 = (a[o + 4] - y) * iy; if (u0 > u1) { const t = u0; u0 = u1; u1 = t; }
      if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) continue;
      u0 = (a[o + 2] - z) * iz; u1 = (a[o + 5] - z) * iz; if (u0 > u1) { const t = u0; u0 = u1; u1 = t; }
      if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1;
      if (t0 <= t1 && t0 > 0 && t0 < best) best = t0;
    }
    return best;
  }
}

/** what became of some solids that came together: their boxes one after the other, and where each solid's begin */
interface Kept { at: Float32Array; from: Uint32Array; turns?: { at: Float32Array; from: Uint16Array } }
/** so many solids share one of them: a list for each would be mostly the lists themselves */
const TOGETHER = 512;
/** What became of a solid: whose list, and which in it. A city has 95,000, and when a part of it comes in all of them are asked for again. It goes when the solids go */
interface Known { of: Kept; no: number }
const known = new WeakMap<Turned, Known>();
/** The list before this one: nearly all of it stands in the next one too, in the same order, and to look up each of 95,000 took a picture 14 ms */
let before: { solids: readonly Turned[]; where: readonly Known[] } = { solids: [], where: [] };
/** so often a call looks through all of the last list for where it goes on */
const LOOKS = 40;
/** Solids of any turn as upright boxes, six numbers each. A solid that has been here must not be changed afterwards: make another */
export const upright = (solids: readonly Turned[]): Float32Array => atOnce(uprights(solids));
/** so many solids are looked up in one step */ const LOOKED = 8000;
/** the same in steps, while he plays (core/breath.ts) */
export function* uprights(solids: readonly Turned[]): Generator<undefined, Float32Array> {
  return joined(yield* wallRows(solids));
}
/** A fresh buffer, safe to hand over to a worker. */
export function joined(rows: readonly Float32Array[]): Float32Array {
  const out = new Float32Array(rows.reduce((n, a) => n + a.length, 0));
  let at = 0;
  for (const row of rows) { out.set(row, at); at += row.length; }
  return out;
}
/** Keep the block identities so a worker can reuse the walls that stayed. */
export function* wallRows(solids: readonly Turned[], turns?: Float32Array[]): Generator<undefined, Float32Array[]> {
  const where: Known[] = new Array<Known>(solids.length), fresh: number[] = [], { solids: was, where: had } = before; let looks = LOOKS;
  for (let i = 0, j = 0; i < solids.length; i++) {
    if (i % LOOKED === LOOKED - 1) yield;
    const s = solids[i]!; let is: Known | undefined;
    if (s === was[j]) is = had[j++];
    else if ((is = known.get(s)) && looks > 0) { looks--; const k = was.indexOf(s, j); if (k >= 0) j = k + 1; }
    if (is) where[i] = is; else fresh.push(i);
  }
  for (let i = 0; i < fresh.length; i += TOGETHER) {
    const some = fresh.slice(i, i + TOGETHER), from = new Uint32Array(some.length + 1), all: number[] = [], of: Kept = { at: new Float32Array(0), from };
    // Store each long wall's true angle beside the blocks it was cut
    // into. A district arriving used to turn 110,000 walls all over again.
    // Each block of 512 solids uses at most 4,096 numbers here.
    const angles: number[] = [], offsets = new Uint16Array(some.length + 1);
    some.forEach((at, no) => {
      const s = solids[at]!, is = { of, no };
      cut(s, all); from[no + 1] = all.length;
      offsets[no + 1] = writeAskew(s, angles, angles.length);
      known.set(s, is); where[at] = is;
    });
    if (angles.length) of.turns = { at: new Float32Array(angles), from: offsets };
    of.at = new Float32Array(all); yield;
  }
  yield; const out: Float32Array[] = [];
  // (those that came together lie together: copied in one go as far as they follow each other)
  for (let i = 0; i < where.length;) {
    const { of, no } = where[i]!; let last = no; while (++i < where.length && where[i]!.of === of && where[i]!.no === last + 1) last++;
    out.push(of.at.subarray(of.from[no], of.from[last + 1]));
    if (turns && of.turns) {
      const { at, from } = of.turns;
      if (from[no] !== from[last + 1]) turns.push(at.subarray(from[no], from[last + 1]));
    }
    if (out.length % 2000 === 0) yield;
  }
  before = { solids, where }; return out;
}
/** A house or a floor that is turned in the plan only: strips of `CUT` across it, each as long as it is there on average. In squares it was some hundred boxes, half of all the city's. False: squares are fewer */
function strips(at: readonly number[], half: readonly number[], m: readonly number[], squares: number, out: number[]): boolean {
  const wide = (k: number): number => half[0]! * Math.abs(m[k]!) + half[2]! * Math.abs(m[6 + k]!), over = wide(0) <= wide(2) ? 0 : 2, along = 2 - over, n = Math.ceil((wide(over) * 2) / CUT); if (n >= squares) return false;
  /** from where to where it goes at `s`, one end or the other */
  const end = (s: number, high: boolean): number => { let e = high ? Infinity : -Infinity; for (const k of [0, 2]) { const u = (-s * m[k * 3 + over]!) / m[k * 3 + along]!, w = half[k]! / Math.abs(m[k * 3 + along]!); e = high ? Math.min(e, u + w) : Math.max(e, u - w); } return e; };
  for (let i = 0, step = (wide(over) * 2) / n; i < n; i++) {
    const s = -wide(over) + i * step, mean = (high: boolean): number => (end(s + step * 0.1, high) + end(s + step / 2, high) + end(s + step * 0.9, high)) / 3, low = [0, at[1]! - half[1]!, 0], high = [0, at[1]! + half[1]!, 0];
    low[over] = at[over]! + s; high[over] = low[over]! + step; low[along] = at[along]! + mean(false); high[along] = at[along]! + mean(true); if (high[along]! > low[along]!) out.push(...low, ...high);
  }
  return true;
}
/** the upright boxes of one solid, put on the end of `out` */
function cut({ x, y, z, hx, hy, hz, yaw = 0, rot = yaw ? { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } : undefined }: Turned, out: number[]): void {
  if (!rot || (Math.abs(rot.x) < 1e-4 && Math.abs(rot.y) < 1e-4 && Math.abs(rot.z) < 1e-4)) { out.push(x - hx, y - hy, z - hz, x + hx, y + hy, z + hz); return; }
  const { x: a, y: b, z: c, w } = rot, m = [1 - 2 * (b * b + c * c), 2 * (a * b + w * c), 2 * (a * c - w * b), 2 * (a * b - w * c), 1 - 2 * (a * a + c * c), 2 * (b * c + w * a), 2 * (a * c + w * b), 2 * (b * c - w * a), 1 - 2 * (a * a + b * b)];
  // (a side that lies along an axis again needs no cutting: a house at a quarter turn stays one box, one turned in the plan is cut in the plan only)
  const cuts = [hx, hy, hz].map((h, t) => (Math.max(Math.abs(m[t * 3]), Math.abs(m[t * 3 + 1]), Math.abs(m[t * 3 + 2])) > 0.99999 ? 1 : Math.min(64, Math.max(1, Math.ceil((h * 2) / CUT))))), h = [hx / cuts[0], hy / cuts[1], hz / cuts[2]];
  if (cuts[1] === 1 && Math.abs(m[4]) > 0.99999 && cuts[0] > 1 && cuts[2] > 1 && strips([x, y, z], [hx, hy, hz], m, cuts[0] * cuts[2], out)) return;
  // (a piece is drawn in a little, so that a thin wall at 45 degrees does not grow fat; at a quarter turn not at all, or light came through between the pieces)
  const e = [0, 1, 2].map((k) => (Math.abs(m[k]) * h[0] + Math.abs(m[3 + k]) * h[1] + Math.abs(m[6 + k]) * h[2]) * (1 - 0.2 * Math.min(1, Math.max(0, Math.abs(m[k]) + Math.abs(m[3 + k]) + Math.abs(m[6 + k]) - 1) / 0.414)));
  for (let i = 0; i < cuts[0]; i++) for (let j = 0; j < cuts[1]; j++) for (let k = 0; k < cuts[2]; k++) {
    const p = [(2 * i + 1) * h[0] - hx, (2 * j + 1) * h[1] - hy, (2 * k + 1) * h[2] - hz], q = [0, 1, 2].map((t) => p[0] * m[t] + p[1] * m[3 + t] + p[2] * m[6 + t]);
    out.push(x + q[0] - e[0], y + q[1] - e[1], z + q[2] - e[2], x + q[0] + e[0], y + q[1] + e[1], z + q[2] + e[2]);
  }
}
