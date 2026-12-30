// The hand-over from near to far (row L10): what is cut off a far cell must have no width left at the distance where the cut is made,
// or it would be seen to come and go. The shader's sums are done again here, in plain numbers.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three/webgpu';
import { FROM, SHOWS, cut, inOrder, range, ready, type Ordered } from '../../src/look/far/hand-over';
import { Green } from '../../src/look/green/green';
import { climber } from '../../src/look/green/plants';
import { Shape } from '../../src/look/parts/shape';
import { farWall } from '../../src/look/stand/gorge';
import { p } from '../../src/look/things/make';

const paint = p('concrete-plain', [1, 1, 1]);
/** a corner as the shader puts it, seen from `away` metres */
function corner(o: Ordered, i: number, away: number): THREE.Vector3 {
  const at = o.geometry.attributes.position!, a = o.geometry.attributes.aFar!, w = a.getW(i), shows = 4 * 2 ** (w * 9), from = shows * FROM, t = Math.min(1, Math.max(0, (away - from) / (shows - from))), left = w > .996 ? 1 : 1 - t * t * (3 - 2 * t), k = (left - 1) * shows / SHOWS;
  return new THREE.Vector3(at.getX(i) + a.getX(i) * k, at.getY(i) + a.getY(i) * k, at.getZ(i) + a.getZ(i) * k);
}
/** how much of the picture a run of triangles covers at most, from any side (square metres) */
function skin(o: Ordered, from: number, to: number, away: number): number { const idx = o.geometry.index!; let sum = 0; for (let t = from; t < to; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => corner(o, idx.getX(t + k), away)); sum += b!.sub(a!).cross(c!.sub(a!)).length() / 2; } return sum; }
const wall = (): Ordered => { const s = new Shape(); farWall(s, 20, 14, 312, true, 1, true, { day: true }); return inOrder(s.build()); };

/** how many numbers of the first, uncut list show from there */
const upTo = (o: Ordered, d: number): number => range({ ...o, levels: o.levels.slice(0, 1) }, d)[1], every = (o: Ordered): number => upTo(o, 0);

