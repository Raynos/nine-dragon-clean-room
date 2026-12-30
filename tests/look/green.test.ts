// Leaves (row L12): each is a whole piece that faces the way it should, plants keep to their cost, and all of them are one mesh.
import { describe, expect, it } from 'vitest';
import { Green, type Kind, type Leaf, type Near } from '../../src/look/green/green';
import sheet from '../../src/look/green/leaves.json';
import { bougainvillea, climber, leafPot } from '../../src/look/green/plants';
import { Shape } from '../../src/look/parts/shape';

const KINDS = Object.keys(sheet.leaves) as Kind[], flat: Omit<Leaf, 'kind' | 'near'> = { at: [0, 0, 0], long: 1, yaw: 0, rise: 0, droop: 0, roll: 0, fold: 0, tint: [1, 1, 1], open: 1, sway: 1, beat: 0 };
const leaf = (kind: Kind, near: Near): Green => { const g = new Green(); g.leaf({ ...flat, kind, near }); return g; };
type V = [number, number, number];
/** every triangle's area, how far it faces up by its corners' order, and whether its corners' own normals say the same */
function faces(g: Green): { area: number; up: number; agrees: number }[] {
  const b = g.build(), p = b.getAttribute('position'), n = b.getAttribute('normal'), i = b.index!, at = (k: number): V => [p.getX(k), p.getY(k), p.getZ(k)];
  return Array.from({ length: i.count / 3 }, (_, t) => {
    const [a, c, d] = [0, 1, 2].map((k) => i.getX(t * 3 + k)) as V, [A, C, D] = [at(a), at(c), at(d)], u = C.map((v, k) => v - A[k]!) as V, w = D.map((v, k) => v - A[k]!) as V;
    const x: V = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...x) || 1; return { area: l / 2, up: x[1] / l, agrees: (x[0] * n.getX(a) + x[1] * n.getY(a) + x[2] * n.getZ(a)) / l };
  });
}
const size = (g: Green): number => faces(g).reduce((n, f) => n + f.area, 0);

describe('a leaf', () => {
  it('has its cost by how near it is', () => { for (const kind of KINDS) expect([2, 1, 0].map((near) => leaf(kind, near as Near).triangles)).toEqual([30, 10, 2]); });
  it('lies with its upper face up, no triangle turned over', () => {
    for (const kind of KINDS) for (const near of [0, 1, 2] as const) for (const { area, up, agrees } of faces(leaf(kind, near))) if (area > 1e-5) { expect(up, `${kind} ${near}`).toBeGreaterThan(.99); expect(agrees, `${kind} ${near}`).toBeGreaterThan(.99); }
  });
  it('keeps its size when it is drawn cheaply', () => {
    for (const kind of KINDS) { const a = size(leaf(kind, 2)); expect(a, kind).toBeGreaterThan(.2); expect(size(leaf(kind, 1)) / a, kind).toBeGreaterThan(.8); expect(size(leaf(kind, 0)) / a, kind).toBeGreaterThan(.6); expect(size(leaf(kind, 0)) / a, kind).toBeLessThan(1.15); }
  });
  it('stays inside its own cell of the picture', () => {
    for (const [i, kind] of KINDS.entries()) { const uv = leaf(kind, 2).build().getAttribute('uv'); for (let k = 0; k < uv.count; k++) { expect(Math.floor(uv.getX(k) * 4), kind).toBe(i % 4); expect(Math.floor((1 - uv.getY(k)) * 3), kind).toBe(Math.floor(i / 4)); } }
  });
});

