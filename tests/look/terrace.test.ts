import type * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { Block } from '../../src/look/kit/block';
import { Shape } from '../../src/look/parts/shape';
import { dress } from '../../src/look/street/dress';
import { streetLook } from '../../src/look/street/look';
import { faults, joinRails, onWay, turnOf, type StreetPlan } from '../../src/look/street/plan';
import { theatreOf, withTheatre } from '../../src/look/street/terrace';
import { ALONG, TERRACE, spot } from '../../src/look/street/where';

/** the city's own terrace, its two ends left out */
const plan: StreetPlan = { id: TERRACE, seed: 5, way: [{ at: [175.38, 192, 64.3], free: 2.36 }, { at: [170.58, 192, 57.54], free: 6.68 }, { at: [166.35, 192, 50.31], free: 6.48 }, { at: [161.81, 192, 43.3], free: 5.25 }, { at: [157.32, 192, 36.17], free: 4.98 }],
  fronts: [{ id: 'house', left: [160.05, 35.56], right: [173.98, 50.6], foot: [192.56, 192.7], top: 242, deep: .62, doors: [] }] };
/** the whole of it, with the rails the city's list has */
const real = {id: '15.s90', seed: 12774, way: [{at: [175.38, 192.0, 64.3], free: 2.36}, {at: [170.58, 192.0, 57.54], free: 6.68}, {at: [166.35, 192.0, 50.31], free: 6.48}, {at: [161.81, 192.0, 43.3], free: 5.25}, {at: [157.32, 192.0, 36.17], free: 4.98}, {at: [152.31, 192.0, 29.51], free: 4.98}], fronts: [{id: '15.88', kind: 'house', left: [177.14, 60.62], right: [178.5, 62.09], foot: [192.08, 192.6], top: 248.5, deep: 12.0, doors: [], ground: 'shops'}, {id: '15.89', kind: 'house', left: [176.06, 59.44], right: [176.8, 60.25], foot: [192.08, 192.08], top: 248.5, deep: 12.0, doors: [], ground: 'shops'}, {id: '15.296', kind: 'house', left: [155.5, 25.99], right: [156.63, 27.88], foot: [191.65, 192.0], top: 223.0, deep: 14.0, doors: []}, {id: '15.298', kind: 'house', left: [146.58, 27.13], right: [149.52, 25.24], foot: [192.0, 192.0], top: 197.9, deep: 3.35, doors: []}, {id: '15.299', kind: 'house', left: [160.05, 35.56], right: [173.98, 50.6], foot: [192.56, 192.7], top: 242.0, deep: 0.62, doors: []}, {id: '15.300', kind: 'rail', left: [172.41, 66.16], right: [171.64, 65.5], foot: [192.0, 192.0], top: 192.0, deep: 0.0, doors: []}, {id: '15.301', kind: 'rail', left: [165.95, 56.55], right: [163.07, 53.62], foot: [192.0, 192.0], top: 192.0, deep: 0.0, doors: []}, {id: '15.302', kind: 'rail', left: [162.43, 50.24], right: [159.85, 47.17], foot: [192.0, 192.0], top: 192.0, deep: 0.0, doors: []}, {id: '15.303', kind: 'rail', left: [159.38, 44.6], right: [154.36, 39.45], foot: [192.0, 192.0], top: 192.0, deep: 0.0, doors: []}, {id: '15.304', kind: 'rail', left: [155.2, 37.51], right: [153.81, 36.08], foot: [192.0, 192.0], top: 192.0, deep: 0.0, doors: []}, {id: '15.305', kind: 'rail', left: [152.42, 34.64], right: [150.23, 32.57], foot: [192.0, 192.0], top: 192.0, deep: 0.0, doors: []}], bridges: []} as unknown as StreetPlan;
describe('the terrace before the Red Door Theatre', () => {
  it('has the red door where the block has it, 16.3 m along the wall, and hangs nothing round it', () => {
    const own = withTheatre(plan), f = own.fronts.find((q) => q.id === 'house')!, d = f.doors[0]!; expect(faults(own)).toEqual([]); expect(d.at).toBeCloseTo(16.34, 1); expect(d.y).toBe(192.7);
    const t = turnOf(f) * Math.PI / 180; for (const q of dress(own).pieces.flatMap((p) => p.hung)) { const x = (q.at[0] - f.left[0]) * Math.cos(t) - (q.at[2] - f.left[1]) * Math.sin(t), out = (q.at[0] - f.left[0]) * Math.sin(t) + (q.at[2] - f.left[1]) * Math.cos(t); if (Math.abs(out) < .3 && q.part !== 'wire') expect(Math.abs(x - d.at)).toBeGreaterThan(3.4); }
  });
  it('leads up to it from the ground of the terrace, outside the free way at its foot', () => {
    const b = new Block(); theatreOf(withTheatre(plan))(b); const at = b.walls.build().attributes.position!; let low = Infinity; for (let i = 0; i < at.count; i++) low = Math.min(low, at.getY(i)); expect(low).toBeCloseTo(191.9, 1); expect(b.walls.lamps.length).toBeGreaterThan(3);
    for (let i = 0; i < at.count; i++) if (at.getY(i) < 193) { const q = onWay(plan.way, at.getX(i), at.getZ(i)); expect(q.off - q.free / 2).toBeGreaterThan(-.7); }
  });
  it('has a railing on the kerbs of its first two decks, or one walks off the edge there', () => {
    // from the deck's middle straight out to the gorge, every half metre from s 20 to 29
    const hit = (p: StreetPlan, s: number): boolean => { const a = spot(s, 8), b = spot(s, 13); return p.fronts.some((f) => { if (f.kind !== 'rail') return false; const [lx, lz] = f.left, ex = f.right[0] - lx, ez = f.right[1] - lz, dx = b[0] - a[0], dz = b[2] - a[2], d = dx * ez - dz * ex, t = ((lx - a[0]) * ez - (lz - a[2]) * ex) / d, u = ((lx - a[0]) * dz - (lz - a[2]) * dx) / d; return t >= 0 && t <= 1 && u >= 0 && u <= 1; }); };
    for (let s = 20; s <= 29; s += .5) { expect(hit(withTheatre(plan), s), `an open edge at ${s} m`).toBe(true); expect(hit(plan, s)).toBe(false); }
  });
  it('has no open edge anywhere on the side of the gorge', () => {
    const shut = (p: StreetPlan): number[] => { const rails = [...p.fronts, ...joinRails(p)].filter((f) => f.kind === 'rail'), open: number[] = []; for (let s = -8; s <= 29; s += .25) { const a = spot(s, 2.6 + Math.max(0, s) * .16), b = spot(s, 13), dx = b[0] - a[0], dz = b[2] - a[2]; if (!rails.some((f) => { const [lx, lz] = f.left, ex = f.right[0] - lx, ez = f.right[1] - lz, d = dx * ez - dz * ex, t = ((lx - a[0]) * ez - (lz - a[2]) * ex) / d, u = ((lx - a[0]) * dz - (lz - a[2]) * dx) / d; return t >= 0 && t <= 1 && u >= -.03 && u <= 1.03; })) open.push(s); } return open; };
    expect(shut(withTheatre(real))).toEqual([]); expect(shut(real).length).toBeGreaterThan(20); expect(faults(withTheatre(real))).toEqual([]);
  });
  it('paves nothing past a railing, and the old point past it would be told', () => {
    // (s along the theatre's wall, q out from it)
    const at_ = (x: number, z: number): [number, number] => { const dx = x - ALONG.at[0], dz = z - ALONG.at[1]; return [dx * ALONG.u[0] + dz * ALONG.u[1], dx * ALONG.out[0] + dz * ALONG.out[1]]; };
    const own = withTheatre(real), rails = own.fronts.filter((f) => f.kind === 'rail').map((f) => ({ a: at_(...f.left), b: at_(...f.right) }));
    let where = '';
    /** metres that a triangle's edges reach out past the outer railing, at the worst place */
    const past = (g: THREE.BufferGeometry): number => { const p = g.attributes.position!, i = g.index!; let worst = 0; where = ''; for (let k = 0; k < i.count; k += 3) for (const [m, n] of [[0, 1], [1, 2], [2, 0]] as const) { const A = at_(p.getX(i.getX(k + m)), p.getZ(i.getX(k + m))), B = at_(p.getX(i.getX(k + n)), p.getZ(i.getX(k + n))), steps = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / .1) + 1; for (let j = 0; j <= steps; j++) { const s = A[0] + (B[0] - A[0]) * j / steps, q = A[1] + (B[1] - A[1]) * j / steps; for (const r of rails) { const long = Math.abs(r.b[0] - r.a[0]); if (long < 1 || r.a[1] < 4.8) continue; const u = (s - r.a[0]) / (r.b[0] - r.a[0]); if (u > .06 && u < .94) { const o = q - (r.a[1] + (r.b[1] - r.a[1]) * u); if (o > worst) { worst = o; where = `${o.toFixed(2)} m past at s ${s.toFixed(1)} q ${q.toFixed(1)}`; } } } } } return worst; };
    const now = past(streetLook(own).look.wet.build()); expect(now, where).toBeLessThan(.2);
    const old = new Shape(), c = (s: number, q: number): [number, number, number] => spot(s, q); old.quad(c(6.87, 6.7), c(15.1, 10), c(15.1, 1), c(6.87, 0), { scan: 'paving-slabs' }); expect(past(old.build())).toBeGreaterThan(.4);
  });
  it('leaves every other street alone', () => { const other = { ...plan, id: 'another' }; expect(withTheatre(other)).toBe(other); const b = new Block(); theatreOf(other)(b); expect(b.triangles).toBe(0); });
});
