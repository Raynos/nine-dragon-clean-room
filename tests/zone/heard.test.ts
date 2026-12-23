import { expect, test } from 'vitest';
import { HEARD } from '../../src/districts/heard';
import { CITY, CityBed } from '../../src/one/city-bed';
import { LAYERS } from '../../src/one/sound';
import { CALLS } from '../../src/sound/calls';
import { HERE } from '../../src/sound/city';
import { CARDS } from '../../src/zone/city/district';
import { from, hearsOf } from '../../src/zone/open/heard';

test('every open district sounds like itself, of layers and calls there are, at spots its card has', () => {
  for (const card of CARDS.filter((c) => c.open && !c.partOf && !c.story && HEARD[c.id] === undefined)) expect(card.number, card.id).toBe(0);
  const said = Object.entries(HEARD).map(([id, h]) => JSON.stringify(h.bed) + id.slice(0, 0)); expect(new Set(said).size).toBe(said.length);
  for (const [id, { bed, calls = [] }] of Object.entries(HEARD)) {
    const card = CARDS.find((c) => c.id === id)!; expect(card, id).toBeDefined(); for (const l of Object.keys(bed ?? {})) expect(Object.keys(LAYERS)).toContain(l);
    for (const [call, least, most, at = []] of calls) { expect(Object.keys(CALLS)).toContain(call); expect(least, id).toBeGreaterThan(2); expect(most).toBeGreaterThanOrEqual(least); for (const spot of at) expect(Object.keys(card.spots), `${id}: ${call}`).toContain(spot); }
  }
});
test('a part sounds like its whole until it has a line of its own', () => { const part = CARDS.find((c) => c.partOf && !HEARD[c.id] && HEARD[c.partOf])!; expect(hearsOf(part)).toBe(HEARD[part.partOf!]); expect(hearsOf(null)).toBeNull(); });
test('the bed goes over to the next district\'s, and back to the height\'s own', () => {
  const s = { at: { x: 0, y: 200, z: 0 }, foes: [], quiet: false }, bed = new CityBed(); expect(bed.hear(s)![0].market).toBe(CITY[1]![0].market); HERE.bed = { market: .1, drips: .6 };
  const now = bed.hear(s)!; expect(now[0]).toMatchObject({ market: .1, drips: .6, town: CITY[1]![0].town }); expect(now[1]).toBeGreaterThan(4); expect(bed.hear(s)).toBeNull(); HERE.bed = null; expect(bed.hear(s)![0].drips).toBeUndefined();
});
test('a call comes from its place: softer from far off, and from its side', () => {
  const eye = { x: 0, y: 0, z: 0 }; expect(from({ x: 3, y: 0, z: 0 }, eye, 0).left).toBeGreaterThan(from({ x: 20, y: 0, z: 0 }, eye, 0).left); expect(from({ x: 60, y: 0, z: 0 }, eye, 0).left).toBe(0); expect(from({ x: 9, y: 0, z: 0 }, eye, 0).pan).toBeGreaterThan(.5); expect(from({ x: 9, y: 0, z: 0 }, eye, Math.PI).pan).toBeLessThan(-.5);
});
