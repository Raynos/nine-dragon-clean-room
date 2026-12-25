// Leaves (row L12). All that grows in a place is drawn into one mesh with one material (leaf-material.ts), so a plant more is no
// draw more. A leaf is a solid piece of its own outline, folded along its middle and bent, never a see-through card: nothing is
// drawn twice behind it. Its picture is one of twelve painted leaves (leaves.webp), its outline is measured from it (leaves.json).
//
//   28 bytes a corner: place 12, normal 4, picture 4, tint and openness 4, wind, roundness and gloss 4. 
//   Triangles a leaf: 30 close to the lens, 10 across a street, 2 from about 15 m on.
import * as THREE from 'three/webgpu';
import { bounded } from '../../draw/bounds';
import type { V3 } from '../parts/shape';
import sheet from './leaves.json';

export type RGB = readonly [number, number, number];
/** 0 from 15 m on, 1 across the street, 2 within 4 m of the lens */
export type Near = 0 | 1 | 2;
export type Kind = 'pothos' | 'young' | 'old' | 'rubber' | 'small' | 'long' | 'heart' | 'ivy' | 'bract' | 'pale' | 'dry' | 'yellow';
interface Cut { /** its cell in the sheet: left, bottom, width, height in 0 to 1 */ cell: number[]; /** from stem to tip: how high, and where its left edge, middle and right edge are, all in heights of the leaf */ rows: number[][]; /** the lowest point left and right of the stem */ lobes: number[] }
const CUTS = sheet.leaves as unknown as Record<Kind, Cut>, PLAIN = sheet.plain as unknown as readonly [number, number];
/** how much each kind shines: petals and dead leaves are paper */
const GLOSS: Partial<Record<Kind, number>> = { bract: .12, pale: .1, dry: .1, yellow: .4, small: .5, heart: .45, ivy: .6 };
/** which of its rows each fineness keeps */
const ROWS: Record<1 | 2, readonly number[]> = { 1: [0, 2, 5, 8], 2: [0, 1, 2, 3, 4, 5, 6, 7, 8] };

export interface Leaf {
  /** where its stem ends */ at: V3; /** its length in metres */ long: number; kind: Kind; near: Near;
  /** the way it points, in radians about the upright; and how steeply it starts, up is more than 0 */ yaw: number; rise: number;
  /** how far it bends down to its tip (radians), how it is rolled about its own length, how sharply it is folded (0 flat) */ droop: number; roll: number; fold: number;
  tint: RGB; /** broader (above 1) or narrower than its picture */ wide?: number;
  /** how much of the light of the open air reaches it, 0 deep in the bush to 1 on top */ open: number;
  /** how far the wind takes it, 0 to 1 */ sway: number; /** 0 to 1: leaves of one twig move together */ beat: number;
  /** which way the bush faces here. The leaf is lit partly as the bush is, so that a bush has one light and one dark side */ out?: V3; /** how much so, 0 to 1 */ round?: number;
}

interface Done { p: Float32Array; n: Int8Array; t: Uint16Array; c: Uint8Array; w: Uint8Array; index: Uint16Array | Uint32Array }
/** the corners of a thing that is copied whole (catalogue.ts): where, which way, on its page, and what its paint needs */
export interface Corners { readonly place: Float32Array; readonly normal: Float32Array; readonly at: Float32Array; readonly mat: Uint8Array; readonly rough: Uint8Array; readonly open: Uint8Array; readonly metal: Uint8Array; readonly edge: Uint8Array; readonly own: Float32Array }

export class Green {
  /** The finished mesh instead of the lists, as with Shape: a district keeps what it has drawn for as long as it stands, and the lists take six times as much. Whoever draws on after `build()` gets them back */
  private done: Done | null = null;
  private p: number[] = []; private n: number[] = []; private t: number[] = []; private c: number[] = []; private w: number[] = []; private index: number[] = [];
  private m = new THREE.Matrix4(); private readonly stack: THREE.Matrix4[] = []; private readonly v = new THREE.Vector3();
  leaves = 0;
  get triangles(): number { return (this.done ? this.done.index : this.index).length / 3; }
  get points(): number { return (this.done ? this.done.p : this.p).length / 3; }
  /** as Shape.each */
  each(f: (a: V3, b: V3, c: V3) => void): void { const p: ArrayLike<number> = this.done ? this.done.p : this.p, index: ArrayLike<number> = this.done ? this.done.index : this.index, at = (i: number): V3 => [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!]; for (let i = 0; i < index.length; i += 3) f(at(index[i]!), at(index[i + 1]!), at(index[i + 2]!)); }

