// Cloud Gardens' first garden: it stays within what a district may cost, its spots are free, and one can walk from the round gate to the tea house and the stair.
import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { card } from '../../src/districts/cloud-gardens/card';
import { settle, whose } from '../../src/zone/city/district';
import { grown, shapes, solidsOf } from '../../src/districts/cloud-gardens/shapes';
import { FLOORS, GARDEN, RILL, TEA, TOP, Y, within } from '../../src/districts/cloud-gardens/where';
import { people } from '../../src/districts/cloud-gardens/people';
import { zone } from '../../src/districts/cloud-gardens/zone';
import { finds } from '../../src/districts/cloud-gardens/finds';
import { AT } from '../../src/districts/cloud-gardens/spout';
import { heard, LINES } from '../../src/districts/cloud-gardens/heard';
import { hum, water } from '../../src/districts/cloud-gardens/sound';
import { inCity } from '../../src/districts/cloud-gardens/last';
import { UPPER } from '../../src/districts/cloud-gardens/stone';
import chart from '../../src/districts/cloud-gardens/chart.json';
import { things } from '../../src/districts/cloud-gardens/things';
import { layLuggage, LUGGAGE, type LuggageName } from '../../src/look/catalogue/luggage';
import { openFinds, type FindsName } from '../../src/look/catalogue/finds';
import { Green } from '../../src/look/green/green';
import { Shape } from '../../src/look/parts/shape';

// the real sets from the disk; only their pictures are blank
vi.mock('../../src/look/pictures', async (real) => ({ ...await real<object>(), pictureAt: async () => new (await import('three/webgpu')).Texture() }));
vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(`${process.cwd()}${url.split('?')[0]!}`))));

