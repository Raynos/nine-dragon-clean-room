// The street over the white door and the one on the tower's crown: a free way from the gate to the last bay, floor under all of it, nobody in a wall, rails without a gap, the climb, and mission 14's picture left alone.
import { describe, expect, it } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/ring-above/card';
import { people } from '../../src/districts/ring-above/people';
import { shapes, solids } from '../../src/districts/ring-above/shapes';
import { AT, CRATES, CROWN, FOOT, H, STILTS, STREET, TOP, floorOf, half, on, outOf } from '../../src/districts/ring-above/where';
import { zone } from '../../src/districts/ring-above/zone';
import { RAIL } from '../../src/districts/white-wards/tower';
import { AT as TOWER } from '../../src/districts/white-wards/where';
import { ROOF } from '../../src/one/m14/ring';
import { CARDS, whose } from '../../src/zone/city/district';
import { groundOf } from '../../src/zone/city/territory';

const every = solids(), /** the slopes through the steps under the houses: tried by the walk */ all = every.filter((b) => !b.rot?.x && !b.rot?.z), yaw = (b: Solid): number => (b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0);
const over = (b: Solid, x: number, z: number, r = 0): boolean => { const a = yaw(b), dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < b.hx + r && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < b.hz + r; };
/** something of ours is in his way there, higher than a step */
const hit = (x: number, y: number, z: number, r = .3): Solid | undefined => all.find((b) => over(b, x, z, r) && b.y + b.hy > y + .32 && b.y - b.hy < y + 1.75);
/** the highest floor of ours under him, over `y` - 1.2 */
const under = (x: number, y: number, z: number): number => Math.max(-99, ...all.filter((b) => over(b, x, z) && b.y + b.hy < y + .4 && b.y + b.hy > y - 1.2).map((b) => b.y + b.hy));
const at = (p: { x: number; y: number; z: number }): [number, number, number] => [p.x - AT.x, p.y - AT.y, p.z - AT.z];

