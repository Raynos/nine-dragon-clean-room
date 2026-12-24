// The stair from the market's square up to the walk round the New Tower: whoever runs up it comes out on the walk, whoever runs down it on the square, and nothing stands in the way.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { solids as walk } from '../../src/districts/letter-walk/plan';
import { people } from '../../src/districts/tower-stair/people';
import { FOOT, HIGH, LOW, MID, TERRACES, TOP, high, levelOf, solids, type Terrace } from '../../src/districts/tower-stair/plan';
import { STANDS } from '../../src/districts/tower-stair/stands';
import { zone } from '../../src/districts/tower-stair/zone';
import { Hands } from '../move/hands';

const square: Solid = { tone: 'floor', x: 50, y: LOW - 0.5, z: 74, hx: 10, hy: 0.5, hz: 9 };
const place = async (x: number, y: number, z: number): Promise<Hands> => new Hands(new Place(await Physics.create(), { solids: [square, ...solids(), ...walk()], anchors: [], updrafts: [], labels: [], spawn: { x, y, z } }), { x, y, z });
/** runs there with the stick; how far off it he ends (m) */
function runs(h: Hands, to: readonly (readonly [number, number])[], secs = 30): number { let d = 9; for (const [x, z] of to) { h.run(secs, () => { const p = h.hero.pos; d = Math.hypot(x - p.x, z - p.z); const k = Math.max(d, 0.01); h.stick((x - p.x) / k, (z - p.z) / k); return d < 0.35; }); } h.stick(0, 0); return d; }
it.runIf(STANDS)('up from the square to the letter walk, and down again', async () => {
  const h = await place(55, LOW + 0.1, 78.6); expect(runs(h, [[62, 78.6], [MID, 80.5], [MID, TOP.z0 + 1], [MID, 134.2], [72.5, 134]])).toBeLessThan(0.4); expect(h.hero.pos.y).toBeCloseTo(HIGH, 1); expect(runs(h, [[MID, 134.2], [MID, 80.5], [62, 78.6], [54, 78.6]])).toBeLessThan(0.4); expect(h.hero.pos.y).toBeCloseTo(LOW, 1);
});
it('from each landing on to its terrace, and to everything on it', async () => {
  for (const t of Object.keys(TERRACES) as Terrace[]) { const { on, side, x0, x1, z0, z1 } = TERRACES[t], y = levelOf(t), z = FOOT.z1 + on * 13.4 - 2, h = await place(MID, y + 0.1, z), inn = side < 0 ? x1 - 1.4 : x0 + 1.4; expect(runs(h, [[inn, z], [inn, (z0 + z1) / 2], [(x0 + x1) / 2 + side * -1.2, (z0 + z1) / 2]], 12), t).toBeLessThan(0.4); expect(h.hero.pos.y, t).toBeCloseTo(y, 1); }
});
it('nobody stands in a thing or in the air', () => {
  const all = solids(), walls = all.filter((q) => q.tone === 'wall' && !q.rot); for (const p of [...people.stands.map((s) => ({ id: s.id, seat: !!s.seat, ...s.at })), ...people.rounds!.flatMap((r) => r.along.map((q) => ({ id: r.id, seat: false, ...q }))), ...zone.camps[0]!.bands.flat().map((f) => ({ id: 'gang', seat: false, ...f.at }))]) {
    expect(walls.filter((q) => Math.abs(p.x - q.x) < q.hx + 0.2 && Math.abs(p.z - q.z) < q.hz + 0.2 && Math.abs(p.y + 0.8 - q.y) < q.hy + 0.8).length, p.id).toBe(0); const on = Object.entries(TERRACES).some(([t, b]) => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && Math.abs(levelOf(t as Terrace) - p.y) < 0.2); expect(on || Math.abs(high(p.z) - p.y) < 0.2, `${p.id} ${p.x} ${p.y} ${p.z}`).toBe(true);
  }
});
