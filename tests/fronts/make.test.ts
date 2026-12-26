// The fronts as meshes: the same walls in all three forms, and a smaller tile can be left out of the larger.
import { describe, expect, test } from 'vitest';
import type { Box } from '../../src/fronts/around';
import { fills } from '../../src/fronts/form';
import { COARSE, Maker, type Made } from '../../src/fronts/make';
import { IS } from '../../src/fronts/middle';
import { CityFronts, nameOf, packFronts } from '../../src/fronts/plain';

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, as = 16): Box => ({ x, y, z, hx, hy, hz, paint: { as, tint: 1, ...(as >= 64 && { pitch: 2.9 }) } });
// a house of 29 by 12 m beside a street 20 m up
const all = [box(16, 26, 16, 14.5, 6.5, 6, 64), box(16, 19.75, 26, 20, .25, 4, 18)], cell = '4,0,4', city = new CityFronts(packFronts(all));
const maker = (houses = [nameOf(all[0]!)]): Maker => { const m = new Maker(city); m.stands(cell, houses.map((h) => [h, 1, 0x9a8f7c] as const)); return m; };
const ys = (m: Made): [number, number] => { const p = m.skins.walls!.attrs.find((a) => a.name === 'position')!.array; let low = Infinity, high = -Infinity; for (let i = 1; i < p.length; i += 3) { low = Math.min(low, p[i]!); high = Math.max(high, p[i]!); } return [low, high]; };

describe('a house', () => {
  const m = maker(), flat = m.flat(cell, [32, 32, 32]), tiles = Object.keys(flat.parts), fars = tiles.map((t) => m.far(t));
  test('has every bay in one tile: the tiles share out the whole mesh', () => { const n = city.in(cell).flatMap((f) => f.bays).length; expect(flat.attrs.index.length).toBeGreaterThanOrEqual(n * 6); let at = 0; for (const [from, k] of [...Object.values(flat.parts), ...Object.values(flat.fine)].sort((a, b) => a[0] - b[0])) { expect(from).toBe(at); at += k; } expect(at).toBe(flat.attrs.index.length); });
  test('has its parts before its walls, and each face looks the way it says', () => {
    const [p, n] = ['position', 'normal'].map((k) => flat.attrs.attrs.find((a) => a.name === k)!.array), g = flat.attrs.index; let out = 0; for (let i = 2; i < p!.length; i += 3) out = Math.max(out, p![i]! + 32 - 22); expect(out).toBeGreaterThan(.3); expect(out).toBeLessThan(1.3);
    for (let i = 0; i < g.length; i += 3) { const [a, b, c] = [g[i]! * 3, g[i + 1]! * 3, g[i + 2]! * 3] as [number, number, number], u = [0, 1, 2].map((k) => p![b + k]! - p![a + k]!), v = [0, 1, 2].map((k) => p![c + k]! - p![a + k]!), w = g[i]! * 4; expect((u[1]! * v[2]! - u[2]! * v[1]!) * n![w]! + (u[2]! * v[0]! - u[0]! * v[2]!) * n![w + 1]! + (u[0]! * v[1]! - u[1]! * v[0]!) * n![w + 2]!).toBeGreaterThan(0); }
  });
  test('has its bars by themselves, by the same tiles, and none among its walls', () => {
    const kinds = (q: typeof flat.attrs): Set<number> => { const put = q.attrs.find((x) => x.name === 'aPut')!.array; return new Set([...q.index].map((v) => put[v * 4]!)); }, { bars } = flat; expect(kinds(flat.attrs).has(IS.bars)).toBe(false); expect([...kinds(bars!.attrs)]).toEqual([IS.bars]);
    let at = 0; for (const [from, k] of [...Object.values(bars!.parts), ...Object.values(bars!.fine)].filter(([, k]) => k).sort((x, y) => x[0] - y[0])) { expect(from).toBe(at); at += k; } expect(at).toBe(bars!.attrs.index.length); for (const t of Object.keys(bars!.parts)) expect(tiles).toContain(t);
  });
  test('stands as high from near as from far', () => { const high = Math.max(...fars.map((f) => ys(f)[1])); expect(high).toBeGreaterThan(32); expect(high).toBeLessThan(34); });
  test('is cheap from some way off, and can be left out bit by bit', () => {
    for (const f of fars) { const bays = Object.keys(f.parts.walls).length; expect(bays).toBeGreaterThan(0); expect(Object.values(f.parts.walls).reduce((s, [, k]) => s + k, 0)).toBe(f.skins.walls!.index.length); expect(f.cells).toEqual([cell]); }
    const t = tiles[0]!, near = Object.keys(fars[0]!.parts.walls).map((q) => m.near(q)).reduce((s, q) => s + q.triangles, 0); expect(near).toBeGreaterThan(fars[0]!.triangles * 2); expect(COARSE).toBe(16); expect(t).toBeTruthy();
  });
  test('is gone where its district has one of its own', () => { expect(maker([]).flat(cell, [0, 0, 0]).attrs.index.length).toBe(0); });
  test('a part that breaks leaves the others standing', () => { fills('window', () => { throw new Error('no'); }); const again = maker(); expect(again.far(tiles[0]!).skins.walls!.index.length).toBeGreaterThan(0); });
});
