// Cloud Gardens' first garden: it stays within what a district may cost, its spots are free, and one can walk from the round gate to the tea house and the stair.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/cloud-gardens/card';
import { grown, shapes, solidsOf } from '../../src/districts/cloud-gardens/shapes';
import { GARDEN, TEA, Y, within } from '../../src/districts/cloud-gardens/where';
import { people } from '../../src/districts/cloud-gardens/people';
import { zone } from '../../src/districts/cloud-gardens/zone';
import { finds } from '../../src/districts/cloud-gardens/finds';
import { AT } from '../../src/districts/cloud-gardens/spout';
import { hum, water } from '../../src/districts/cloud-gardens/sound';
import { Shape } from '../../src/look/parts/shape';

const hits = (x: number, z: number, r: number): number => solidsOf().findIndex((b) => b.y + b.hy > Y + .2 && b.y - b.hy < Y + 1.8 && Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r);
test('it costs no more than 240,000 triangles and 40 lamps', () => {
  const { look, lamps } = shapes({ phone: false }), n = { walls: look.shapes['cloud-gardens']!.triangles + look.shapes['red-bridge']!.triangles, wet: look.wet!.triangles, green: grown(new Shape()).triangles }; console.log(n, lamps.length, 'lamps');
  expect(n.walls + n.wet + n.green).toBeLessThan(240000); expect(lamps.length).toBeLessThanOrEqual(40);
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
  for (const c of zone.camps) for (const b of c.bands) for (const f of b) expect(hits(f.at.x, f.at.z, .4), `${c.id} ${f.at.x.toFixed(1)}, ${f.at.z.toFixed(1)}`).toBe(-1);
  for (const { id, along } of people.rounds) for (let i = 0; i + 1 < along.length; i++) for (let t = 0; t <= 1; t += .05) { const x = along[i]!.x + (along[i + 1]!.x - along[i]!.x) * t, z = along[i]!.z + (along[i + 1]!.z - along[i]!.z) * t; expect(hits(x, z, .3), `${id} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(-1); }
});
test('one can stand at every find, at the view and at the spout', () => {
  for (const { id, on } of [...finds.views, ...finds.hidden]) if (on && on.at.y < 413) expect(hits(on.at.x, on.at.z, .3), id).toBe(-1);
  expect(hits(AT.x, AT.z, .3), 'spout').toBe(-1);
});
test('the hum of the city is gone on the grass and there on the bridge, and the water is loudest at its spout', () => {
  const at = (x: number, z: number) => ({ x, y: 412.03, z });
  expect(hum(at(217, -133))).toBe(0); expect(hum(at(218, -119))).toBe(0); expect(hum(at(200, -123.77))).toBe(1); expect(hum(at(217, -123.77))).toBeGreaterThan(.2); expect(hum(at(217, -123.77))).toBeLessThan(.8);
  expect(water(at(224.6, -125.2))).toBeGreaterThan(water(at(210, -125.2))); expect(water(at(210, -125.2))).toBeGreaterThan(water(at(210, -140)));
});
