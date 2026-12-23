import { describe, expect, it } from 'vitest';
import { card } from '../../src/districts/white-wards/card';
import { people } from '../../src/districts/white-wards/people';
import { shapes } from '../../src/districts/white-wards/shapes';
import { floorOf, on, toCity } from '../../src/districts/white-wards/where';
import { zone } from '../../src/districts/white-wards/zone';
import { cut } from '../../src/zone/city/shapes';

const made = shapes({ phone: false }), { solids } = made.ground, half = (y: number, w: number): number => 2 * Math.atan2(y, w);
/** is there something solid of ours within `r` of a man of 1.75 m standing there? (An unseen edge over a rail holds him alone, and nobody else) */
const hit = (x: number, y: number, z: number, r = 0.3): boolean => solids.some((b) => { if (b.edge) return false; const a = b.rot ? half(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(u) < b.hx + r && Math.abs(v) < b.hz + r && y + 0.25 < b.y + b.hy && y + 1.75 > b.y - b.hy; });

describe('White Wards', () => {
  it('costs no more than a district may', () => {
    const all = Object.entries(made.look.shapes).map(([n, s]) => [n, Math.round(s.triangles)] as const), sum = all.reduce((n, [, t]) => n + t, 0) + (made.look.cloth?.triangles ?? 0); console.log(all.map((q) => q.join(' ')).join(', '), 'cloth', made.look.cloth?.triangles, 'lamps', made.lamps.length, 'light', made.solids.length, 'solids', solids.length);
    expect(sum).toBeLessThan(900_000); expect(made.lamps.length).toBeLessThan(140);
  });
  it('leaves everybody room at its spots, and his feet on the floor', () => {
    for (const [name, { at }] of [...Object.entries(card.spots), ...Object.entries(zone.spots!), ...zone.finds!.hidden.map((h) => [h.id, h.on as { at: { x: number; y: number; z: number } }] as const)]) expect(hit(at.x, at.y - 331, at.z + 140), name).toBe(false);
  });
  it('has nobody standing in a wall, nor one of the gang', () => {
    for (const s of people.stands) if (s.seat === undefined) expect(hit(s.at.x, s.at.y - 331, s.at.z + 140, 0.2), s.id).toBe(false);
    for (const f of zone.camps.flatMap((c) => c.bands.flat())) expect(hit(f.at.x, f.at.y - 331, f.at.z + 140, 0.35), String(f.own?.id)).toBe(false);
    for (const r of people.rounds) for (const [i, p] of r.along.entries()) expect(hit(p.x, p.y - 331, p.z + 140, 0.25), `${r.id} ${i}`).toBe(false);
  });
  it('gives whoever arrives a free view: nobody stands or goes within 4 m of the stop', () => {
    const o = card.spots.travel!.at, off = (p: { x: number; z: number }): number => Math.hypot(p.x - o.x, p.z - o.z); for (const s of people.stands) if (Math.abs(s.at.y - o.y) < 5) expect(off(s.at), s.id).toBeGreaterThan(4);
    for (const { id, along } of people.rounds) for (const [i, p] of along.entries()) { const q = along[i + 1]; if (q) for (let k = 0; k <= 10; k++) { const at = { x: p.x + ((q.x - p.x) * k) / 10, z: p.z + ((q.z - p.z) * k) / 10 }; if (Math.abs(p.y - o.y) < 5) expect(off(at), `${id} ${i}`).toBeGreaterThan(4); } }
  });
  it('has the walk free from the bridge in the west up to the white door, and a rail along the hollow', () => {
    for (let bay = -12; bay < 13; bay++) for (const x of [-2, -1, 0, 1, 2]) { const p = on(bay, x, 0, 2.6); expect(hit(p[0], p[1], p[2]), `bay ${bay} at ${x}`).toBe(false); }
    for (let bay = -12; bay <= 13; bay++) for (const x of [-3, -1.5, 0]) { const p = on(bay, x, 0, 4.35); expect(hit(p[0], p[1], p[2], 0.05), `rail ${bay} at ${x}`).toBe(true); }
  });
  it('holds him over the whole rail: the unseen edge of each bay crosses the next one, with no gap to slide through', () => {
    const lines = solids.filter((b) => 'edge' in b && b.edge).map((b) => { const c = 1 - 2 * b.rot!.y ** 2, s = 2 * b.rot!.y * b.rot!.w; return [[b.x - c * b.hx, b.z + s * b.hx], [b.x + c * b.hx, b.z - s * b.hx]] as const; }); expect(lines.length).toBe(47);
    const side = (a: readonly number[], b: readonly number[], p: readonly number[]): number => (b[0]! - a[0]!) * (p[1]! - a[1]!) - (b[1]! - a[1]!) * (p[0]! - a[0]!);
    for (let i = 1; i < lines.length; i++) { const [a, b] = lines[i - 1]!, [c, d] = lines[i]!; expect(side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0, `edge ${i - 1} and the next`).toBe(true); }
  });
  it('lets the bridge watch walk all its round through nothing solid, far enough from where he gets up', () => {
    const den = zone.camps.find((c) => c.walks)!, { by } = den.walks!, { min, max } = den.box, up = card.spots.rise!.at; for (const f of den.bands.flat()) for (let k = 0; k <= 24; k++) {
      const x = f.at.x + (by.x * k) / 24, z = f.at.z + (by.z * k) / 24, what = f.own?.id + ' after ' + k; expect(hit(x, f.at.y - 331, z + 140, 0.35), what).toBe(false);
      expect(x > min.x + 1 && x < max.x - 1 && z > min.z + 1 && z < max.z - 1, what).toBe(true); expect(Math.hypot(x - up.x, z - up.z)).toBeGreaterThan(15);
    }
  });
  it('gives its gang a floor of its own, for the city\'s ways end before the yard', () => {
    for (const c of zone.camps) { expect(c.roof, c.id).toBeDefined(); const { min, max } = c.roof!; for (const f of c.bands.flat()) for (const k of ['x', 'y', 'z'] as const) { expect(f.at[k]).toBeGreaterThan(min[k]); expect(f.at[k]).toBeLessThan(max[k]); } }
  });
  it('has what glows on its own front, and nothing in the middle of the hollow', () => {
    for (const name of ['wards-air', 'wards-cold', 'wards-tooth', 'wards-eye', 'wards-foot']) { const all = cut(made.look.shapes[name]!, 200); expect(all.length, name).toBeGreaterThan(0); for (const g of all) { const p = g.getAttribute('position')!; for (let i = 0; i < p.count; i += 7) expect(Math.hypot(p.getX(i), p.getZ(i)), name).toBeGreaterThan(16); } }
  });
  it('gives mission 14 the first street alone', () => {
    const one = shapes({ phone: false, first: true }); expect(one.lamps.length).toBeLessThan(made.lamps.length); expect(one.ground.solids.length).toBeLessThan(solids.length);
    expect(Object.keys(one.look.shapes)).toEqual(Object.keys(made.look.shapes)); expect(one.look.shapes['wards-rooms']!.triangles).toBeLessThan(made.look.shapes['wards-rooms']!.triangles);
  });
  it('is measured in the city it stands in', () => { expect(floorOf(-1)).toBeCloseTo(0.04); expect(toCity(on(6, 0, 0, 0)).y).toBeCloseTo(337.75, 1); });
});
