// The New Tower's foot: its things keep the way free, it stays within what a district may cost, and it hides only what hangs on the tower.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/new-tower/card';
import { solids } from '../../src/districts/new-tower/foot';
import { makSolids } from '../../src/districts/new-tower/mak';
import { load } from '../../src/districts/new-tower/look';
import { people } from '../../src/districts/new-tower/people';
import { BRIDGE, OUT, RAILS, TOWER } from '../../src/districts/new-tower/plan';
import { CARDS, type Card } from '../../src/zone/city/district';

test('the bridge stays free from its middle to 3 m on both sides, and no spot stands in a solid thing', () => {
  const mid = (BRIDGE.z[0] + BRIDGE.z[1]) / 2; for (const q of solids(false)) if (q.x > 51 && q.x < 73 && q.y > 250) expect(Math.abs(q.z - mid) - q.hz).toBeGreaterThan(3);
  for (const [name, { at }] of Object.entries(card.spots)) expect(solids(true).some((q) => !q.rot && q.y > 250 && Math.abs(at.x - q.x) < q.hx + .4 && Math.abs(at.z - q.z) < q.hz + .4), name).toBe(false);
});
test('what it hides is hung on the tower: none of its boxes could hold a wall of the tower, or reaches down into the gate', () => { for (const { min, max } of card.covers!) { expect(max.x - min.x).toBeLessThan(21); expect(min.y).toBeGreaterThan(BRIDGE.x.length + 250); expect(max.x).toBeLessThan(TOWER.x + TOWER.outer + 8.1); } });
test('it costs no more than 70,000 triangles and 24 lamps', async () => { const { look, lamps } = await load(), n = look!.shapes['new-tower']!.triangles + look!.wet!.triangles; console.log(n, 'triangles,', lamps!.length, 'lamps'); expect(n).toBeLessThan(70_000); expect(lamps!.length).toBeLessThanOrEqual(24); });
test('shut, nobody gets past a gate or in under the tower anywhere round its foot; open, both passages are free', () => {
  // along a circle just inside the outer wall: every place is a foot, a window or a gate. The east gate is the west one after half a turn, .7 m further out: Mak's room is behind it
  const holds = (shut: boolean, x: number, z: number): boolean => solids(shut).some((q) => { const t = 2 * Math.atan2(q.rot?.y ?? 0, q.rot?.w ?? 1), dx = x - q.x, dz = z - q.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < q.hx + .3 && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < q.hz + .3; });
  for (let z = 133.7; z < 146.4; z += .1) { expect(holds(true, 76.6, z), `z ${z}`).toBe(true); expect(holds(false, 76.6, z), `z ${z}`).toBe(false); expect(holds(true, 164.25, z), `east, z ${z}`).toBe(true); expect(holds(false, 164.25, z), `east, z ${z}`).toBe(false); }
  for (let n = 0; n < 32; n++) if (![0, 15, 16, 31].includes(n)) for (let u = -2.4; u <= 2.4; u += .2) { const a = (n + .5) * 11.25 * Math.PI / 180, x = 120 + Math.cos(a) * 44.5 - Math.sin(a) * u, z = 140 + Math.sin(a) * 44.5 + Math.cos(a) * u; expect(holds(true, x, z), `bay ${n} at ${u}`).toBe(true); }
});
test('the gate is shut until mission 18 is done, and what he bumps into says the same', async () => {
  const at = async (done: boolean) => { const l = await load({ done: () => done }); return { n: l.look!.shapes['new-tower']!.triangles, stops: l.ground!.solids.some((q) => q.x > 76 && q.x < 77 && q.hx > 6) }; }, shut = await at(false), open = await at(true);
  expect([shut.stops, open.stops]).toEqual([true, false]); expect(shut.n).not.toBe(open.n); expect((await load()).ground!.solids.length).toBe(solids(true, true).length + makSolids().length + 1); expect(card.ways!.find((w) => w.until === 'm18')!.to).toBe(card.id);
});
test('the way out on to the ledge is closed by a rail until the walk round the foot is open, and then he fits through', () => {
  const free = (walk: boolean): boolean => [OUT.x[0] + .4, (OUT.x[0] + OUT.x[1]) / 2, OUT.x[1] - .4].every((x) => solids(true, walk).every((q) => q.y < 250 || q.rot && Math.abs(Math.abs(2 * Math.atan2(q.rot.y ?? 0, q.rot.w ?? 1)) % Math.PI) > .01 || Math.abs(x - q.x) > q.hx + .3 || Math.abs(OUT.z - q.z) > q.hz + .3));
  expect([free(false), free(true)]).toEqual([false, true]);
});
test('what is drawn and what he bumps into open together, as the game loads them', async () => {
  const walk = { id: 'tower-walk', open: undefined as true | undefined } as unknown as Card, cards = CARDS as Card[], at = cards.findIndex((c) => c.id === walk.id), was = cards[at];
  const built = async (open: boolean): Promise<[number, boolean]> => { walk.open = open || undefined; const l = await load(); return [l.look!.shapes['new-tower']!.triangles, l.ground!.solids.some((q) => q.y > 250 && Math.abs(q.z - OUT.z) < .01 && Math.abs(q.x - 74.9) < .1)]; };
  if (at < 0) cards.push(walk); else cards[at] = walk; try { const shut = await built(false), open = await built(true); expect([shut[1], open[1]]).toEqual([true, false]); expect(open[0]).toBeLessThan(shut[0]); } finally { if (at < 0) cards.pop(); else cards[at] = was!; }
});
test('he may walk the whole bridge and the slab, up to the gate', () => {
  const inWalk = (x: number, z: number): boolean => card.walk!.some(({ min, max }) => x >= min.x && x <= max.x && z >= min.z && z <= max.z);
  for (let x = BRIDGE.x[0]; x < 76.4; x += .5) for (const z of [139.7, 143.6, 147.5]) expect(inWalk(x, z), `${x} ${z}`).toBe(true); for (let u = -8; u <= 8; u += .5) for (const v of [-3.8, 0, 3.8]) { const a = 31.2 * Math.PI / 180; expect(inWalk(41.95 + Math.cos(a) * u + Math.sin(a) * v, 148.02 - Math.sin(a) * u + Math.cos(a) * v), `${u} ${v}`).toBe(true); }
});
test('the railing has no gap from the ground to the tower, on both sides, and none of it stands in the way', () => {
  for (const line of RAILS) { const [x, z] = line.at(-1)!; expect(Math.hypot(x - TOWER.x, z - TOWER.z)).toBeLessThan(TOWER.outer); for (const [a, b] of line.slice(1).map((q, i) => [line[i]!, q] as const)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(.5); }
  // the middle of his way: along the slab, over the plate's edge, along the bridge to the lock
  for (const [x, z] of [[35.5, 151.8], [38, 150.4], [42, 148], [46, 145.6], [49, 143.9], [52, 143.6], [62, 143.6], [73, 143.6], [75.5, 140]] as const) for (const q of solids(true)) if (q.y > 250) { const t = 2 * Math.atan2(q.rot?.y ?? 0, q.rot?.w ?? 1), dx = x - q.x, dz = z - q.z; expect(Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < q.hx + .4 && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < q.hz + .4, `${x} ${z}`).toBe(false); }
});
test('the people on the bridge stand clear of railings and lamps and out of the middle, and the round is free all the way', () => {
  const free = (x: number, z: number, r: number): boolean => solids(true).every((q) => { if (q.y < 250) return true; const t = 2 * Math.atan2(q.rot?.y ?? 0, q.rot?.w ?? 1), dx = x - q.x, dz = z - q.z, u = Math.max(0, Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) - q.hx), v = Math.max(0, Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) - q.hz); return Math.hypot(u, v) > r; });
  for (const { id, at } of people.stands) { expect(free(at.x, at.z, .22), id).toBe(true); expect(Math.abs(at.z - 143.59) < .9, id).toBe(false); }
  for (const { id, along } of people.rounds) along.slice(1).forEach((b, i) => { const a = along[i]!; for (let k = 0; k <= 20; k++) expect(free(a.x + (b.x - a.x) * k / 20, a.z + (b.z - a.z) * k / 20, .22), `${id} ${i} ${k}`).toBe(true); });
});