describe('from near to far', () => {
  beforeAll(ready);
  it('keeps the exact prefix for every distance, including gaps, equal reaches and permanent pieces', () => {
    const s = new Shape();
    for (const [i, w] of [0.004, 0.03, 0.03, 0.1, 0.7, 2].entries())
      s.box([i * 5, 0, 0], [w, 3, w], paint);
    const { geometry, levels } = inOrder(s.build());
    const far = geometry.attributes.aFar!.array, index = geometry.index!.array;
    for (const [i, { start, counts }] of levels.entries()) {
      const end = levels[i + 1]?.start ?? index.length;
      const sorted = Array.from(index.slice(start, end), corner => far[corner * 4 + 3]!);
      expect(sorted).toEqual(sorted.slice().sort((a, b) => b - a));
      expect([...counts]).toEqual(Array.from(counts, (_, distance) =>
        sorted.filter(reach => reach > distance || reach === 127).length));
    }
  });
  it('leaves everything as it was close by', () => {
    const s = new Shape(); s.box([0, 0, 0], [.05, 3, .05], paint); s.tube([[1, 0, 0], [1, 1, .2], [1, 2, 0]], .02, paint, 6); const g = s.build(), o = inOrder(g);
    expect(upTo(o, 3)).toBe(g.index!.count); expect(skin(o, 0, g.index!.count, 5)).toBeCloseTo(skin(o, 0, g.index!.count, 0), 5);
  });
  it('cuts away only what has no width left there', () => {
    const o = wall(), all = every(o);
    for (const d of [40, 64, 110, 200]) { const n = upTo(o, d), rest = skin(o, n, all, d), was = skin(o, n, all, 0); expect(n).toBeLessThan(all); expect(rest / was, `${d} m`).toBeLessThan(.03); }
  });
  it('would tell of a hard cut', () => { // as the first far cells were made: whatever is thinner than 24 cm is gone, seen from 64 m
    const o = wall(), all = every(o), n = upTo(o, .24 * SHOWS); expect(skin(o, n, all, 64) / skin(o, n, all, 0)).toBeGreaterThan(.3);
  });
  it('thins a pole towards its middle line, whichever way it leans, and never shortens it', () => {
    const s = new Shape(); s.tube([[0, 0, 0], [2, 2, 1]], .03, paint, 8); const o = inOrder(s.build()), n = o.geometry.attributes.position!.count, box = new THREE.Box3(), line = new THREE.Line3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(2, 2, 1));
    let off = 0; for (let i = 0; i < n; i++) { const c = corner(o, i, .06 * SHOWS); box.expandByPoint(c); off = Math.max(off, line.closestPointToPoint(c, false, new THREE.Vector3()).distanceTo(c)); }
    expect(off).toBeLessThan(.002); expect(box.min.distanceTo(box.max)).toBeGreaterThan(2.95);
  });
  it('thins a hanging wire where it hangs', () => {
    const s = new Shape(), at = Array.from({ length: 9 }, (_, j) => [j / 8 * 4, -Math.sin(j / 8 * Math.PI) * .5, 0] as const); s.tube(at, .012, paint, 5); const o = inOrder(s.build()), n = o.geometry.attributes.position!.count;
    let low = 0; for (let i = 0; i < n; i++) low = Math.min(low, corner(o, i, 200).y); expect(low).toBeLessThan(-.48); expect(low).toBeGreaterThan(-.52); expect(upTo(o, 200)).toBe(0);
  });
  it('reuses a simplification while the permitted error holds steady across distances', () => {
    const s = new Shape(), many = { from: 4, size: .3 };
    s.tube([[0, 0, 0], [1, 2, 0], [2, 4, 0]], .25, paint, 12);
    const g = s.build(), calls = vi.spyOn(MeshoptSimplifier, 'simplifyWithAttributes');
    try {
      inOrder(g, many, [0, 8]);
      const once = calls.mock.calls.length;
      expect(once).toBeGreaterThan(0);
      calls.mockClear();
      const far = inOrder(g, many, [0, 8, 16, 32]);
      expect(far.levels).toHaveLength(4);
      expect(calls).toHaveBeenCalledTimes(once);
    } finally { calls.mockRestore(); }
  });
  it('keeps a far cell small, and draws from it what the whole one draws there', () => {
    const o = wall(), f = cut(o, 64), spot = (q: Ordered, i: number): string => { const v = q.geometry.index!.getX(i); return ['position', 'aFar', 'aTint', 'uv'].map((n) => { const a = q.geometry.attributes[n]!; return `${a.getX(v)},${a.getY(v)}`; }).join(); }; expect(f.geometry.attributes.position!.count).toBeLessThan(o.geometry.attributes.position!.count * .75);
    for (const d of [64, 100, 128, 200, 300]) { const [a, n] = range(o, d), [b, m] = range(f, d); expect(m, `${d} m`).toBe(n); for (let i = 0; i < n; i += 97) expect(spot(f, b + i)).toBe(spot(o, a + i)); }
  });
  it('draws a fifth of the triangles far off, and covers as much with them', () => {
    const o = wall(), all = every(o); let was = all; for (const d of [64, 128, 256]) { const [a, n] = range(o, d); expect(n, `${d} m`).toBeLessThan(was); was = n; const now = skin(o, a, a + n, d), full = skin(o, 0, upTo(o, d), d); expect(now / full, `${d} m`).toBeGreaterThan(.93); expect(now / full, `${d} m`).toBeLessThan(1.03); }
    expect(range(o, 256)[1]).toBeLessThan(all * .2);
  });
  it('moves nothing farther than half a pixel when it draws fewer', () => { // every corner that is left out lies close to a triangle that is still there
    const s = new Shape(); s.tube(Array.from({ length: 12 }, (_, j) => [j * .3, Math.sin(j * .5) * .4, 0] as const), .15, paint, 12); const o = inOrder(s.build()), p = o.geometry.attributes.position!, [a, n] = range(o, 64), idx = o.geometry.index!, at = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(p, i), tris = Array.from({ length: n / 3 }, (_, t) => new THREE.Triangle(at(idx.getX(a + t * 3)), at(idx.getX(a + t * 3 + 1)), at(idx.getX(a + t * 3 + 2)))), near = new THREE.Vector3();
    expect(n).toBeLessThan(every(o) * .7); let off = 0; for (let i = 0; i < p.count; i++) { let d = 9; for (const t of tris) d = Math.min(d, t.closestPointToPoint(at(i), near).distanceTo(at(i))); off = Math.max(off, d); } expect(off).toBeLessThan(64 / SHOWS * 1.3);
  });
  it('lets leaves go one by one, while the others cover for them', () => {
    const g = new Green(), many = { from: 38, size: .35 }; climber(g, { seed: 4, wide: 3, drop: 2, near: 1 }); const o = inOrder(g.build(), many), all = every(o), share = (d: number): number => upTo(o, d) / all * (Math.max(1, d / many.from)) ** 2;
    expect(upTo(o, 30)).toBe(all); expect(upTo(o, 76)).toBeLessThan(all * .4); for (const d of [50, 76, 114, 152]) { expect(share(d), `${d} m`).toBeGreaterThan(.8); expect(share(d), `${d} m`).toBeLessThan(1.35); }
  });
});
it('a thing that has shrunk to nothing, such as a hidden piece of goods, goes along and stops nobody', async () => {
  await ready(); const g = new THREE.SphereGeometry(1, 8, 6), at = g.attributes.position!, all = new THREE.BufferGeometry(), n = at.count, own = g.index!.array.length;
  const pos = new Float32Array(n * 6); for (let i = 0; i < n; i++) { pos.set([at.getX(i), at.getY(i), at.getZ(i)], i * 3); pos.set([5, 5, 5], (n + i) * 3); }
  all.setAttribute('position', new THREE.BufferAttribute(pos, 3)); all.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([...g.attributes.normal!.array, ...g.attributes.normal!.array]), 3)); all.setIndex([...g.index!.array, ...[...g.index!.array].map((i) => i + n)]);
  const { levels } = inOrder(all, { from: 45, size: .3 }); expect(levels.length).toBeGreaterThan(1); expect(levels[0]!.counts[0]).toBe(own * 2);
});