  /** as Shape.at: `turn` in degrees about the upright, then `lean` */
  at(where: V3, turn: number, draw: () => void, lean?: THREE.Quaternion): void {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn * Math.PI / 180); if (lean) q.multiply(lean); this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...where), q, new THREE.Vector3(1, 1, 1)));
    try { draw(); } finally { this.m = this.stack.pop()!; }
  }
  /** one corner, for what is cut to its own outline too, such as washing (washing.ts) */
  point(at: V3, n: V3, u: number, v: number, tint: RGB, open: number, sway: number, beat: number, round = 0, gloss = 0): number {
    if (this.done) this.opens();
    this.v.set(...at).applyMatrix4(this.m); this.p.push(this.v.x, this.v.y, this.v.z); this.v.set(...n).transformDirection(this.m); this.n.push(this.v.x, this.v.y, this.v.z);
    this.t.push(u, v); this.c.push(tint[0] / 2, tint[1] / 2, tint[2] / 2, open); this.w.push(sway, beat - Math.floor(beat), round, gloss); return this.p.length / 3 - 1;
  }

  /** A finished thing's corners, copied to where it stands, and its triangles: the same numbers as from `point` and `tri` one by one, without a list for each corner. Returns its first corner */
  copies(q: Corners, dirt: number, shift: (mat: number) => number): number {
    if (this.done) this.opens(); const { p, n, t, c, w } = this, e = this.m.elements, first = p.length / 3, { place, normal, at, own, mat } = q, count = mat.length;
    const [a0, a1, a2, , b0, b1, b2, , c0, c1, c2, , d0, d1, d2] = e as unknown as number[] as [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number];
    for (let i = 0, k = 0, u = 0; i < count; i++, k += 3, u += 2) {
      const x = place[k]!, y = place[k + 1]!, z = place[k + 2]!, nx = normal[k]!, ny = normal[k + 1]!, nz = normal[k + 2]!; p.push(a0 * x + b0 * y + c0 * z + d0, a1 * x + b1 * y + c1 * z + d1, a2 * x + b2 * y + c2 * z + d2);
      const X = a0 * nx + b0 * ny + c0 * nz, Y = a1 * nx + b1 * ny + c1 * nz, Z = a2 * nx + b2 * ny + c2 * nz, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); n.push(X * l, Y * l, Z * l);
      const beat = q.metal[i]! / 256; t.push(at[u]! + shift(mat[i]!), at[u + 1]!); c.push(dirt, q.edge[i]! / 127.5 / 2, own[k]!, q.open[i]! / 255); w.push(q.rough[i]! / 255, beat - Math.floor(beat), own[k + 1]!, own[k + 2]!);
    }
    return first;
  }
  tri(a: number, b: number, c: number): void { if (this.done) this.opens(); this.index.push(a, b, c); }
  /** all of it in a darker or another colour: old cloth in a dim street */
  dyed(by: RGB): void { if (this.done) this.opens(); const { c } = this; for (let i = 0; i < c.length; i += 4) for (let k = 0; k < 3; k++) c[i + k]! *= by[k]!; }

  leaf(o: Leaf): void {
    const { cell, rows, lobes } = CUTS[o.kind], keep = o.near ? ROWS[o.near] : null, cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), L = o.long, cr = Math.cos(o.roll), sr = Math.sin(o.roll), k = o.out ? o.round ?? .5 : 0, out = o.out ?? [0, 1, 0]; this.leaves++;
    const foot = rows[0]![0]!, span = 1 - foot, gloss = GLOSS[o.kind] ?? .85;
    // the line of its middle rib: it starts at `rise` and bends down evenly
    const rib = (v: number): { at: V3; along: V3; up: V3; side: V3 } => { const a = o.rise - o.droop * v, mid = o.rise - o.droop * v * .5, h = Math.cos(mid) * v * span * L, y = Math.sin(mid) * v * span * L, up: V3 = [-Math.sin(a) * cy, Math.cos(a), -Math.sin(a) * sy], side: V3 = [-sy, 0, cy];
      return { at: [o.at[0] + h * cy, o.at[1] + y, o.at[2] + h * sy], along: [Math.cos(a) * cy, Math.sin(a), Math.cos(a) * sy], up: [up[0] * cr - side[0] * sr, up[1] * cr - side[1] * sr, up[2] * cr - side[2] * sr], side: [side[0] * cr + up[0] * sr, side[1] * cr + up[1] * sr, side[2] * cr + up[2] * sr] }; };
    /** a corner: `x` across in heights of the leaf (0 the rib), `v` along, `s` the side it is on */
    const put = (x: number, h: number, s: -1 | 0 | 1, mx: number): number => { const v = (h - foot) / span, f = rib(Math.max(0, v)), back = Math.min(0, v) * span * L, d = (x - mx) * L * (o.wide ?? 1), lift = Math.abs(d) * o.fold, at = [0, 1, 2].map((i) => f.at[i]! + f.along[i]! * back + f.side[i]! * d + f.up[i]! * lift) as unknown as V3;
      const n = [0, 1, 2].map((i) => (f.up[i]! - f.side[i]! * s * o.fold) * (1 - k) + out[i]! * k) as unknown as V3; return this.point(at, n, cell[0]! + x * cell[3]! * sheet.shape, cell[1]! + h * cell[3]!, o.tint, o.open, o.sway * (.35 + .65 * Math.max(0, v)), o.beat, k, gloss); };
    if (!keep) { // far: two triangles, folded along the rib, as wide as the leaf is
      const w = rows.reduce((a, b) => b[3]! - b[1]! > a[3]! - a[1]! ? b : a), a = put(rows[0]![2]!, foot, 0, rows[0]![2]!), b = put(rows[8]![2]!, 1, 0, rows[8]![2]!), l = put(w[1]!, w[0]!, -1, w[2]!), r = put(w[3]!, w[0]!, 1, w[2]!); this.index.push(a, b, l, a, r, b); return;
    }
    let was: [number, number, number] | null = null; const last = keep[keep.length - 1]!;
    for (const j of keep) { const [h, l, mid, r] = rows[j]! as [number, number, number, number], end = j === last;
      const now: [number, number, number] = end ? (() => { const i = put(mid, 1, 0, mid); return [i, i, i]; })() : j ? [put(l, h, -1, mid), put(mid, h, 0, mid), put(r, h, 1, mid)] : [put(lobes[0]!, lobes[1]!, -1, mid), put(mid, h, 0, mid), put(lobes[2]!, lobes[3]!, 1, mid)];
      if (was) { const [a, b, c] = was, [d, e, f] = now; if (end) this.index.push(a, b, d, b, c, d); else this.index.push(a, b, d, b, e, d, b, c, e, c, f, e); } was = now; }
  }

  /** A stem: a thin tube that moves as its leaves do, from still at its foot to `sway` at its end */
  stem(line: readonly V3[], thick: number, tint: RGB, o: { sides?: number; sway?: number; beat?: number; open?: number } = {}): void {
    const sides = o.sides ?? 4, n = line.length; let was: number[] | null = null, across: THREE.Vector3 | null = null;
    for (let i = 0; i < n; i++) { const a = line[Math.max(0, i - 1)]!, b = line[Math.min(n - 1, i + 1)]!, d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), x = Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), /* (each ring goes on from the last one, or the stem would twist where it bends over) */ s: THREE.Vector3 = (across ? across.clone().addScaledVector(d, -across.dot(d)) : d.clone().cross(x)).normalize(), u = s.clone().cross(d), q = thick * (1 - .45 * i / (n - 1)), c = line[i]!, t = i / (n - 1); across = s;
      const now = Array.from({ length: sides }, (_, j) => { const g = j / sides * 6.2832, e = s.clone().multiplyScalar(Math.cos(g)).addScaledVector(u, Math.sin(g)); return this.point([c[0] + e.x * q, c[1] + e.y * q, c[2] + e.z * q], [e.x, e.y, e.z], PLAIN[0], PLAIN[1], tint, o.open ?? .7, (o.sway ?? 0) * t * t * .35, o.beat ?? 0); });
      if (was) for (let j = 0; j < sides; j++) { const k = (j + 1) % sides; this.index.push(was[j]!, now[k]!, was[k]!, was[j]!, now[j]!, now[k]!); } was = now; }
  }

  /** Each geometry has arrays of its own: a stall that comes down is folded away in them (market/states.ts) */
  build(): THREE.BufferGeometry {
    const d = (this.done ??= this.closes()), of = <T extends Done[keyof Done]>(a: T): T => a.slice() as T, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(of(d.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(of(d.n), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(of(d.t), 2, true)); g.setAttribute('aTint', new THREE.BufferAttribute(of(d.c), 4, true));
    g.setAttribute('aWind', new THREE.BufferAttribute(of(d.w), 4, true));
    g.setIndex(new THREE.BufferAttribute(of(d.index), 1)); return bounded(g);
  }
  private closes(): Done {
    const count = this.points, /* (a loop: `from` with a function takes many times as long, and a market has 600,000 of these) */ whole = <T extends Uint8Array | Uint16Array>(out: T, a: readonly number[], most: number): T => { for (let i = 0; i < a.length; i++) out[i] = Math.min(most, Math.max(0, Math.round(a[i]! * most))); return out; }, bytes = (a: readonly number[]): Uint8Array => whole(new Uint8Array(a.length), a, 255);
    const n = new Int8Array(count * 4); for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) n[i * 4 + k] = Math.round(this.n[i * 3 + k]! * 127);
    const d: Done = { p: new Float32Array(this.p), n, t: whole(new Uint16Array(this.t.length), this.t, 65535), c: bytes(this.c), w: bytes(this.w), index: count > 65535 ? new Uint32Array(this.index) : new Uint16Array(this.index) };
    this.p = []; this.n = []; this.t = []; this.c = []; this.w = []; this.index = []; return d;
  }
  private opens(): void {
    const d = this.done!, list = (a: ArrayLike<number>, by: number): number[] => { const out: number[] = new Array(a.length); for (let i = 0; i < a.length; i++) out[i] = a[i]! / by; return out; }; this.done = null;
    this.p = list(d.p, 1); this.t = list(d.t, 65535); this.c = list(d.c, 255); this.w = list(d.w, 255); this.index = list(d.index, 1); for (let i = 0; i < d.n.length; i += 4) this.n.push(d.n[i]! / 127, d.n[i + 1]! / 127, d.n[i + 2]! / 127);
  }
}