describe('the street over the white door', () => {
  it('costs no more than a part may', () => { const { look, lamps } = shapes({ phone: false }), n = [...Object.values(look.shapes), look.cloth, look.goods, look.green].map((s) => s?.triangles ?? 0); console.log('triangles', n.map(Math.round).join(' '), 'lamps', lamps.length, 'solids', every.length); expect(n.reduce((a, b) => a + b)).toBeLessThan(400_000); expect(lamps.length).toBeLessThan(150); });
  it('is free from the gate up to the landing', () => { for (const bay of STREET) for (const x of bay === 23 ? [-2.4, -1.2, 0] : [-2.4, -1.2, 0, 1.2, 2.3]) { const p = on(bay, x, x > 1 ? .5 : 0, 2.6); expect(hit(...p)?.y, `bay ${bay} at ${x}`).toBeUndefined(); } });
  it('has boards under every step on the crown, and a way 1.8 m wide and more to the last bay', () => {
    for (const bay of CROWN) for (let x = -half(-9.6) + .1; x < half(-9.6); x += .4) for (const z of [-9.1, -9.6, -10.2]) {
      if (STILTS[bay] && x > 1.4) continue; const [px, py, pz] = on(bay, x, H, z), y = under(px, py + (x > 1.5 ? .7 : 0), pz); expect(y, `floor in bay ${bay} at ${x.toFixed(1)}, ${z}`).toBeGreaterThan(py - .05); if (!(bay === 24 && x < -3.6) && !(bay === TOP && x > 3.3)) expect(hit(px, y, pz, .25)?.y, `bay ${bay} at ${x.toFixed(1)}, ${z}`).toBeUndefined();
    }
  });
  it('goes up over the landing by steps no higher than a hand and a half', () => {
    let y = floorOf(23); for (const [bay, x, z] of [...Array.from({ length: 12 }, (_, i) => [23, .8 + i * .2, 2.4] as const), ...Array.from({ length: 8 }, (_, i) => [24, -1.6 + i * .2, 2.4 - i * .3] as const), ...Array.from({ length: 40 }, (_, i) => [24, 0, 0 - i * .2] as const)]) { const [px, , pz] = on(bay, x, 0, z), to = under(px, y + .3, pz); expect(to, `bay ${bay}, ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(-50); expect(to - y).toBeLessThan(.3); expect(hit(px, to, pz, .25)?.y, `bay ${bay}, ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); y = to; }
    expect(y).toBeCloseTo(floorOf(24) + H, 1);
  });
  it('goes up through the steps under the houses by a slope that ends level with both boards, and leaves him his height there', () => {
    for (const b of every.filter((q) => q.rot?.x || q.rot?.z)) { const { x, y, z, w } = b.rot!, up = 2 * (x * y + z * w), flat = Math.hypot(1 - 2 * (y * y + z * z), 2 * (x * z - y * w)); expect(up * b.hx * 2).toBeCloseTo(23 / 24, 2); expect(flat * b.hx * 2).toBeCloseTo(2.09, 2); const top = b.y + (1 - 2 * (x * x + z * z)) * b.hy, bay = [27, 28, 29, 30, 31, 32, 33].find((q) => Math.abs(floorOf(q) + H + 23 / 48 - top) < .02); expect(bay).toBeDefined(); expect(floorOf(bay!) + FOOT - (floorOf(bay! + 1) + H)).toBeGreaterThan(1.9); }
    expect(every.length - all.length).toBe(7);
  });
  it('has a rail all along both edges, from the landing to the last bay', () => {
    for (const bay of CROWN) for (let k = -.97; k <= .97; k += .05) { const o = outOf(bay) + .1, [x, y, z] = on(bay, half(o) * k, H + .7, o); expect(all.some((b) => over(b, x, z, .08) && Math.abs(b.y - y) < b.hy), `outside, bay ${bay} at ${k.toFixed(2)}`).toBe(true); if (bay === 24) continue; const w = half(-5.57) * k, [a, c, d] = bay === 41 && Math.abs(w) < 2.6 ? on(bay, w, H + .7, -8.4) : on(bay, w, H + .7, -5.57); expect(all.some((b) => over(b, a, d, .08) && Math.abs(b.y - c) < b.hy), `inside, bay ${bay} at ${k.toFixed(2)}`).toBe(true); }
    for (const bay of STREET) for (const x of [-3.4, -1.5, .7]) { const [a, c, d] = on(bay, x, .7, RAIL.z); expect(all.some((b) => over(b, a, d, .08) && Math.abs(b.y - c) < b.hy), `street, bay ${bay}`).toBe(true); } expect(all.filter((b) => b.edge)).toHaveLength(1);
  });
  it('leaves everybody room, and his feet on a floor', () => {
    for (const [name, m] of [...Object.entries(card.spots), ...zone.finds!.hidden.map((h) => [h.id, h.on as typeof card.spots.rise] as const)]) { const [x, y, z] = at(m!.at); expect(hit(x, y, z, .28), name).toBeUndefined(); expect(groundOf(m!.at), name).toBe('white-wards'); expect(whose(m!.at, null, CARDS.map((c) => (c.id === card.id ? { ...c, open: true } : c)))?.id, name).toBe('ring-above'); if (y > floorOf(24)) expect(under(x, y, z), name).toBeGreaterThan(y - .3); }
    for (const s of people.stands) if (s.role !== 'sitter') { const [x, y, z] = at(s.at); expect(hit(x, y, z, .2), s.id).toBeUndefined(); }
    for (const f of zone.camps.flatMap((c) => c.bands.flat())) { const [x, y, z] = at(f.at); expect(hit(x, y, z, .35), String(f.own?.id)).toBeUndefined(); }
    for (const { id, along } of people.rounds) for (let i = 1; i < along.length; i++) for (let k = 0; k <= 1; k += .1) { const a = along[i - 1]!, b = along[i]!, [x, y, z] = at({ x: a.x + (b.x - a.x) * k, y: Math.max(a.y, b.y), z: a.z + (b.z - a.z) * k }); expect(hit(x, y, z, .22), `${id} ${i}`).toBeUndefined(); }
  });
  it('has nobody of the street in a gang\'s midst', () => { for (const c of zone.camps) for (const s of people.stands) { const d = Math.hypot(s.at.x - c.mark.x, s.at.z - c.mark.z); expect(d > 5 || Math.abs(s.at.y - c.mark.y) > 4, `${s.id} at ${c.id}`).toBe(true); } });
  it('lets him climb on to the last house by the boxes, each no more than 1.7 m over the one before', () => { let y = 0; for (const [, , top] of CRATES) { expect(top - y).toBeLessThan(1.7); y = top; } expect(floorOf(33) + 4.4 + 4 - (floorOf(34) + H + y)).toBeLessThan(1.7); });
  it('leaves the picture of mission 14 alone: nothing but sky round her and behind her, and no lamp near her', () => {
    expect(floorOf(41) + H).toBeCloseTo(ROOF.top - TOWER.y, 1); const p = on(ROOF.bay, 0, 0, 20.9 - ROOF.r), eye = on(6, -1.4, 1.7, 3.9), top = ROOF.top - TOWER.y;
    for (const up of [1, 1.6, 2.4]) for (const side of [-1.5, 0, 1.5]) for (let k = .2; k < 2.2; k += .005) { const q = on(ROOF.bay, side, 0, 20.9 - ROOF.r), x = eye[0] + (q[0] - eye[0]) * k, z = eye[2] + (q[2] - eye[2]) * k, y = eye[1] + (top + up - eye[1]) * k; expect(all.some((b) => over(b, x, z) && Math.abs(b.y - y) < b.hy), `${up}, ${side} at ${k.toFixed(2)}`).toBe(false); }
    for (const l of shapes({ phone: false }).lamps) if (l.at[1] > floorOf(30)) expect(Math.hypot(l.at[0] - p[0], l.at[1] - top, l.at[2] - p[2])).toBeGreaterThan(9.5);
  });
  it('lies in the cube and ends where the ring ends', () => { expect(card.box.max.y).toBeLessThan(410); expect(AT.y + floorOf(TOP) + H).toBeCloseTo(378.5, 0); });
});
