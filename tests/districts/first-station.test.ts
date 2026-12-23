// First Station: what the supper hall costs, and that nobody is put into something solid at a named place.
import { expect, test } from 'vitest';
import { Set4 } from '../../src/look/hall/build';
import { card } from '../../src/districts/first-station/card';
import { WHITE, parts, whiteness } from '../../src/districts/first-station/hall';
import { floorAt, stair } from '../../src/districts/first-station/stair';
import { load } from '../../src/districts/first-station/look';
import { zone } from '../../src/districts/first-station/zone';
import { people } from '../../src/districts/first-station/people';
import { FLOOR, HALF, PIERS, ROWS, TABLE } from '../../src/districts/first-station/where';

const looks = await load({ phone: false }), solids = looks.ground!.solids!;
const inPier = (x: number, z: number): boolean => ROWS.some((a) => PIERS.some((b) => Math.abs(x - a) < HALF + .35 && Math.abs(z - b) < HALF + .35));
test('it costs no more than it may', () => { const n = Object.values(looks.look!.shapes!).reduce((sum, s) => sum + s.triangles, 0); console.log('triangles', n, 'lamps', looks.lamps!.length); expect(n).toBeLessThan(600_000); expect(looks.lamps!.length).toBeLessThan(200); });
test('every named place is free', () => { for (const [name, { at }] of Object.entries(card.spots)) { if (name.endsWith('-keeper')) continue; expect(inPier(at.x, at.z), name).toBe(false); expect(solids.filter((b) => Math.abs(at.x - b.x) < b.hx + .35 && Math.abs(at.z - b.z) < b.hz + .35 && Math.abs(at.y + .95 - b.y) < b.hy + .85).length, name).toBe(0); } });
test('between the two rows of tables two people can pass', () => { const [a, b] = TABLE.rows, edge = TABLE.bench + .16; expect(b - a - 2 * edge).toBeGreaterThan(1.8); });
test('without the city the hall carries him: floor, steps, piers and walls are solid', () => {
  const all = parts(true).flatMap((f) => { const s = new Set4(); f(s); return s.solids; }), under = (x: number, y: number, z: number): boolean => all.some((b) => Math.abs(x - b.x) <= b.hx && Math.abs(z - b.z) <= b.hz && Math.abs(b.y + b.hy - y) < 0.2);
  for (const [name, { at }] of Object.entries(card.spots)) if (name !== 'trader-keeper') expect(under(at.x, at.y, at.z), name).toBe(true); expect(under(-75, 12.9, 11), 'the front door').toBe(true);
  expect(all.some((b) => Math.abs(-73.4 - b.x) < b.hx && Math.abs(-25 - b.z) < b.hz && Math.abs(FLOOR + 3 - b.y) < b.hy), 'a pier').toBe(true);
});
test('the white light runs from the doors to the front steps, all dark at 0 and all bright at 1', () => { for (const l of WHITE) { expect(whiteness(0, l)).toBe(0); expect(whiteness(1, l)).toBe(1); } expect(whiteness(0.5, WHITE[0]!)).toBe(1); expect(whiteness(0.5, WHITE[WHITE.length - 1]!)).toBe(0); });
test('everybody has room where they stand and walk', () => {
  // (who keeps a shop stands in the wall, where only the shop is drawn; who sits touches the bench)
  const free = (p: { x: number; z: number }, r: number): boolean => !ROWS.some((a) => PIERS.some((b) => Math.abs(p.x - a) < HALF + r && Math.abs(p.z - b) < HALF + r)) && !solids.some((b) => Math.abs(p.x - b.x) < b.hx + r && Math.abs(p.z - b.z) < b.hz + r && b.y - b.hy < FLOOR + 1.6 && b.y + b.hy > FLOOR + 0.05 /* a plate flush with the floor is floor */);
  const { stands, rounds } = people; expect(new Set([...stands, ...rounds].map((p) => p.id)).size).toBe(stands.length + rounds.length); console.log('people', stands.length, rounds.length);
  expect(stands.filter((p) => p.role !== 'sitter' && !p.id.startsWith('shop-') && p.id !== 'trader-keeper' && !free(p.at, 0.2)).map((p) => p.id)).toEqual([]);
  /** the hours of the day somebody is there */
  const there = ({ hours }: { hours?: readonly [number, number] }): number[] => Array.from({ length: 24 }, (_, h) => h).filter((h) => !hours || (hours[0] < hours[1] ? h >= hours[0] && h < hours[1] : h >= hours[0] || h < hours[1])), meet = (a: { hours?: readonly [number, number] }, b: { hours?: readonly [number, number] }): boolean => there(a).some((h) => there(b).includes(h));
  for (const [i, a] of stands.entries()) for (const b of stands.slice(i + 1)) if (meet(a, b)) expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z), `${a.id} and ${b.id}`).toBeGreaterThan(0.7);
  for (const { id, along, round } of rounds) (round ? [...along, along[0]!] : along).forEach((b, i, all) => { if (i) for (let k = 0; k <= 20; k++) { const a = all[i - 1]!, t = k / 20; expect(free({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, 0.25), `${id} before point ${i}, ${k}`).toBe(true); } });
  // the three with a day of their own are somewhere at every hour, and never in two places
  for (const who of ['soup', 'mender', 'rice']) { const own = [...stands, ...rounds].filter((p) => p.id.split('-')[0] === who); expect(own.length, who).toBeGreaterThan(3); expect(own.flatMap(there).sort((a, b) => a - b), who).toEqual(Array.from({ length: 24 }, (_, h) => h)); }
});
test('the hoarders stand free, in their box and away from who eats', () => {
  const [camp] = zone.camps; for (const f of camp!.bands.flat()) { expect(f.own, 'its kind').toBeDefined(); expect(solids.some((b) => Math.abs(f.at.x - b.x) < b.hx + 0.35 && Math.abs(f.at.z - b.z) < b.hz + 0.35 && Math.abs(f.at.y + 0.95 - b.y) < b.hy + 0.85)).toBe(false); expect(f.at.x > camp!.box!.min.x && f.at.x < camp!.box!.max.x && f.at.z > camp!.box!.min.z && f.at.z < camp!.box!.max.z).toBe(true); for (const p of people.stands) expect(Math.hypot(p.at.x - f.at.x, p.at.z - f.at.z), p.id).toBeGreaterThan(5); }
});
/** the city's pillars in the nave, 3.6 by 3.5 m */
const PILLARS = [[-59.5, -51.75], [-46.5, -51.75], [-37.4, -51.75]] as const;
test('every gang stands free and in its box, whoever walks has room all the way, and none comes near where he arrives, eats or trades', () => {
  const { spots } = card, calm = ['stop', 'noodles', 'trader'].map((n) => spots[n]!.at);
  for (const { id, bands, box: { min, max }, walks } of zone.camps) for (const f of bands.flat()) for (let k = 0; k <= (walks ? 40 : 0); k++) {
    const p = { x: f.at.x + (walks ? walks.by.x * k / 40 : 0), z: f.at.z + (walks ? walks.by.z * k / 40 : 0) }, at = `${id}: ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`; expect(inPier(p.x, p.z) || PILLARS.some(([x, z]) => Math.abs(p.x - x) < 2.1 && Math.abs(p.z - z) < 2.05), at).toBe(false); expect(p.x > min.x && p.x < max.x && p.z > min.z && p.z < max.z, at).toBe(true);
    expect(solids.filter((b) => Math.abs(p.x - b.x) < b.hx + .3 && Math.abs(p.z - b.z) < b.hz + .3 && b.y + b.hy > FLOOR + .3 && b.y - b.hy < FLOOR + 1.6), at).toEqual([]); for (const q of calm) expect(Math.hypot(q.x - p.x, q.z - p.z), at).toBeGreaterThan(8);
  }
});
test('nobody stands where he arrives', () => {
  const { at } = card.spots.stop!, far = (p: { x: number; z: number }): number => Math.hypot(p.x - at.x, p.z - at.z); for (const s of people.stands) expect(far(s.at), s.id).toBeGreaterThan(1.5); for (const g of people.rounds) for (const s of g.stops ?? [{ at: 0 }]) expect(far(g.along[s.at]!), g.id).toBeGreaterThan(1.5);
});
test('there is a plate over the slot in the city\'s floor, on the way to the doors', () => { for (const x of [-71, -67.5, -64]) for (const z of [-45, -44.4, -43.8]) expect(solids.some((b) => Math.abs(x - b.x) <= b.hx && Math.abs(z - b.z) <= b.hz && Math.abs(b.y + b.hy - FLOOR) < 0.01), `${x} ${z}`).toBe(true); });
test('whoever is asked about the tag can be walked up to, and somebody is there to answer', () => {
  const job = zone.jobs.find((j) => j.work?.kind === 'find')!, at = job.work!.kind === 'find' ? job.work!.at : []; expect(at.length).toBeGreaterThan(2);
  for (const p of at) { expect(inPier(p.x, p.z), `${p.x} ${p.z}`).toBe(false); expect(solids.filter((b) => Math.abs(p.x - b.x) < b.hx + .3 && Math.abs(p.z - b.z) < b.hz + .3 && b.y + b.hy > FLOOR + .3 && b.y - b.hy < FLOOR + 1.6), `${p.x} ${p.z}`).toEqual([]); expect(Math.min(...people.stands.map((q) => Math.hypot(q.at.x - p.x, q.at.z - p.z))), `${p.x} ${p.z}`).toBeLessThan(2.4); }
});
test('the stair behind the warm wall lies on the city\'s own steps, from the hall to the quay', () => {
  for (const [z, y] of [[10, 7.2], [14.5, 7.375], [19.1, 10], [20, 10], [25.6, 12.7], [35, 12.7]] as const) expect(floorAt(z), `z ${z}`).toBeCloseTo(y, 2);
  const s = new Set4(); stair(s); expect(s.solids).toEqual([]); expect(s.shape.triangles).toBeLessThan(12_000);
});
