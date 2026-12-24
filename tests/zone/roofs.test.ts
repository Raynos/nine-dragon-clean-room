// What stands on the plain city's roofs (src/zone/city/roofs.ts): inside the cube, out of everybody's way, and no more of it than was agreed.
import { expect, it, vi } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { CUBE_HALF, CUBE_TOP } from '../../src/core/space';
import { places } from '../../src/zone/city/climb';
import { EVERY } from '../../src/zone/city/district';
import irons from '../../src/zone/city/hooks/878defec.json';
import now from '../../pages/city/now.json';
import { hookOf, type Hook, type OwnHooks, type Row } from '../../src/zone/hooks';
import { ROOFS } from '../../src/one/m7/where';
import { EDGES, LANDS } from '../../src/one/m13/where';
import { CAR } from '../../src/rides/train';
import { TRACK } from '../../src/rides/city-train';
import { kept, KINDS, LINE, roofSolids, type RoofRow } from '../../src/zone/city/roofs';

vi.mock('../../src/zone/city/files', () => ({ roofsFile: () => null }));
const files = import.meta.glob<readonly RoofRow[]>('../../src/zone/city/roofs/*.json', { eager: true, import: 'default' }), rows = files[`../../src/zone/city/roofs/${now.city}.json`]!;
const own = import.meta.glob<OwnHooks>('../../src/districts/*/hooks.ts', { eager: true }), city: readonly Hook[] = (irons as unknown as Row[]).map((r) => ({ ...hookOf(r), id: `city/${hookOf(r).id}` }));
/** those within `r` m of there whose foot is as high as that place */
const at = ([x, y, z]: readonly [number, number, number], r: number): string[] => rows.filter((q) => Math.abs(q[2] - y) < 1.5 && Math.hypot(q[1] - x, q[3] - z) < r).map((q) => `${KINDS[q[0]]!.name} at ${q.slice(1, 4).join(' ')}`);

it('the city that is out has things on its roofs', () => { expect(rows.length).toBeGreaterThan(1000); });
it('they are all inside the cube', () => {
  const past = roofSolids(rows, undefined, []).filter(({ x, y, z, hx, hy, hz, rot }) => {
    // (half its width along x, y and z, turned as it is)
    const { x: a, y: b, z: c, w } = rot!, wide = [[1 - 2 * (b * b + c * c), 2 * (a * b - c * w), 2 * (a * c + b * w)], [2 * (a * b + c * w), 1 - 2 * (a * a + c * c), 2 * (b * c - a * w)], [2 * (a * c - b * w), 2 * (b * c + a * w), 1 - 2 * (a * a + b * b)]].map(([i, j, k]) => Math.abs(i!) * hx + Math.abs(j!) * hy + Math.abs(k!) * hz);
    return Math.abs(x) + wide[0]! > CUBE_HALF || Math.abs(z) + wide[2]! > CUBE_HALF || y + wide[1]! > CUBE_TOP;
  }).map((s) => [s.x, s.y, s.z].map(Math.round).join(' '));
  expect([...new Set(past)]).toEqual([]);
});
it('none stands where somebody is set down, where his line lands him, or on a hidden climb', () => {
  const spots: [string, readonly [number, number, number]][] = [...EVERY.flatMap((c) => Object.entries(c.spots).map(([n, m]) => [`${c.id}/${n}`, [m.at.x, m.at.y, m.at.z]] as [string, [number, number, number]])),
    ...city.map((h) => [h.id, [h.at[0] + Math.sin(h.turn * Math.PI / 180) * h.in!, h.floor, h.at[2] + Math.cos(h.turn * Math.PI / 180) * h.in!]] as [string, [number, number, number]]),
    ...EVERY.flatMap((c) => (c.climb ? places(c.climb, [...own[`../../src/districts/${c.id}/hooks.ts`]?.hooks ?? [], ...city]).filter((p) => p !== null).map((p) => [`${c.id}'s climb`, p] as [string, readonly [number, number, number]]) : []))];
  expect(spots.flatMap(([name, p]) => at(p, 2).map((t) => `${t}: ${name}`))).toEqual([]);
});
it('the game leaves out what a district has taken since', () => {
  const out = kept(EVERY), holds = (v: Vec): boolean => out.some(({ min, max }) => v.x > min.x && v.x < max.x && v.y > min.y && v.y < max.y && v.z > min.z && v.z < max.z);
  expect(roofSolids(rows, undefined, EVERY).filter(holds).length).toBe(0);
});
it('none stands where a mission brings him down under his umbrella, or on the edge he leaps from there', () => {
  const near: [string, Vec, number][] = [...LANDS.slice(1).map((l, i) => [`mission 13, landing ${i + 1}`, l, 3.5] as [string, Vec, number]), ...EDGES.slice(1).map((l, i) => [`mission 13, edge ${i + 1}`, l, 1.5] as [string, Vec, number]), ...ROOFS.slice(0, 2).map((l, i) => [`mission 7, roof ${i + 1}`, l, 3.5] as [string, Vec, number])], all = roofSolids(rows, undefined, EVERY);
  expect(near.flatMap(([name, p, r]) => all.filter((s) => s.y + s.hy > p.y + 0.1 && s.y - s.hy < p.y + 4 && Math.hypot(s.x - p.x, s.z - p.z) < r + Math.min(s.hx, s.hz)).map((s) => `${name}: ${[s.x, s.y, s.z].map(Math.round).join(' ')}`))).toEqual([]);
});
it('none stands on the line of the 6:10, nor over its roofs as high as he is', () => {
  const roof = TRACK.y + CAR.rails + CAR.roof; expect(LINE).toMatchObject({ z: TRACK.z, from: TRACK.from, to: TRACK.to }); expect(LINE.half).toBeGreaterThan(CAR.hx); expect(LINE.top).toBeGreaterThan(roof + 1.9);
  expect(roofSolids(rows, undefined, EVERY).filter((s) => s.x > TRACK.from && s.x < TRACK.to && Math.abs(s.z - TRACK.z) < CAR.hx + Math.min(s.hx, s.hz) && s.y + s.hy > TRACK.y + .4 && s.y - s.hy < roof + 1.9).map((s) => [s.x, s.y, s.z].map(Math.round).join(' '))).toEqual([]);
});
it('they are not more than the frame rate has room for: 300,000 triangles in the whole city', () => { expect(roofSolids(rows, undefined, EVERY).length * 12).toBeLessThan(300_000); });
