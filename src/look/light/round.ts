// How far each lamp's light gets in every direction: a small square picture of distances, folded so that it covers the whole
// ball round the lamp (an octahedral map). It is worked out once a lamp, from the exact boxes, and then says for any point
// whether that lamp reaches it: for the cells of the light grids and, on the graphics chip, for the nearest 128.
import type { Boxes, Turned } from './boxes';

/** texels a side */
export const SIDE = 24;
export const TEXELS = SIDE * SIDE;

/** the direction of each texel's middle */
const WAYS = new Float32Array(TEXELS * 3);
for (let v = 0; v < SIDE; v++) for (let u = 0; u < SIDE; u++) {
  // (the outermost texels sit on the fold itself, so that a filtered read stays inside its own square)
  let x = (u / (SIDE - 1)) * 2 - 1, y = (v / (SIDE - 1)) * 2 - 1; const z = 1 - Math.abs(x) - Math.abs(y);
  if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), b = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = b; }
  const l = Math.hypot(x, y, z), o = (v * SIDE + u) * 3; WAYS[o] = x / l; WAYS[o + 1] = y / l; WAYS[o + 2] = z / l;
}

/** Numbers of an askew wall in a list of them: its middle, half its sides, and the cosine and sine of its turn in the plan */
export const ASKEW = 8;
/** m: nearer than this to a wall, a lamp is told of the wall itself. `ENDS`: so much longer it is taken at both ends, or light came through where two of them meet */
const CLOSE = 1.6, ENDS = 0.06, COLUMN = 16;
/** The exact face for a lamp nearby. A short block or a square turn
 * already casts its own accurate shadow through the upright boxes. */
export function writeAskew(b: Turned, out: Float32Array | number[], n: number): number {
  const { rot, yaw = 0 } = b; if (!yaw && !rot || Math.max(b.hx, b.hz) < 1 || rot && (Math.abs(rot.x) > 1e-4 || Math.abs(rot.z) > 1e-4)) return n;
  const c = rot ? 1 - 2 * rot.y * rot.y : Math.cos(yaw), s = rot ? 2 * rot.y * rot.w : Math.sin(yaw); if (Math.min(Math.abs(c), Math.abs(s)) < 0.005) return n;
  out[n] = b.x; out[n + 1] = b.y; out[n + 2] = b.z; out[n + 3] = b.hx + (b.hx >= b.hz ? ENDS : 0); out[n + 4] = b.hy; out[n + 5] = b.hz + (b.hz > b.hx ? ENDS : 0); out[n + 6] = c; out[n + 7] = s; return n + ASKEW;
}

/** The walls that stand askew in the plan and are long enough to be cut into pieces (boxes.ts), in steps for whoever draws meanwhile. To a lamp close before one the pieces are a flight of blocks, each up to
 *  a metre deep, and their shades lay on the wall itself like teeth and claws; of 9300 lamps 680 lost a quarter of their light on the wall beside them and more (26 December 2026) */
