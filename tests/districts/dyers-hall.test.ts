// The Dyers' Hall under the Night Market: down the stair and through all of it, up the scaffold to the catwalk, and nobody stands in a vat or in the air.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { people } from '../../src/districts/dyers-hall/people';
import { CLIMB, HALL, STAIR, UPPER, Y, solids } from '../../src/districts/dyers-hall/plan';
import { GAP } from '../../src/districts/dyers-hall/stands';
import { zone } from '../../src/districts/dyers-hall/zone';
import { STALLS } from '../../src/night/life';
import { Hands } from '../move/hands';

/** the city's own row of columns by the south wall */ const row: Solid[] = [-19, -9, 1, 11, 21].map((x) => ({ tone: 'wall', x, y: Y + 7, z: 144, hx: 0.6, hy: 7, hz: 0.6 }));
const above: Solid = { tone: 'floor', x: 26, y: UPPER - 0.5, z: 98.7, hx: 6.2, hy: 0.5, hz: 4 };
const place = async (x: number, y: number, z: number): Promise<Hands> => new Hands(new Place(await Physics.create(), { solids: [above, ...row, ...solids()], anchors: [], updrafts: [], labels: [], spawn: { x, y, z } }), { x, y, z });
const runs = (h: Hands, to: readonly (readonly [number, number])[], secs = 25): number => { let d = 9; for (const [x, z] of to) { h.run(secs, () => { const p = h.hero.pos; d = Math.hypot(x - p.x, z - p.z); const k = Math.max(d, 0.01); h.stick((x - p.x) / k, (z - p.z) / k); return d < 0.35; }); if (d > 0.4) break; } h.stick(0, 0); return d; };
it('down the stair, through the hall to all its sides, and up again', async () => {
  const h = await place(28, UPPER + 0.1, 98.7); expect(runs(h, [[34.3, 98.7], [34.3, STAIR.to + 1.6], [30, 127.1]])).toBeLessThan(0.4); expect(h.hero.pos.y).toBeCloseTo(Y, 1);
  expect(runs(h, [[13, 126.4], [-10.4, 126], [-20.8, 123], [-20.8, 97.4], [4, 97.6], [28, 99], [28, 127.1], [28, 140], [18, 142.2], [-16, 142.2], [-23.4, 140], [-23.4, 125.6], [-10.4, 126], [13, 126.4], [30, 127.1]])).toBeLessThan(0.4); expect(runs(h, [[34.3, STAIR.to + 1.6], [34.3, 98.7], [28, 98.7]])).toBeLessThan(0.4); expect(h.hero.pos.y).toBeCloseTo(UPPER, 1);
});
it('nobody stands in a thing or off the floor', () => {
  const walls = solids().filter((q) => q.tone === 'wall' && !q.rot); for (const p of [...people.stands, ...people.rounds!.flatMap((r) => r.along.map((q) => ({ id: r.id, at: q }))), ...zone.camps.flatMap((k) => k.bands.flat().map((f) => ({ id: k.id, at: f.at }))), ...Object.entries(zone.spots!).filter(([id]) => !id.endsWith('-keeper')).map(([id, m]) => ({ id, at: m.at }))]) {
    const { x, y, z } = p.at; expect(walls.filter((q) => Math.abs(x - q.x) < q.hx + 0.2 && Math.abs(z - q.z) < q.hz + 0.2 && Math.abs(y + 0.8 - q.y) < q.hy + 0.8).length, p.id).toBe(0); expect(solids().some((q) => q.tone === 'floor' && !q.rot && Math.abs(x - q.x) < q.hx && Math.abs(z - q.z) < q.hz && Math.abs(q.y + q.hy - y) < 0.15), `${p.id} ${x} ${y} ${z}`).toBe(true); expect(x > HALL.x0 && x < STAIR.x1, p.id).toBe(true);
  }
});
it('each deck of the scaffold is one jump over the last', () => { const all = [1.1, ...CLIMB.map((c) => c[2]), 9.35]; all.slice(1).forEach((y, i) => { expect(y - all[i]!).toBeLessThan(2.5); }); });
it('no stall of the market stands before the gap in its railing', () => { const [a, c] = GAP; for (const [x, z] of STALLS) expect(x > 27 && z + 1.6 > a && z - 1.6 < c, `${x}, ${z}`).toBe(false); });
