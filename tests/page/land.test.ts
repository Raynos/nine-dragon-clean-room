// A cliff in the land is upright, stands where the plan says, and has no hole in it: drawn and solid alike.
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { landByCell } from '../../src/page/cells';
import type { Land } from '../../src/page/ground';
import { GRID, landTris, type Tri } from '../../src/page/land';

const SIZE = 24, land = (height: Land['height']): Land => ({ height, x0: -SIZE, z0: -SIZE, x1: SIZE, z1: SIZE });
/** the grid alone, as it was: a cliff becomes a ramp */
const ramps = (l: Land, put: (t: Tri) => void): void => { const at = (x: number, z: number) => [x, l.height(x, z), z]; for (let x = l.x0; x < l.x1; x += GRID) for (let z = l.z0; z < l.z1; z += GRID) { const a = at(x, z), b = at(x, z + GRID), c = at(x + GRID, z); put([a, b, c]); put([c, b, at(x + GRID, z + GRID)]); } };
const tris = (l: Land, by = landTris): Tri[] => { const out: Tri[] = []; by(l, (t) => out.push(t)); return out; };
const solid = async (list: Tri[]): Promise<Physics> => { const p = await Physics.create(); p.addStatic([], { verts: list.flat(2), idx: list.flatMap((_, i) => [i * 3, i * 3 + 1, i * 3 + 2]) }); p.refreshQueries(); return p; };
const shapes: Record<string, Land['height']> = {
  'a cliff between two lines of the grid': (x) => (x < -7.3 ? 20 : 3), 'one exactly on a line': (x) => (x < 4 ? 20 : 3), 'one across, 30 degrees': (x, z) => (x * .87 + z * .5 < 1.1 ? 20 : 3),
  'a square terrace': (x, z) => (Math.abs(x) < 9.3 && Math.abs(z) < 5.7 ? 15 : 3), 'a round shaft': (x, z) => (Math.hypot(x, z) < 11.3 ? -30 : 3), 'three heights that meet': (x, z) => (x < 1.3 ? 20 : z < 2.7 ? 10 : 3),
  'a cliff over a slope': (x, z) => (x < -7.3 ? 20 + z * .3 : 3 + x * .2), 'a cliff that runs out into a slope': (x, z) => (x < 1.3 ? 3 + Math.max(0, z) * .8 : 3),
};
/** the share of places, `near` or more from the cliff, where the ground is not as high as the plan says (to half a metre: a lower step stays a ramp) */
async function wrong(h: Land['height'], by: typeof landTris, near: number): Promise<number> {
  const p = await solid(tris(land(h), by)); let bad = 0, all = 0;
  for (let x = -SIZE + .6; x < SIZE - .5; x += .37) for (let z = -SIZE + .6; z < SIZE - .5; z += .41) { const y = h(x, z), flat = [[near, 0], [-near, 0], [0, near], [0, -near]].every(([a, b]) => Math.abs(h(x + a, z + b) - y) < 1); if (!flat) continue; all++; const hit = p.cast(x, 90, z, 0, -1, 0, 200); if (!hit || Math.abs(90 - hit.t - y) > .5) bad++; }
  p.world.free(); return bad / all;
}
describe('land with cliffs', () => {
  for (const [name, h] of Object.entries(shapes)) it(name, async () => {
    // (a round one is cut straight across each square: 13 cm off at most)
    expect(await wrong(h, landTris, .2)).toBe(0);
    // every edge inside is shared by two triangles, run through opposite ways: no hole, and none inside out. (Upright ones by their
    // length: where three heights meet, one long edge lies along two short ones)
    const edges = new Map<string, number>(), key = (p: number[]) => p.map((v) => v.toFixed(3).replace('-0.000', '0.000')).join(' '), rim = (p: number[]) => Math.abs(p[0]) > SIZE - .01 || Math.abs(p[2]) > SIZE - .01;
    for (const t of tris(land(h))) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if (rim(a) && rim(b)) continue; if (a[0] === b[0] && a[2] === b[2]) { const k = `up ${a[0].toFixed(3)} ${a[2].toFixed(3)}`; edges.set(k, (edges.get(k) ?? 0) + b[1] - a[1]); continue; } const [k, way] = key(a) < key(b) ? [`${key(a)}|${key(b)}`, 1] : [`${key(b)}|${key(a)}`, -1]; edges.set(k, (edges.get(k) ?? 0) + way); }
    expect([...edges].filter(([, n]) => Math.abs(n) > 1e-6).map(([k]) => k)).toEqual([]);
  });
  it('and the grid alone drew a ramp there', async () => { expect(await wrong(shapes['a cliff between two lines of the grid'], ramps, .2)).toBeGreaterThan(.02); });
  it('a slope is the plain grid, however steep', () => { expect(tris(land((x) => x * 3))).toHaveLength((2 * SIZE / GRID) ** 2 * 2); });
  it('the solid shape is cut into cells and still whole', () => { const n = [...landByCell(land(shapes['a round shaft'])).values()].reduce((s, c) => s + c.idx.length / 3, 0); expect(n).toBeGreaterThan(1000); });
});
