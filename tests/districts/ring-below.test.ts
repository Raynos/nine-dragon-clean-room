// The three turns below the clinic: every bay is a house or a room, nothing stands on the level or on the steps, and nothing holds him that is not drawn.
import { expect, it } from 'vitest';
import { card } from '../../src/districts/ring-below/card';
import { people } from '../../src/districts/ring-below/people';
import { stops } from '../../src/districts/ring-below/put';
import { STANDS } from '../../src/districts/ring-below/rooms';
import { shapes, solids } from '../../src/districts/ring-below/shapes';
import { BAYS, HOUSES, LAST, POLES, ROOMS_AT, floorOf, mark, on, toCity } from '../../src/districts/ring-below/where';
import { zone } from '../../src/districts/ring-below/zone';

it('each of its 64 bays is either a house or an open room', () => {
  expect(BAYS).toHaveLength(64); for (const bay of BAYS) expect([bay in HOUSES, bay in ROOMS_AT].filter(Boolean), String(bay)).toHaveLength(1); for (const [bay, x] of POLES) expect(ROOMS_AT[bay] === 'salon' ? x < -2 : HOUSES[bay]?.[2] === 'barber', String(bay)).toBe(true);
});
it('it goes down 70 m, five steps a bay, and ends where the lower half begins', () => { expect(mark(-12, 0, 2, 0).at.y - toCity(on(LAST, 0, 0, 2)).y).toBeGreaterThan(70); expect(floorOf(-25) - floorOf(-26)).toBeCloseTo(23 / 24); expect(card.ways!.map((w) => w.to)).toEqual(['white-wards', 'ring-foot']); });
it('nothing stands in the middle of the walk, and he gets past the counters into every room', () => {
  for (const q of stops()) { const [, , z] = q.at, d = Math.max(q.half[0], q.half[2]); expect(z + (z > 0 ? Math.min(q.half[0], q.half[2]) : 0), `${q.bay} at ${z}`).toBeLessThan(1); if (z < 0) expect(z - d, String(q.bay)).toBeGreaterThan(-7); }
  for (const [name, all] of Object.entries(STANDS)) { const front = all.filter((q) => q[4] > -3 || q[3] > -3); for (const [x0, x1] of front) expect(Math.max(x0 + 2.1, 2.1 - x1), name).toBeGreaterThan(.9); }
});
it('every solid is inside the tower and on its own floors', () => { for (const q of solids()) { expect(Math.hypot(q.x, q.z)).toBeLessThan(28); expect(q.y + 331).toBeGreaterThan(246); expect(q.y + 331).toBeLessThan(329); } });
it('they who go up and down walk on the level or on the steps, and everybody has a name of their own', () => { const ids = [...people.stands!, ...people.rounds!].map((q) => q.id); expect(new Set(ids).size).toBe(ids.length); for (const g of people.rounds!) for (const v of g.along) { const r = Math.hypot(v.x, v.z + 140); expect(r).toBeGreaterThan(16.8); expect(r).toBeLessThan(20.8); } });
it('it is no heavier than the plan allows', () => { const s = shapes({ phone: false }), all = Object.values(s.look.shapes).reduce((n, q) => n + q.triangles, 0) + s.look.cloth!.triangles; expect(all).toBeLessThan(300_000); expect(zone.camps).toHaveLength(2); });