export function* askews(solids: readonly Turned[]): Generator<undefined, Float32Array> {
  let out = new Float32Array(4096 * ASKEW), n = 0;
  for (let i = 0; i < solids.length; i++) {
    if (i % 16000 === 15999) yield;
    if (n === out.length) { const more = new Float32Array(n * 2); more.set(out); out = more; }
    n = writeAskew(solids[i]!, out, n);
  } return out.slice(0, n);
}
/** The askew walls by columns of 16 m in the plan, for whoever asks lamp by lamp: 57,000 walls looked through for each lamp cost a fifth of its map */
export class Askews {
  private readonly x0: number; private readonly z0: number; private readonly nx: number; private readonly nz: number; /** a column's walls are `items[from[c]]` up to `from[c + 1]` */ private readonly from: Uint32Array; private readonly items: Uint32Array;
  constructor(readonly walls: Float32Array) {
    let x0 = 0, z0 = 0, x1 = 0, z1 = 0; for (let o = 0; o < walls.length; o += ASKEW) { const [ex, ez] = this.wide(o), x = walls[o]!, z = walls[o + 2]!; x0 = Math.min(x0, x - ex); x1 = Math.max(x1, x + ex); z0 = Math.min(z0, z - ez); z1 = Math.max(z1, z + ez); }
    this.x0 = x0; this.z0 = z0; this.nx = Math.floor((x1 - x0) / COLUMN) + 1; this.nz = Math.floor((z1 - z0) / COLUMN) + 1; const from = this.from = new Uint32Array(this.nx * this.nz + 1);
    this.each((c) => { from[c + 1]!++; }); for (let c = 1; c < from.length; c++) from[c]! += from[c - 1]!; const items = this.items = new Uint32Array(from.at(-1)!), at = from.slice(); this.each((c, o) => { items[at[c]!++] = o; });
  }
  /** so far from its middle a wall can be close to a lamp, along x and z */
  private wide(o: number): [number, number] { const w = this.walls, c = Math.abs(w[o + 6]!), s = Math.abs(w[o + 7]!), hx = w[o + 3]!, hz = w[o + 5]!; return [c * hx + s * hz + CLOSE, s * hx + c * hz + CLOSE]; }
  private each(f: (column: number, o: number) => void): void {
    const q = (v: number): number => Math.floor(v / COLUMN); for (let o = 0; o < this.walls.length; o += ASKEW) { const [ex, ez] = this.wide(o), x = this.walls[o]! - this.x0, z = this.walls[o + 2]! - this.z0; for (let i = q(x - ex); i <= q(x + ex); i++) for (let k = q(z - ez); k <= q(z + ez); k++) f(i * this.nz + k, o); }
  }
  /** those that may be close to this place */
  at(x: number, z: number): Uint32Array { const i = Math.floor((x - this.x0) / COLUMN), k = Math.floor((z - this.z0) / COLUMN), c = i * this.nz + k; return i < 0 || k < 0 || i >= this.nx || k >= this.nz ? this.items.subarray(0, 0) : this.items.subarray(this.from[c], this.from[c + 1]); }
}
/** the distances round a lamp, m; about 0.3 ms with a hundred boxes near it. `askew`: the walls that stand askew. One that the lamp hangs close to counts as it is, and not its pieces */
export function lookRound(boxes: Boxes, x: number, y: number, z: number, reach: number, askew?: Askews): Float32Array {
  let near = boxes.near(x - reach, y - reach, z - reach, x + reach, y + reach, z + reach); const out = new Float32Array(TEXELS), by: number[][] = [];
  if (askew) for (const o of askew.at(x, z)) {
    const { walls } = askew, dx = x - walls[o]!, hx = walls[o + 3]!, hz = walls[o + 5]!; if (dx > hx + hz + CLOSE || -dx > hx + hz + CLOSE) continue; const dz = z - walls[o + 2]!, dy = y - walls[o + 1]!, hy = walls[o + 4]!; if (Math.abs(dz) > hx + hz + CLOSE || Math.abs(dy) > hy + CLOSE) continue;
    const c = walls[o + 6]!, s = walls[o + 7]!, u = dx * c - dz * s, w = dx * s + dz * c; if (Math.hypot(Math.max(0, Math.abs(u) - hx), Math.max(0, Math.abs(w) - hz)) < CLOSE) by.push([walls[o]!, walls[o + 1]!, walls[o + 2]!, hx, hy, hz, c, s, u, dy, w]);
  }
  // (a piece is known by its middle, which lies in the wall it was cut from)
  if (by.length) near = near.filter((n) => { const b = boxes.at, q = n * 6, px = (b[q]! + b[q + 3]!) / 2, py = (b[q + 1]! + b[q + 4]!) / 2, pz = (b[q + 2]! + b[q + 5]!) / 2; for (const w of by) { const dx = px - w[0]!, dz = pz - w[2]!; if (Math.abs(py - w[1]!) <= w[4]! + .01 && Math.abs(dx * w[6]! - dz * w[7]!) <= w[3]! + .01 && Math.abs(dx * w[7]! + dz * w[6]!) <= w[5]! + .01) return false; } return true; });
  for (let i = 0; i < TEXELS; i++) {
    const dx = WAYS[i * 3]!, dy = WAYS[i * 3 + 1]!, dz = WAYS[i * 3 + 2]!; let far = boxes.ray(x, y, z, dx, dy, dz, reach, near);
    for (const w of by) {
      const ix = 1 / (dx * w[6]! - dz * w[7]! || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dx * w[7]! + dz * w[6]! || 1e-9), ax = -w[8]! * ix, bx = Math.abs(w[3]! * ix), ay = -w[9]! * iy, by1 = Math.abs(w[4]! * iy), az = -w[10]! * iz, bz = Math.abs(w[5]! * iz), t0 = Math.max(ax - bx, ay - by1, az - bz);
      if (t0 > 0 && t0 < far && t0 <= Math.min(ax + bx, ay + by1, az + bz)) far = t0;
    } out[i] = far;
  }
  return out;
}

/** the same picture, but of whatever says how far one gets that way: a room in a house is no box of the city's (src/zone/city/indoors.ts) */
export function roundOf(far: (dx: number, dy: number, dz: number) => number): Float32Array { const out = new Float32Array(TEXELS); for (let i = 0; i < TEXELS; i++) out[i] = far(WAYS[i * 3]!, WAYS[i * 3 + 1]!, WAYS[i * 3 + 2]!); return out; }

/** how much of a lamp reaches a point `dx, dy, dz` from it, 0 to 1. The shader does the same sum (near.ts). */
export function reaches(map: Float32Array, dx: number, dy: number, dz: number): number {
  const s = Math.abs(dx) + Math.abs(dy) + Math.abs(dz) || 1e-6; let x = dx / s, y = dy / s;
  if (dz < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), b = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = b; }
  const u = (x * 0.5 + 0.5) * (SIDE - 1), v = (y * 0.5 + 0.5) * (SIDE - 1), i = Math.min(SIDE - 2, Math.floor(u)), j = Math.min(SIDE - 2, Math.floor(v)), f = u - i, g = v - j, o = j * SIDE + i;
  const far = (map[o] * (1 - f) + map[o + 1] * f) * (1 - g) + (map[o + SIDE] * (1 - f) + map[o + SIDE + 1] * f) * g, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return Math.min(1, Math.max(0, 1 - (d - far - slack(d)) / (slack(d) + 0.1)));
}
/** m: how far behind the first hit a point still counts as lit. A texel is about 8 degrees wide. */
export const slack = (d: number): number => 0.12 + d * 0.07;
