// Small things that float, or should, and small things that honestly stand. Every one is drawn from plain shapes and checked at
// several places on the map and turned several ways, so that no answer hangs on where a cell happens to be cut.
import { Heap, type Turned } from '../../tools/air/shapes.ts';

/** a heap that is somewhere else and turned about the upright: every case is drawn round 0 */
export class Site {
  readonly heap = new Heap();
  readonly x: number; readonly z: number; readonly yaw: number; readonly y: number;
  constructor(x = 0, z = 0, yaw = 0, y = 0) { this.x = x; this.z = z; this.yaw = yaw; this.y = y; }
  /** where a point drawn round 0 comes to be */
  put(p: readonly number[]): number[] { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.x + p[0] * c + p[2] * s, this.y + p[1], this.z - p[0] * s + p[2] * c]; }
  /** flat land, `r` metres each way, at height 0 */
  land(r = 120, height: (x: number, z: number) => number = () => 0): this {
    const pos: number[] = [], idx: number[] = [], n = 24; for (let i = 0; i <= n; i++) for (let k = 0; k <= n; k++) { const x = (i / n - 0.5) * 2 * r, z = (k / n - 0.5) * 2 * r; pos.push(...this.put([x, height(x, z), z])); }
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k; idx.push(a, a + 1, a + n + 1, a + n + 1, a + 1, a + n + 2); }
    this.heap.land(pos, idx); return this;
  }
  /** from the least corner to the most */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, rot?: Turned): this {
    const h = this.yaw / 2, q = { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, r = rot ?? { x: 0, y: 0, z: 0, w: 1 }, [x, y, z] = this.put([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
    this.heap.box({ x, y, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: { w: q.w * r.w - q.y * r.y, x: q.w * r.x + q.y * r.z, y: q.w * r.y + q.y * r.w, z: q.w * r.z - q.y * r.x } }); return this;
  }
  bar(a: readonly number[], b: readonly number[], t: number, wide = t): this { this.heap.bar(this.put(a), this.put(b), t, wide); return this; }
  /** a sheet with no thickness */
  quad(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): this { const [p, q, r, t] = [a, b, c, d].map((v) => this.put(v)); this.heap.triangles([...p, ...q, ...r, ...p, ...r, ...t]); return this; }
  inside(from = 0): this { this.heap.inside(from); return this; }
}
export interface Case { name: string; draw(s: Site): void; /** a place in the open air */ open?: readonly number[]; /** of a broken one: the words its finding must use */ why?: RegExp }

const step = (n: number, f: (i: number) => void): void => { for (let i = 0; i < n; i++) f(i); };

/** land, and two walls `half` metres either side of the middle, `top` high */
const towers = (s: Site, half: number, top: number, deep = 5): void => { s.land().box(-half - 7, -half, -1, top, -deep, deep).box(half, half + 7, -1, top, -deep, deep); };

/** each must be refused */
/** so many storeys on a balcony that comes `out` metres from a high wall */
export const balcony = (s: Site, out: number, thick: number, storeys: number): Site => s.land().box(-12, 0, -1, 100, -10, 10).box(-1, out, 30, 30 + thick, -7, 7).box(0.1, out, 30 + thick, 30 + thick + storeys * 4, -6, 6);
export const BROKEN: Case[] = [
  { name: 'ten storeys on a balcony 30 cm thick, 4 m out', why: /support is too thin/, draw: (s) => balcony(s, 4, 0.3, 10) },
  { name: 'three storeys on a balcony 10 cm thick, 4 m out', why: /support is too thin/, draw: (s) => balcony(s, 4, 0.1, 3) },
  { name: 'a block in the air', why: /floats/, draw: (s) => s.land().box(-3, 3, 10, 16, -3, 3) },
  { name: 'a house a hair (1 cm) above the land', why: /floats/, draw: (s) => s.land().box(-5, 5, 0.04, 12, -5, 5) },
  { name: 'a storey 1 cm above the one below', why: /floats/, draw: (s) => s.land().box(-5, 5, -1, 12, -5, 5).box(-5, 5, 12.01, 16, -5, 5) },
  { name: 'a deck 2 cm short of both walls', why: /floats/, draw: (s) => s.land().box(-10, -5, -1, 12, -3, 3).box(5, 10, -1, 12, -3, 3).box(-4.98, 4.98, 8, 8.5, -2, 2) },
  { name: 'a deck that meets a wall along one edge only', why: /floats/, draw: (s) => s.land().box(-10, -5, -1, 12, -3, 3).box(-5, 0, 12, 12.5, -3, 3) },
  { name: 'a block that grazes a wall by 1 cm', why: /floats/, draw: (s) => s.land().box(-10, -5, -1, 12, -3, 3).box(-5.01, 4, 6, 12, -8.99, -2.99) },
  { name: 'corner to corner', why: /floats/, draw: (s) => s.land().box(-5, 0, -1, 5, -5, 0).box(0, 5, 5, 10, 0, 5) },
  { name: 'a house on a deck that floats itself', why: /floats/, draw: (s) => s.land().box(-8, 8, 20, 20.5, -8, 8).box(-4, 4, 20.5, 28, -4, 4) },
  { name: 'a ring of things that hold only each other', why: /floats/, draw: (s) => { s.land(); step(12, (i) => { const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2; s.bar([Math.cos(a) * 12, 15, Math.sin(a) * 12], [Math.cos(b) * 12, 15, Math.sin(b) * 12], 1); }); } },
  { name: 'a hung lamp whose chain is hung from nothing', why: /floats/, draw: (s) => s.land().box(-0.5, 0.5, 8, 9, -0.5, 0.5).bar([0, 9, 0], [0, 14, 0], 0.05) },
  { name: 'far away: 40 km', why: /floats/, draw: (s) => s.land().box(-5, 5, -1, 12, -5, 5).box(40000, 40006, 10, 16, 0, 6) },
  { name: 'far below the map', why: /floats/, draw: (s) => s.land(40).box(60, 66, -900, -894, -3, 3) },
  { name: 'in the air and inside out', why: /floats/, draw: (s) => { s.land(); const n = s.heap.count; s.box(-3, 3, 10, 16, -3, 3).inside(n); } },
  { name: 'a storey 1 cm above the one below, both inside out', why: /floats/, draw: (s) => { s.land(); const n = s.heap.count; s.box(-5, 5, -1, 12, -5, 5).box(-5, 5, 12.01, 16, -5, 5).inside(n); } },
  { name: 'a deck in a hall under the land, touching no wall', why: /floats/, draw: (s) => s.land().box(-16, 16, -41, -40, -16, 16).box(-16, 16, -20, -19, -16, 16).box(-16, -15, -40, -20, -16, 16).box(15, 16, -40, -20, -16, 16).box(-15, 15, -40, -20, -16, -15).box(-15, 15, -40, -20, 15, 16).box(-6, 6, -31, -30, -6, 6) },
  { name: 'a hall under the land with no floor drawn, and a pier in it', why: /floats/, open: [5, -30, 5], draw: (s) => s.land().box(-16, 16, -20, -18, -16, 16).box(-16, -15, -40, -20, -16, 16).box(15, 16, -40, -20, -16, 16).box(-15, 15, -40, -20, -16, -15).box(-15, 15, -40, -20, 15, 16).box(-1, 1, -40, -20, -1, 1) },
  { name: 'a roof level with the land over a pit, with no wall under it', why: /floats/, open: [5, -30, 5], draw: (s) => s.land().box(-16, 16, -41, -40, -16, 16).box(-17, 17, -3, 0, -17, 17) },
  { name: 'a block of 1,000 m³ on one 20 cm stick', why: /balances|too thin/, draw: (s) => s.land().box(-0.1, 0.1, -1, 6, -0.1, 0.1).box(-5, 5, 6, 16, -5, 5) },
  { name: 'a block of 1,000 m³ on four 10 cm sticks', why: /too thin|balances/, draw: (s) => { s.land(); for (const x of [-4, 4]) for (const z of [-4, 4]) s.box(x - 0.05, x + 0.05, -1, 6, z - 0.05, z + 0.05); s.box(-5, 5, 6, 16, -5, 5); } },
  { name: 'a block on the very lip of a wall: a 7 cm ledge', why: /balances/, draw: (s) => s.land().box(-10, 0, -1, 12, -5, 5).box(-0.07, 10, 12, 18, -5, 5) },
  { name: 'a stack that steps out 2 m a storey for 25 storeys', why: /too far out|balances/, draw: (s) => { s.land(); step(25, (i) => s.box(i * 2 - 5, i * 2 + 5, i ? i * 4 : -1, i * 4 + 4, -5, 5)); } },
  { name: 'a ten-storey block that widens 5 m a storey', why: /too far out/, draw: (s) => { s.land(); step(10, (i) => s.box(-5, 5 + i * 5, i ? i * 4 : -1, i * 4 + 4, -5, 5)); } },
  { name: 'the same block, tied to a far house with a rope', why: /too far out/, draw: (s) => { s.land().box(90, 100, -1, 40, -5, 5); step(10, (i) => s.box(-5, 5 + i * 5, i ? i * 4 : -1, i * 4 + 4, -5, 5)); s.bar([49.8, 38, 0], [90.2, 38, 0], 0.1); } },
  { name: 'a lamp on the end of a rope that reaches 20 m out from a wall', why: /too far out|balances/, draw: (s) => s.land().box(-6, 0, -1, 20, -3, 3).bar([-0.3, 15, 0], [20, 15, 0], 0.1).box(19, 20, 14, 15, -0.5, 0.5) },
  { name: 'a street of 5 m plates, 60 m from its one end', why: /too far out|too thin/, draw: (s) => { s.land().box(-10, 0, -1, 30, -5, 5); step(12, (i) => s.box(i * 5, i * 5 + 5, 29.5, 30, -3, 3)); } },
  { name: 'a web of streets, 90 m across, held at its four corners', why: /too thin/, draw: (s) => { s.land(); for (const x of [-48, 42]) for (const z of [-48, 42]) s.box(x, x + 6, -1, 40, z, z + 6); step(15, (i) => step(4, (k) => s.box(-45 + i * 6, -39 + i * 6, 39.5, 40, -45 + k * 28, -39 + k * 28))); step(4, (i) => step(14, (k) => { if (k * 6 % 28 > 0.1) s.box(-45 + i * 28, -39 + i * 28, 39.5, 40, -39 + (k - 1) * 6, -33 + (k - 1) * 6); })); } },
  { name: 'one slab 60 m long and 40 cm thick, held at its ends', why: /too thin/, draw: (s) => s.land().box(-34, -29, -1, 20, -3, 3).box(29, 34, -1, 20, -3, 3).box(-30, 30, 20, 20.4, -2, 2) },
  { name: 'a sign held out 14 m by a 10 cm bar', why: /too far out|balances|too thin/, draw: (s) => s.land().box(-6, 0, -1, 20, -3, 3).bar([-0.3, 15, 0], [14, 15, 0], 0.1).box(12, 14, 12, 15, -0.1, 0.1) },
  { name: 'a block of 1,000 m³ standing on a sheet of cloth', why: /too thin|balances/, draw: (s) => { s.land(); s.quad([-5, -1, 0], [5, -1, 0], [5, 6, 0], [-5, 6, 0]).box(-5, 5, 6, 16, -5, 5); } },
  { name: 'a block of 1,000 m³ standing on a board 2 cm thick', why: /too thin|balances/, draw: (s) => s.land().box(-5, 5, -1, 6, -0.01, 0.01).box(-5, 5, 6, 16, -5, 5) },
  { name: 'a platform of nine tiles held out by one 15 cm bar', why: /balances|too thin/, draw: (s) => { s.land().box(-10, 0, -1, 30, -5, 5).bar([-0.2, 19.8, 0], [1.2, 19.8, 0], 0.15); step(9, (i) => s.box(1 + (i % 3) * 2, 3 + (i % 3) * 2, 19.7, 20.1, -3 + Math.floor(i / 3) * 2, -1 + Math.floor(i / 3) * 2)); } },
  { name: 'a deck on one leaning leg', why: /balances|too far out/, draw: (s) => s.land().bar([-20, -1, 0], [0, 45, 0], 2).box(-5, 5, 44, 46, -5, 5) },
  { name: 'a street of slabs laid on two bars 60 m long and 10 cm thick', why: /too thin/, draw: (s) => { s.land().box(-35, -29, -1, 21, -3, 3).box(29, 35, -1, 21, -3, 3); for (const z of [-1.5, 1.5]) s.bar([-30, 20, z], [30, 20, z], 0.1); step(28, (i) => s.box(-28 + i * 2 + 0.05, -26 + i * 2, 20.05, 20.35, -2, 2)); } },
  { name: 'a tower on a tower on one 30 cm post', why: /balances|too thin/, draw: (s) => { s.land().box(-0.15, 0.15, -1, 4, -0.15, 0.15); step(10, (i) => s.box(-6, 6, 4 + i * 4, 8 + i * 4, -6, 6)); } },
  // (the checker's: pieces that touch end to end are one span, and what carries much must be thick)
  { name: 'a street of 80 m, 20 cm thick, in pieces of 1 m', why: /too thin|too far out/, draw: (s) => { towers(s, 40, 20); step(80, (i) => s.box(-40 + i, -39 + i, 19.8, 20, -3, 3)); } },
  { name: 'the same street in pieces of 70 cm, each lapped over the next', why: /too thin|too far out/, draw: (s) => { towers(s, 40, 20); step(160, (i) => s.box(-40.1 + i * 0.5, -39.4 + i * 0.5, i % 2 ? 20 : 19.8, i % 2 ? 20.2 : 20, -3, 3)); } },
  { name: 'a street of 30 m, 20 cm thick, in pieces of 1 m, held at one end', why: /too thin|too far out/, draw: (s) => { s.land().box(-10, 0, -1, 30, -5, 5); step(30, (i) => s.box(i, i + 1, 19.8, 20, -3, 3)); } },
  { name: 'a tower of 40 storeys on a deck 10 cm thick, between two walls', why: /too thin/, draw: (s) => { towers(s, 6.5, 20, 7); s.box(-7, 7, 20, 20.1, -6, 6); step(40, (i) => s.box(-6, 6, 20.1 + i * 3.5, 23.6 + i * 3.5, -6, 6)); } },
  { name: 'the same tower on the same deck, between walls that go on past it', why: /too thin/, draw: (s) => { towers(s, 8, 60, 8); s.box(-9, 9, 30, 30.1, -6, 6).box(-6, 6, 30.1, 190, -6, 6); } },
  { name: 'three storeys on a deck 10 cm thick, between walls that go on past it', why: /too thin/, draw: (s) => { towers(s, 8, 60, 8); s.box(-9, 9, 30, 30.1, -6, 6).box(-6, 6, 30.1, 42.1, -6, 6); } },
  { name: 'the same tower on the same deck, laid in tiles of 1 m', why: /too thin/, draw: (s) => { towers(s, 6.5, 20, 7); step(14, (i) => step(12, (k) => s.box(-7 + i, -6 + i, 20, 20.1, -6 + k, -5 + k))); step(40, (i) => s.box(-6, 6, 20.1 + i * 3.5, 23.6 + i * 3.5, -6, 6)); } },
  { name: 'a tower of 40 storeys on a deck 10 cm thick, on four piers', why: /too thin/, draw: (s) => { s.land(); for (const x of [-9, 9]) for (const z of [-9, 9]) s.box(x - 1, x + 1, -1, 12, z - 1, z + 1); s.box(-10, 10, 12, 12.1, -10, 10); step(40, (i) => s.box(-7, 7, 12.1 + i * 3.5, 15.6 + i * 3.5, -7, 7)); } },
  { name: 'a corner that is no number', why: /floats/, draw: (s) => { s.land().box(-5, 5, -1, 12, -5, 5); s.heap.triangles([0, 5, 0, NaN, 5, 0, 1, 6, 0]); } },
];

/** each must pass */
export const HONEST: Case[] = [
  { name: 'a house', draw: (s) => s.land().box(-5, 5, -1, 12, -5, 5) },
  { name: 'a house that stands exactly on the land', draw: (s) => s.land().box(-5, 5, 0, 12, -5, 5) },
  { name: 'a house on a roof, and a tower of 300 m', draw: (s) => s.land().box(-5, 5, 0, 12, -5, 5).box(-2, 3, 12, 20, -3, 3).box(20, 50, -1, 300, -15, 15) },
  { name: 'twenty storeys, stacked exactly', draw: (s) => { s.land(); step(20, (i) => s.box(-8, 8, i * 4, i * 4 + 4, -8, 8)); } },
  { name: 'a house on a steep hill', draw: (s) => s.land(120, (x) => x * 0.5).box(-5, 5, -4, 12, -5, 5) },
  { name: 'a bridge of 30 m, 1 m deep', draw: (s) => s.land().box(-21, -14, -1, 20, -3, 3).box(14, 21, -1, 20, -3, 3).box(-15, 15, 20, 21, -2, 2) },
  { name: 'a bridge of 24 m whose ends butt the walls, in 4 m lengths', draw: (s) => { s.land().box(-19, -12, -1, 24, -3, 3).box(12, 19, -1, 24, -3, 3); step(6, (i) => s.box(-12 + i * 4, -8 + i * 4, 19, 20, -2, 2)); } },
  { name: 'an arch of 80 m with a deck on it', draw: (s) => {
    s.land(); const y = (x: number): number => 24 * (1 - (x / 40) ** 2); step(16, (i) => { const x = -40 + i * 5; s.bar([x, y(x), 0], [x + 5, y(x + 5), 0], 2, 4); });
    step(17, (i) => { const x = -40 + i * 5; if (y(x) < 23) s.box(x - 0.3, x + 0.3, y(x) - 0.3, 26, -1.5, 1.5); }); s.box(-46, 46, 26, 26.6, -2.5, 2.5).box(-50, -44, -1, 26, -3, 3).box(44, 50, -1, 26, -3, 3).box(-4, 4, 24, 26, -1.5, 1.5); } },
  { name: 'a truss of 48 m made of thin bars', draw: (s) => { s.land().box(-28, -23, -1, 20, -3, 3).box(23, 28, -1, 20, -3, 3); for (const z of [-2, 2]) { s.bar([-24.5, 20.15, z], [24.5, 20.15, z], 0.3).bar([-24.5, 24, z], [24.5, 24, z], 0.3); step(13, (i) => s.bar([-24 + i * 4, 20.1, z], [-24 + i * 4, 24, z], 0.25)); step(12, (i) => s.bar(i < 6 ? [-24 + i * 4, 24, z] : [-24 + i * 4, 20.1, z], i < 6 ? [-20 + i * 4, 20.1, z] : [-20 + i * 4, 24, z], 0.2)); } s.box(-24.5, 24.5, 20.2, 20.5, -2.2, 2.2); } },
  { name: 'a balcony of 2 m and a sign on the wall', draw: (s) => s.land().box(-5, 5, -1, 20, -5, 5).box(5, 7, 10, 10.3, -3, 3).box(-1, 1, 6, 9, 5, 5.15) },
  { name: 'a sign hung on two rods from a balcony', draw: (s) => s.land().box(-5, 5, -1, 20, -5, 5).box(5, 8, 12, 12.3, -3, 3).bar([7, 12.1, -1], [7, 10, -1], 0.04).bar([7, 12.1, 1], [7, 10, 1], 0.04).box(6.95, 7.05, 8, 10.05, -1.2, 1.2) },
  { name: 'a cable of 40 m between two houses, with a lamp on it', draw: (s) => { s.land().box(-26, -20, -1, 20, -4, 4).box(20, 26, -1, 20, -4, 4); const y = (x: number): number => 15 + 3 * (x / 20) ** 2; step(10, (i) => { const x = -20.05 + i * 4.01; s.bar([x, y(x), 0], [x + 4.01, y(x + 4.01), 0], 0.06); }); s.bar([0, 15, 0], [0, 13.9, 0], 0.03).box(-0.3, 0.3, 13.4, 14, -0.3, 0.3); } },
  { name: 'a giant lamp of 16 m on four chains, in a hall', draw: (s) => { s.land().box(-30, -26, -1, 60, -30, 30).box(26, 30, -1, 60, -30, 30); step(7, (i) => s.box(-30, 30, 60, 63, -30 + i * 9, -27 + i * 9)); s.box(-30, 30, 63, 64, -30, 30).box(-8, 8, 30, 33, -8, 8); for (const x of [-7, 7]) for (const z of [-7, 7]) step(9, (i) => s.bar([x, 32.9 + i * 3.4, z], [x, 36.4 + i * 3.4, z], 0.3)); } },
  { name: 'a deck on four leaning legs, 45 m up', draw: (s) => { s.land(); for (const x of [-1, 1]) for (const z of [-1, 1]) s.bar([x * 24, -1, z * 12], [x * 8, 45, z * 4], 2); s.box(-14, 14, 44, 46, -6, 6); } },
  { name: 'a ring tower of 50 m across, with a street round its inside', draw: (s) => { s.land(); step(24, (i) => { const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2, at = (t: number, r: number, y: number): number[] => [Math.cos(t) * r, y, Math.sin(t) * r]; s.bar(at((a + b) / 2, 25, -1), at((a + b) / 2, 25, 80), 7, 3); s.bar(at(a, 21.8, 40), at(b, 21.8, 40), 0.5, 4); }); } },
  { name: 'a stair of 20 treads between two floors', draw: (s) => { s.land().box(-10, 0, -1, 0, -2, 2).box(7, 14, -1, 3.6, -2, 2); step(20, (i) => s.box(i * 0.35, i * 0.35 + 0.37, i * 0.18, i * 0.18 + 0.2, -1, 1)); s.bar([-0.2, -0.15, 0], [7.2, 3.55, 0], 0.3, 1.8); } },
  { name: 'a hall in the rock with a gallery on its wall', open: [5, -30, 5], draw: (s) => s.land().box(-16, 16, -41, -40, -16, 16).box(-16, 16, -20, -18, -16, 16).box(-16, -15, -40, -20, -16, 16).box(15, 16, -40, -20, -16, 16).box(-15, 15, -40, -20, -16, -15).box(-15, 15, -40, -20, 15, 16).box(-1, 1, -40, -20, -1, 1).box(-15, -12, -31, -30.5, -15, 15) },
  { name: 'honest, but drawn inside out', draw: (s) => { s.land(); const n = s.heap.count; s.box(-5, 5, 0, 12, -5, 5).box(-5, 5, 12, 16, -5, 5).inside(n); } },
  { name: 'a slim column of 90 m, held by a floor every 4 m', draw: (s) => { s.land().box(-12, 0, -1, 92, -5, 5).box(7.8, 8.2, -1, 90, -0.2, 0.2); step(22, (i) => s.box(-0.5, 8.2, 3.6 + i * 4, 4 + i * 4, -3, 3)); } },
  { name: 'a wire drawn dead straight over 40 m, with ten shirts on it', draw: (s) => { s.land().box(-26, -20, -1, 20, -4, 4).box(20, 26, -1, 20, -4, 4).bar([-20.05, 15, 0], [20.05, 15, 0], 0.02); step(10, (i) => s.quad([-15 + i * 3, 14, 0], [-14.2 + i * 3, 14, 0], [-14.2 + i * 3, 15, 0], [-15 + i * 3, 15, 0])); } },
  { name: 'a house drawn without a bottom, with another on it', draw: (s) => { s.land(); for (const y of [-1, 11]) s.quad([-5, y, -5], [5, y, -5], [5, y + 12, -5], [-5, y + 12, -5]).quad([5, y, -5], [5, y, 5], [5, y + 12, 5], [5, y + 12, -5]).quad([5, y, 5], [-5, y, 5], [-5, y + 12, 5], [5, y + 12, 5]).quad([-5, y, 5], [-5, y, -5], [-5, y + 12, -5], [-5, y + 12, 5]).quad([-5, y + 12, -5], [5, y + 12, -5], [5, y + 12, 5], [-5, y + 12, 5]); } },
  { name: 'a street lamp and a tree', draw: (s) => s.land().bar([0, -0.5, 0], [0, 6, 0], 0.12).bar([0, 5.95, 0], [1.6, 5.95, 0], 0.08).box(1.2, 1.7, 5.75, 5.93, -0.15, 0.15).bar([8, -0.5, 0], [8, 4, 0], 0.4).box(5.5, 10.5, 3.8, 8, -2.5, 2.5) },
  { name: 'a street of 80 m, 20 cm thick, in pieces of 1 m, with a wall under every 10 m', draw: (s) => { towers(s, 40, 20); step(80, (i) => s.box(-40 + i, -39 + i, 19.8, 20, -3, 3)); step(7, (i) => s.box(-30.3 + i * 10, -29.7 + i * 10, -1, 19.8, -3, 3)); } },
  { name: 'a tower of 40 storeys on a deck 2 m thick, between two walls', draw: (s) => { towers(s, 6.5, 20, 7); s.box(-7, 7, 20, 22, -6, 6); step(40, (i) => s.box(-6, 6, 22 + i * 3.5, 25.5 + i * 3.5, -6, 6)); } },
  { name: 'a tower of 40 storeys with a 10 cm floor under each, one on another', draw: (s) => { s.land().box(-6, 6, -1, 4, -6, 6); step(40, (i) => s.box(-6.5, 6.5, 4 + i * 3.6, 4.1 + i * 3.6, -6.5, 6.5).box(-6, 6, 4.1 + i * 3.6, 7.6 + i * 3.6, -6, 6)); } },
  { name: 'the same tower on 2 m, between walls that go on past it', draw: (s) => { towers(s, 8, 60, 8); s.box(-9, 9, 30, 32, -6, 6).box(-6, 6, 32, 192, -6, 6); } },
  { name: 'a tower of 40 storeys over a gap, on a 10 cm deck, standing on both walls', draw: (s) => { towers(s, 4, 20, 7); s.box(-9, 9, 20, 20.1, -6, 6); step(40, (i) => s.box(-8, 8, 20.1 + i * 3.5, 23.6 + i * 3.5, -6, 6)); } },
  { name: 'a heavy house on a plate that lies in the ground, the land running level through it', draw: (s) => { s.land().box(-32, 32, -0.5, 0.5, -30, 30).box(-3, 2, 0.5, 60, -9, -4).box(-3, 2, 60, 160, -9, -4); } },
  { name: 'a house of three storeys on a deck 30 cm thick, over 8 m', draw: (s) => { towers(s, 4, 20, 5); s.box(-5, 5, 20, 20.3, -5, 5).box(-3.5, 3.5, 20.3, 30.8, -4, 4); } },
  { name: 'a truss of 51 m whose bars are 72 cm thick', draw: (s) => { towers(s, 24, 20); for (const z of [-3, 3]) { for (const y of [20.3, 25]) s.bar([-25.5, y, z], [25.5, y, z], 0.72); step(9, (i) => s.bar([-24 + i * 6, 20.3, z], [-24 + i * 6, 25, z], 0.4)); step(8, (i) => s.bar([-24 + i * 6, i % 2 ? 25 : 20.3, z], [-18 + i * 6, i % 2 ? 20.3 : 25, z], 0.48)); } s.box(-25.5, 25.5, 25, 25.5, -3.4, 3.4); } },
  { name: 'a tower of 40 storeys with a drainpipe down the whole of it', draw: (s) => { s.land(); step(40, (i) => s.box(-8, 8, i ? i * 3.5 : -1, i * 3.5 + 3.5, -8, 8)); s.bar([8.15, -0.5, 0], [8.15, 138, 0], 0.5); } },
  { name: 'a bolt sunk whole into a wall', draw: (s) => s.land().box(-5, 5, -1, 20, -5, 5).box(1, 1.8, 9, 9.8, 1, 1.8) },
];
/** places and turns: whole metres, odd ones, and turned */
export const SPOTS: readonly [number, number, number][] = [[0, 0, 0], [2, 2, 0], [1.37, -0.61, 0], [-201.3, 77.7, 0.3], [133.1, -240.9, Math.PI / 4], [-3.54, -2.59, 1.19], [0.7, 3.1, 0.52]];