it('a striped cloth keeps both its colours from far off', async () => {
  await ready(); const at: number[] = [], tint: number[] = [], idx: number[] = [], wide = .3; // (eight stripes, hanging side by side, each cut into six along its way down)
  for (let s = 0; s < 8; s++) for (let k = 0; k < 6; k++) { const v = at.length / 3; for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { at.push((s + x) * wide, (k + y) * .2, 0); tint.push(...(s % 2 ? [.1, .3, .2] : [.7, .8, .6])); } idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  const g = new THREE.BufferGeometry(), n = at.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 0, 1]).flat(), 3)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 3)); g.setIndex(idx);
  const o = cut(inOrder(g), 24), far = o.geometry, p = far.attributes.position!, c = far.attributes.aTint!, [from, many] = range(o, 24), list = [...far.index!.array].slice(from, from + many), area = { dark: 0, pale: 0 }; expect(list.length).toBeLessThan(idx.length / 2);
  for (let t = 0; t < list.length; t += 3) { const [a, b, d] = [list[t]!, list[t + 1]!, list[t + 2]!], size = Math.abs((p.getX(b) - p.getX(a)) * (p.getY(d) - p.getY(a)) - (p.getX(d) - p.getX(a)) * (p.getY(b) - p.getY(a))) / 2; expect(c.getX(a)).toBe(c.getX(b)); expect(c.getX(a)).toBe(c.getX(d)); area[c.getX(a) < .4 ? 'dark' : 'pale'] += size; }
  expect(area.dark).toBeCloseTo(1.44, 2); expect(area.pale).toBeCloseTo(1.44, 2);
});