const PLANTS: Record<string, [(g: Green, s: Shape, seed: number, near: Near) => void, Record<Near, number>]> = {
  'pot of leaves': [(g, s, seed, near) => leafPot(g, s, { seed, near }), { 2: 1900, 1: 700, 0: 30 }],
  bougainvillea: [(g, s, seed, near) => bougainvillea(g, s, { seed, near }), { 2: 18_500, 1: 8000, 0: 300 }],
  climber: [(g, _, seed, near) => climber(g, { seed, near, wide: 3, drop: 2, flowers: seed % 3 / 4 }), { 2: 45_000, 1: 34_000, 0: 8000 }],
};
describe('plants', () => {
  for (const [name, [draw, most]] of Object.entries(PLANTS)) it(`${name}: within its cost, whole numbers only, and the cheap one as large`, () => {
    for (let seed = 1; seed <= 12; seed++) {
      const box = ([0, 1, 2] as const).map((near) => { const g = new Green(); draw(g, new Shape(), seed, near); expect(g.triangles, `${near} ${seed}`).toBeLessThanOrEqual(most[near]); const b = g.build(); expect(Array.from(b.getAttribute('position').array).every(Number.isFinite)).toBe(true); return b.boundingBox!; });
      for (const k of ['x', 'y', 'z'] as const) for (const b of box.slice(0, 2)) expect(Math.abs((b.max[k] - b.min[k]) / (box[2]!.max[k] - box[2]!.min[k]) - 1), `${k} ${seed}`).toBeLessThan(.45);
    }
  });
  it('hangs where it is told and never through the wall behind it', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = new Green(); climber(g, { seed, near: 0, wide: 3, drop: 2 }); const b = g.build(), p = b.getAttribute('position'); expect(b.boundingBox!.min.y).toBeLessThan(-1.1); expect(b.boundingBox!.min.y).toBeGreaterThan(-3);
      let inside = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) < -.15 && p.getZ(i) < -.12) inside++; expect(inside / p.count, `${seed}`).toBeLessThan(.01);
    }
  });
  it('is the same again from the same seed', () => { const make = (): ArrayLike<number> => { const g = new Green(); climber(g, { seed: 5, near: 0, wide: 2, drop: 1 }); return g.build().getAttribute('position').array; }; expect(make()).toEqual(make()); });
  it('has stems whose outer side is outside', () => {
    const c = new Green(); c.stem([[0, 0, 0], [.1, .5, .05], [.4, .8, 0]], .02, [1, 1, 1], { sides: 6 }); const g = c.build(), p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.index!, at = (k: number): number[] => [p.getX(k), p.getY(k), p.getZ(k)]; let bad = 0;
    for (let t = 0; t < ix.count; t += 3) { const [a, b, d] = [0, 1, 2].map((k) => at(ix.getX(t + k))) as [number[], number[], number[]], u = b.map((v, k) => v - a[k]!), w = d.map((v, k) => v - a[k]!), k = ix.getX(t); if ((u[1]! * w[2]! - u[2]! * w[1]!) * n.getX(k) + (u[2]! * w[0]! - u[0]! * w[2]!) * n.getY(k) + (u[0]! * w[1]! - u[1]! * w[0]!) * n.getZ(k) < 0) bad++; } expect(bad).toBe(0);
  });
});

describe('what has been built', () => {
  const plant = (g: Green): void => { for (const [i, kind] of KINDS.entries()) g.at([i, .3 * i, -i], 20 * i, () => { g.leaf({ ...flat, kind, near: 1, tint: [.21 * (i % 5), .9, 1.7], open: .37, sway: .61, beat: .29 }); }); }, all = (g: Green): number[][] => { const b = g.build(); return [...Object.values(b.attributes).map((a) => Array.from(a.array)), Array.from(b.index!.array)]; };
  it('no longer keeps its lists, and is the same when it is built again or drawn on', () => {
    const g = new Green(), one = new Green(); plant(g); const first = all(g), { triangles, points } = g; expect((g as unknown as { p: number[] }).p).toHaveLength(0); expect([g.triangles, g.points]).toEqual([triangles, points]); expect(all(g)).toEqual(first);
    let n = 0; g.each(() => { n++; }); expect(n).toBe(triangles); plant(g); plant(one); plant(one); expect(all(g)).toEqual(all(one)); const dyed = new Green(); plant(dyed); dyed.build(); dyed.dyed([.5, .5, .5]); plant(one); /* (dyed afterwards: from bytes, so one of 255 steps off) */ expect(Math.abs(dyed.build().attributes.aTint!.array[1]! - .9 / 2 * .5 * 255)).toBeLessThanOrEqual(1);
  });
  it('gives each geometry arrays of its own', () => { const g = new Green(); plant(g); const a = g.build(), was = a.index!.array[5]!; a.index!.array[5] = was + 1; expect(g.build().index!.array[5]).toBe(was); });
});

