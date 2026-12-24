// The New Tower's foot: its things keep the way free, it stays within what a district may cost, and it hides only what hangs on the tower.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { card } from '../../src/districts/new-tower/card';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { comesOn, isOn } from '../../src/districts/new-tower/glass';
import { LIT, north, ROUND, edges, lit, solids, storeyOf } from '../../src/districts/new-tower/foot';
import { makSolids } from '../../src/districts/new-tower/mak';
import { load } from '../../src/districts/new-tower/look';
import { shapes } from '../../src/districts/new-tower/shapes';
import { people } from '../../src/districts/new-tower/people';
import { BRIDGE, FLOORS, LETTERS, OUT, RAILS, SILL, STOREY, TOWER } from '../../src/districts/new-tower/plan';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { CARDS, type Card } from '../../src/zone/city/district';

test('the bridge stays free from its middle to 3 m on both sides, and no spot stands in a solid thing', () => {
  const mid = (BRIDGE.z[0] + BRIDGE.z[1]) / 2; for (const q of solids(false)) if (q.x > 51 && q.x < 73 && q.y > 250) expect(Math.abs(q.z - mid) - q.hz).toBeGreaterThan(3);
  for (const [name, { at }] of Object.entries(card.spots)) expect(solids(true).some((q) => !q.rot && q.y > 250 && Math.abs(at.x - q.x) < q.hx + .4 && Math.abs(at.z - q.z) < q.hz + .4), name).toBe(false);
});
test('what it hides is hung on the tower: none of its boxes could hold a wall of the tower, or reaches down into the gate', () => { for (const { min, max } of card.covers!) { expect(max.x - min.x).toBeLessThan(21); expect(min.y).toBeGreaterThan(BRIDGE.x.length + 250); expect(max.x).toBeLessThan(TOWER.x + TOWER.outer + 8.1); } });
test('it costs no more than 75,000 triangles and 24 lamps', async () => { const { look, lamps } = await load(), n = look!.shapes['new-tower']!.triangles + look!.shapes['new-tower-gate']!.triangles + look!.wet!.triangles; console.log(n, 'triangles,', lamps!.length, 'lamps'); expect(n).toBeLessThan(/* (with the letter walk open six more slices are near) */ 75_000); expect(lamps!.length).toBeLessThanOrEqual(24); });
test('shut, nobody gets past a gate or in under the tower anywhere round its foot; open, both passages are free', () => {
  // along a circle just inside the outer wall: every place is a foot, a window or a gate. The east gate is the west one after half a turn, .7 m further out: Mak's room is behind it
  const holds = (shut: boolean, x: number, z: number): boolean => solids(shut).some((q) => { const t = 2 * Math.atan2(q.rot?.y ?? 0, q.rot?.w ?? 1), dx = x - q.x, dz = z - q.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < q.hx + .3 && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < q.hz + .3; });
  for (let z = 133.7; z < 146.4; z += .1) { expect(holds(true, 76.6, z), `z ${z}`).toBe(true); expect(holds(false, 76.6, z), `z ${z}`).toBe(false); expect(holds(true, 164.25, z), `east, z ${z}`).toBe(true); expect(holds(false, 164.25, z), `east, z ${z}`).toBe(false); }
  for (let n = 0; n < 32; n++) if (![0, 15, 16, 31, /* (rooms of the letter walk, with walls of their own) */ ...(north() ? LETTERS : [])].includes(n)) for (let u = -2.4; u <= 2.4; u += .2) { const a = (n + .5) * 11.25 * Math.PI / 180, x = 120 + Math.cos(a) * 44.5 - Math.sin(a) * u, z = 140 + Math.sin(a) * 44.5 + Math.cos(a) * u; expect(holds(true, x, z), `bay ${n} at ${u}`).toBe(true); }
});
test('the gate is shut until mission 18 is done, and what he bumps into says the same', async () => {
  const at = async (done: boolean) => { const l = await load({ done: () => done }); return { n: l.look!.shapes['new-tower-gate']!.triangles, stops: l.ground!.solids.some((q) => q.x > 76 && q.x < 77 && q.hx > 6) }; }, shut = await at(false), open = await at(true);
  expect([shut.stops, open.stops]).toEqual([true, false]); expect(shut.n).not.toBe(open.n); expect((await load()).ground!.solids.length).toBe(solids(true, true).length + makSolids().length + 1); expect(card.ways!.find((w) => w.until === 'm18')!.to).toBe(card.id);
});
test('the way out on to the ledge is closed by a rail until the walk round the foot is open, and then he fits through', () => {
  const free = (walk: boolean): boolean => [OUT.x[0] + .4, (OUT.x[0] + OUT.x[1]) / 2, OUT.x[1] - .4].every((x) => solids(true, walk).every((q) => q.y < 250 || q.rot && Math.abs(Math.abs(2 * Math.atan2(q.rot.y ?? 0, q.rot.w ?? 1)) % Math.PI) > .01 || Math.abs(x - q.x) > q.hx + .3 || Math.abs(OUT.z - q.z) > q.hz + .3));
  expect([free(false), free(true)]).toEqual([false, true]);
});
test('what is drawn and what he bumps into open together, as the game loads them', async () => {
  const walk = { id: 'tower-walk', open: undefined as true | undefined } as unknown as Card, cards = CARDS as Card[], at = cards.findIndex((c) => c.id === walk.id), was = cards[at];
  const built = async (open: boolean): Promise<[number, boolean]> => { walk.open = open || undefined; const l = await load(); return [shapes({ phone: false }).look.shapes['new-tower']!.triangles, l.ground!.solids.some((q) => q.y > 250 && Math.abs(q.z - OUT.z) < .01 && Math.abs(q.x - 74.9) < .1)]; };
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
test('no leap at a run takes him over a railing, with one jump or two; without the unseen edges it would', async () => {
  const floor: Solid = { x: 60, y: 249.75, z: 143.6, hx: 40, hy: .25, hz: 30, tone: 'floor' }, places: Place[] = []; for (const own of [true, false]) { const p = new Place(await Physics.create(), { solids: [floor, ...solids(true, true).filter((q) => own || !q.edge)], anchors: [], updrafts: [], labels: [], spawn: { x: 60, y: 250, z: 143.6 } }); p.phys.step(); p.phys.refreshQueries(); places.push(p); }
  // (the floor goes on outside the railing here, so that it is the railing alone that is tried: he is over when he comes down behind it)
  const over = (place: Place, g: Solid, twice: boolean, /** in the free city, where nothing unseen holds him: he dashes instead of leaping */ roams = false): boolean => {
    const t = 2 * Math.atan2(g.rot!.y, g.rot!.w), out = [Math.sin(t) * g.edge!, Math.cos(t) * g.edge!] as const, h = new Climber(place, { x: g.x - out[0] * 2.4, y: 250.05, z: g.z - out[1] * 2.4 }, 0), pad = new CodePad(), look = { yaw: Math.atan2(out[0], out[1]) + Math.PI, pitch: 0 }, key = roams ? 'dodge' : 'jump'; h.roams = roams; let far = -9;
    for (let s = 0, n = 0; s < 2.4; s += M.tick, n++) { pad.now += M.tick; if (n > 10) pad.world(out[0], out[1], look); if (n % 60 === 16 || (twice && n % 60 === 34)) pad.press(key); else if (n % 5 === 0) pad.release(key); h.tick(pad, look); place.phys.step(); far = Math.max(far, (h.pos.x - g.x) * out[0] + (h.pos.z - g.z) * out[1]); }
    return far > .3;
  }, went = (place: Place, roams = false): string[] => edges(true).filter((g) => g.hx > 1).flatMap((g) => [false, true].filter((twice) => over(place, g, twice, roams)).map((twice) => `${g.x.toFixed(1)}, ${g.z.toFixed(1)}${twice ? ', twice' : ''}`));
  expect(went(places[0]!)).toEqual([]); expect(went(places[0]!, true), 'roaming, on foot').toEqual([]); expect(went(places[1]!).length).toBeGreaterThan(3);
  // (and each looks the way of the drop: off the bridge's middle line, off the slab's, out of the gate's platform)
  for (const g of edges(false)) { const t = 2 * Math.atan2(g.rot!.y, g.rot!.w), nx = Math.sin(t) * g.edge!, nz = Math.cos(t) * g.edge!, z = g.x < 49 ? 148.02 - Math.tan(31.2 * Math.PI / 180) * (g.x - 41.95) : 143.6; expect(g.x > 74 && g.z < 139 ? -nx - nz * .01 : nz * Math.sign(g.z - z), `${g.x.toFixed(1)} ${g.z.toFixed(1)}`).toBeGreaterThan(0); }
}, 60_000);
test('for a mission the tower goes black but for one floor, which moves up by one storey for each number; on other evenings neither is drawn', async () => {
  const { look } = await load(), [night, floor, ...above] = look!.movers!.slice(-2 - FLOORS + ROUND), m = new THREE.Matrix4(), size = (s: typeof night): number => { s!.at(0, m); return m.elements[0]!; }, high = (): number => { floor!.at(0, m); return m.elements[13]!; };
  expect([size(night), size(floor)]).toEqual([0, 0]); lit(null); expect([size(night), size(floor)]).toEqual([1, 0]);
  lit(31); expect([size(night), size(floor)]).toEqual([1, 1]); const a = high(); lit(32); expect(high() - a).toBeCloseTo(STOREY, 5);
  // higher than the lowest part of the ring stands, a floor has a shape of its own: only where the tower is that high
  lit(61); expect(size(floor)).toBe(0); expect(above.map((a) => size(a)).filter(Boolean)).toHaveLength(1); expect(above[storeyOf(61) - ROUND]!.shape.triangles).toBeGreaterThan(0); expect(above[storeyOf(61) - ROUND]!.shape.triangles).toBeLessThan(floor!.shape.triangles);
  // floor 40 lies at the landing's own height, y 369.85
  lit(40); expect(SILL[1] + storeyOf(40) * STOREY).toBeCloseTo(369.85, 0); lit(); expect([size(night), size(floor)]).toEqual([0, 0]);
});
test('its windows are dark by day, light up floor by floor towards evening, and those over the last lit floor never do', () => {
  const lit = (clock: number): number => Array.from({ length: FLOORS }, (_, f) => f).filter((f) => isOn(f, clock)).length;
  expect([lit(9), lit(12), lit(16.5)]).toEqual([0, 0, 0]); expect(lit(18)).toBeGreaterThan(3); expect(lit(18.64)).toBeGreaterThan(lit(18)); expect(lit(18.64)).toBeLessThan(LIT); expect(lit(20.5)).toBe(LIT); expect(lit(3)).toBe(LIT);
  // never many at once
  const times = Array.from({ length: LIT }, (_, f) => comesOn(f)!).sort((a, b) => a - b); for (let i = 0; i + 4 < times.length; i++) if (times[i]! > times[0]! && times[i + 4]! < times.at(-1)!) expect(times[i + 4]! - times[i]!).toBeGreaterThan(.02);
  expect(comesOn(LIT)).toBeNull();
});
