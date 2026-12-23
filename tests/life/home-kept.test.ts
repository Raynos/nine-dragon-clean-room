// What stands in his room, by what his save says.
import { expect, it } from 'vitest';
import { keptOf, medalsOf, shelved } from '../../src/life/home-kept';
import { hiddenAll } from '../../src/life/hidden-all';
import { BOARDS, SHELF } from '../../src/rooms/spots';

it('knows a find from a view, and the best medal of each race', () => {
  expect(keptOf(['a.b', 'a.view-c', 'odd'])).toEqual([{ place: 'a', id: 'b', view: false }, { place: 'a', id: 'c', view: true }]);
  expect(medalsOf({ 'one.bronze': 1, 'one.silver': 1, 'two.bronze': 3, one: 2 })).toEqual([{ race: 'one', medal: 'silver' }, { race: 'two', medal: 'bronze' }]);
});
it('puts things on the boards without one in another, and nothing over a round one', () => {
  const boards = BOARDS, long = SHELF.z1 - SHELF.z0 - 0.08, all = Array.from({ length: 60 }, (_, i) => ({ size: [0.4 + (i % 4) * 0.1, i % 9 === 0 ? 0.61 : 0.2 + (i % 3) * 0.1, 0.4] as const, flat: i % 2 === 0 })), out = shelved(all.map((t) => ({ ...t, size: [...t.size] })), boards, long);
  expect(out.length).toBeGreaterThan(20); expect(new Set(out.map((q) => q.n)).size).toBe(out.length);
  for (const [i, a] of out.entries()) { const A = all[a.n]!; expect(a.along - A.size[0] / 2).toBeGreaterThan(-0.05); expect(a.along + A.size[0] / 2).toBeLessThan(long + 0.05); for (const b of out.slice(i + 1)) { const B = all[b.n]!; expect(Math.abs(a.along - b.along) < (A.size[0] + B.size[0]) / 2 - 1e-6 && a.y < b.y + B.size[1] - 1e-6 && b.y < a.y + A.size[1] - 1e-6).toBe(false); } }
});
it('knows the finds of the whole city by the names the save has', async () => {
  const all = await hiddenAll(); expect(all.places.size).toBeGreaterThan(4); for (const [name, h] of all.hidden) expect(name.endsWith(`.${h.id}`)).toBe(true); expect(all.races.size).toBeGreaterThan(0);
});