it('copies a finished thing with the same numbers as corner by corner', () => {
  const n = 40, r = (k: number): number => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v); }, floats = (c: number, by: number): Float32Array => Float32Array.from({ length: n * c }, (_, i) => (r(i + by) - .5) * 2), bytes = (by: number): Uint8Array => Uint8Array.from({ length: n }, (_, i) => Math.floor(r(i + by) * 256));
  const q = { place: floats(3, 1), normal: floats(3, 500), at: floats(2, 900), own: floats(3, 1300), mat: bytes(2).map((m) => m % 3), rough: bytes(3), open: bytes(4), metal: bytes(5), edge: bytes(6) }, steps = [0, .25, .5], dirt = .6; q.normal.set([0, 0, 0], 9); // (one without a direction)
  const lay = (whole: boolean): Green => { const g = new Green(); for (const turn of [0, 37]) g.at([1, 2, 3], turn, () => {
    if (whole) { g.copies(q, dirt, (m) => steps[m]!); return; }
    for (let i = 0; i < n; i++) { const a = i * 3, b = i * 2; g.point([q.place[a]!, q.place[a + 1]!, q.place[a + 2]!], [q.normal[a]!, q.normal[a + 1]!, q.normal[a + 2]!], q.at[b]! + steps[q.mat[i]!]!, q.at[b + 1]!, [dirt * 2, q.edge[i]! / 127.5, q.own[a]! * 2], q.open[i]! / 255, q.rough[i]! / 255, q.metal[i]! / 256, q.own[a + 1]!, q.own[a + 2]!); }
  }); for (let i = 0; i + 2 < 2 * n; i++) g.tri(i, i + 1, i + 2); return g; }, one = lay(false).build(), all = lay(true).build();
  for (const [name, a] of Object.entries(one.attributes)) expect(all.getAttribute(name).array, name).toEqual(a.array);
});

it('keeps exact positions across lots and promotes the index on a second build', () => {
  const g = new Green();
  const dot = (x: number) => g.point([x,1,0],[0,1,0],.2,.8,[.37,.65,.83],.8,.24,1.6);
  const x = 505.2137189;
  dot(x);
  const n = 32757, bytes = new Uint8Array(n), triples = new Float32Array(n * 3);
  const corners = { place: triples, normal: triples, at: new Float32Array(n * 2), own: triples,
    mat: bytes, rough: bytes, open: bytes, edge: bytes, metal: bytes };
  const first = g.copies(corners,.79,() => 0);
  const last = dot(x + 1);
  g.tri(last,0,first);
  g.tri(first,0,last);
  const xs: number[] = [];
  g.each((a,b,c) => xs.push(a[0],b[0],c[0]));
  expect(xs).toEqual([x+1,x,0,0,x,x+1]);
  g.dyed([.72,.66,.92]);
  const early = g.build();
  expect(early.index!.array).toBeInstanceOf(Uint16Array);
  expect(early.getAttribute('aTint').array[0]).toBe(Math.round(.37/2 * .72 * 255));
  g.copies(corners,.79,() => 0);
  for (let i = 0; i < 32; i++) dot(i);
  const high = dot(x+2);
  g.tri(first,last,high);
  const late = g.build();
  expect(late.index!.array).toBeInstanceOf(Uint32Array);
  expect(late.index!.array.at(-1)).toBe(high);
  expect(late.getAttribute('position').getX(high)).toBe(Math.fround(x+2));
  expect(early.index!.count).toBe(6);
});