const hits = (x: number, z: number, r: number): number => solidsOf().findIndex((b) => b.y + b.hy > Y + .2 && b.y - b.hy < Y + 1.8 && Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r);
test('the first garden costs no more than 270,000 triangles, all of it with bridge, stair and last lawn 515,000, and 40 lamps', () => {
  const { look, lamps } = shapes({ phone: false }), n = { walls: look.shapes['cloud-gardens']!.triangles + look.shapes['red-bridge']!.triangles, wet: look.wet!.triangles, green: grown(new Shape()).triangles }; console.log(n, lamps.length, 'lamps');
  // (its flowers are counted here since they are grown and no longer 72 pieces of the art set, which had 43,000)
  expect(n.walls + n.wet + n.green).toBeLessThan(270000); expect(Object.values(look.shapes).reduce((sum, s) => sum + s!.triangles, 0) + look.wet!.triangles + look.green!.triangles).toBeLessThan(515000); expect(lamps.length).toBeLessThanOrEqual(40);
});
test('every spot in the garden is free, and faces open ground', () => {
  for (const [name, { at }] of Object.entries(card.spots)) if (Math.abs(at.y - Y) < 1) { expect(within(GARDEN, at.x, at.z, -.4), name).toBe(true); expect(hits(at.x, at.z, .4), name).toBe(-1); expect(within(TEA, at.x, at.z, .4), name).toBe(false); }
});
test('the ways from the gate to the tea house and to the foot of the stair are free', () => {
  const ways: readonly (readonly [number, number])[][] = [[[208, -123.8], [225.4, -123.8], [225.4, -127.1]], [[208.4, -123.8], [207.5, -127], [207.5, -129.9]], [[209.6, -142.3], [221.5, -142.1]], [[226.2, -132.6], [228, -140], [234.2, -140.4]]];
  for (const w of ways) for (let i = 0; i + 1 < w.length; i++) for (let t = 0; t <= 1; t += .02) { const x = w[i]![0] + (w[i + 1]![0] - w[i]![0]) * t, z = w[i]![1] + (w[i + 1]![1] - w[i]![1]) * t; expect(hits(x, z, .35), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(-1); }
});
test('people and fighters stand clear of stone, hedges and trees, and those who walk get past', () => {
  for (const { id, at } of people.stands) { expect(hits(at.x, at.z, .22), id).toBe(-1); expect(within(TEA, at.x, at.z, .3), id).toBe(false); }
  for (const c of zone.camps) for (const b of c.bands) for (const f of b) if (f.at.y < 413) expect(hits(f.at.x, f.at.z, .4), `${c.id} ${f.at.x.toFixed(1)}, ${f.at.z.toFixed(1)}`).toBe(-1);
  for (const { id, along } of people.rounds) for (let i = 0; i + 1 < along.length; i++) for (let t = 0; t <= 1; t += .05) { const x = along[i]!.x + (along[i + 1]!.x - along[i]!.x) * t, z = along[i]!.z + (along[i + 1]!.z - along[i]!.z) * t; expect(hits(x, z, .3), `${id} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(-1); }
});
test('one can stand at every find, at the view and at the spout', () => {
  for (const { id, on } of [...finds.views, ...finds.hidden]) if (on && on.at.y < 413) expect(hits(on.at.x, on.at.z, .3), id).toBe(-1);
  expect(hits(AT.x, AT.z, .3), 'spout').toBe(-1);
});
test('the hum of the city is gone on the grass and there on the bridge, and the water is loudest at its spout', () => {
  const at = (x: number, z: number) => ({ x, y: 412.03, z });
  expect(hum(at(217, -133))).toBe(0); expect(hum(at(218, -119))).toBe(0); expect(hum(at(200, -123.77))).toBe(1); expect(hum({ x: 230.6, y: 422, z: -44.2 })).toBe(0); expect(hum({ x: 229.7, y: 421.6, z: -116 })).toBe(1); expect(hum({ x: 227.3, y: 421.6, z: -90 })).toBeLessThan(.8); expect(hum(at(217, -123.77))).toBeGreaterThan(.2); expect(hum(at(217, -123.77))).toBeLessThan(.8);
  expect(water(at(224.6, -125.2))).toBeGreaterThan(water(at(210, -125.2))); expect(water(at(210, -125.2))).toBeGreaterThan(water(at(210, -140)));
});
test('every find can be laid, in a colour that it has, and so can all that stands in the garden', async () => {
  const bags = finds.hidden.filter((h) => h.look in LUGGAGE), set = await openFinds(); expect(bags.length).toBeGreaterThan(0);
  const { triangles } = await layLuggage(bags.map((h) => ({ name: h.look as LuggageName, paint: h.paint, at: [h.on!.at.x, h.on!.at.y, h.on!.at.z] as const }))); expect(triangles).toBeGreaterThan(0);
  for (const h of finds.hidden) if (!(h.look in LUGGAGE)) expect(set.put(new Green(), h.look as FindsName), h.id).toBeGreaterThan(0);
  expect((await things()).length).toBe(6);
});
/** a place of the city in the last lawn's own metres */
const onLawn = ({ x, z }: { x: number; z: number }): [number, number] => { const [ox, oz] = inCity(0, 0), [ax, az] = inCity(1, 0), [bx, bz] = inCity(0, 1); return [(x - ox) * (ax - ox) + (z - oz) * (az - oz), (x - ox) * (bx - ox) + (z - oz) * (bz - oz)]; };
test('there is floor under all of the garden, and under every find', () => {
  // the city's slabs at y 412 and the landing's at 421.6, as they were measured (54ab8281)
  const slabs = [{ x0: 213.8, x1: 235.4, z0: -143.518, z1: -117 }, { x0: 205.925, x1: 213.8, z0: -122.929, z1: -116.309 }, { x0: 205.925, x1: 213.8, z0: -136.129, z1: -129.509 }, { x0: 205.925, x1: 213.8, z0: -129.529, z1: -122.909 }, { x0: 205.925, x1: 213.8, z0: -142.729, z1: -136.109 }], top = { x0: 227.7, x1: 235.9, z0: -122.82, z1: -117.74 };
  for (let x = GARDEN.x0 + .1; x < GARDEN.x1; x += .25) for (let z = GARDEN.z0 + .1; z < GARDEN.z1; z += .25) expect([...slabs, ...FLOORS].some((q) => within(q, x, z)), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
  for (const { id, on } of [...finds.views, ...finds.hidden]) expect(on!.at.y > TOP + .2 ? within({ x0: -17.8, x1: 17.8, z0: -6.2, z1: 5.8 }, ...onLawn(on!.at), -.3) : on!.at.y > TOP - 1 ? within(top, on!.at.x, on!.at.z, -.3) || /* the footbridge's pillar */ Math.hypot(on!.at.x - 227.3, on!.at.z + 90.1) < .9 : within(GARDEN, on!.at.x, on!.at.z, -.3), id).toBe(true);
});
test('the tea seller says how he got in, once a visit and only at the counter', () => {
  const says = heard(0), at = (x: number, z: number, y = 412.03) => ({ x, y, z }); expect(says(at(211.4, -125.4), .1)).toBeNull(); expect(says(at(225.5, -127.1, 395), .1)).toBeNull(); expect(says(at(225.5, -127.1), .1)).toBe(LINES[0]); expect(says(at(225.5, -127.1), .1)).toBeNull(); expect(heard(1)(at(225.5, -127.1), .1)).toBe(LINES[1]);
});
test('once the round gate stands open one can walk through it, and the tea seller says nothing of it', () => {
  const inGate = (all: ReturnType<typeof solidsOf>): number => all.filter((q) => Math.abs(q.x - 206.75) <= q.hx && Math.abs(q.z + 123.77) <= q.hz && q.y - q.hy < 413 && q.hy > .5).length, made = () => shapes({ phone: false }).ground.solids as ReturnType<typeof solidsOf>;
  expect(inGate(made())).toBe(1); settle((id) => id === card.after!.mission); try { expect(inGate(made())).toBe(0); expect(heard(0)({ x: 225.5, y: 412.03, z: -127.1 }, .1)).toBeNull(); } finally { settle(() => false); } expect(inGate(made())).toBe(1);
});
test('every railing up on the landings is solid, and the stair and the footbridge stay open', () => {
  const all = solidsOf(), at = (x: number, z: number, y: number): boolean => all.some((q) => Math.abs(q.x - x) <= q.hx + .2 && Math.abs(q.z - z) <= q.hz + .2 && Math.abs(q.y - y) <= q.hy);
  for (const { from: [a, b], to: [c, d], y } of UPPER) for (let t = 0; t <= 1; t += .1) expect(at(a + (c - a) * t, b + (d - b) * t, y + .5), `${a}, ${b}`).toBe(true);
  expect(at(234.2, -122.6, TOP + .5)).toBe(false); expect(at(229.6, -117.8, TOP + .5)).toBe(false); expect(at(234.2, -131.5, 417.3)).toBe(false);
});
test('the water of the channel lies over the city\'s own slab, between its stone lips', () => {
  expect(RILL.y).toBeGreaterThan(Y + .015); expect(RILL.y).toBeLessThan(Y + .05);
});
test('the red bridge has this district\'s name, and the street under it has not', () => {
  for (const x of [169, 180, 200, 205.8, 212]) expect(whose({ x, y: 412.1, z: -123.8 }, null)?.id, `${x}`).toBe('cloud-gardens'); expect(whose({ x: 180, y: 395.2, z: -123.8 }, 'cloud-gardens')?.id).toBe('kite-roofs');
});
test('he can come in at all: the gate is shut, so the map knows the stop from a mission on', () => {
  expect(Object.keys(chart.known)).toEqual(Object.keys(card.stops ?? {})); for (const name of Object.keys(card.stops ?? {})) expect(card.spots[name], name).toBeDefined();
});
