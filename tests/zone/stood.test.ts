// He opens the page again where he stood in the city: every mark of every open district is still there for its camps, bosses and shops, which find them by name.
import { expect, test } from 'vitest';
import { CARDS, settle } from '../../src/zone/city/district';
import { MARKS, marksFor, nearest } from '../../src/zone/city/marks';

const open = CARDS.filter((c) => c.open), names = open.flatMap((c) => Object.keys(c.spots).map((k) => `${c.id}/${k}`));
test('there are districts to come back to', () => { expect(open.length).toBeGreaterThan(2); expect(names.length).toBeGreaterThan(20); });
for (const c of open) test(`${c.id}: he comes back to a spot of it, and no mark is missing`, () => {
  const [, spot] = Object.entries(c.spots)[0]!, { marks, mark } = marksFor('start', { ...spot.at }), copied = { ...marks };
  expect(marks[mark]!.at).toEqual(spot.at); expect(names.filter((n) => !Object.keys(marks).includes(n))).toEqual([]);
  // (the parts copy the list, and look through it by its names: src/zone/open.ts)
  for (const n of names) expect(copied[n], n).toBe(MARKS[n]); expect(copied.start).toBeTruthy(); expect(Math.min(...Object.values(marks).map((m) => m.at.y))).toBeLessThan(spot.at.y + .01);
});
test('without such a spot he begins at the name he came by', () => { expect(marksFor('start', null)).toEqual({ marks: MARKS, mark: 'start' }); });
// (22 December: the cards settled between the save and the first look, his spot was gone, and "Continue in the city" ended in a black screen)
test('his spot stays when the cards settle again, before and after a mission', () => {
  const at = { x: -.5, y: 250, z: 93.3 }, { marks, mark } = marksFor('start', at);
  for (const done of [() => false, () => true, () => false]) { settle(done); expect(marks[mark]?.at).toEqual(at); expect(marks.start).toBeTruthy(); }
});
// (22 December: Drowned Market has a `stop` and neither `rise` nor `start`, so whoever fell there got up behind a shop's counter)
test('he never gets up where a keeper stands, behind a counter', () => {
  settle(() => true); const kept = CARDS.filter((c) => c.open).flatMap((c) => Object.entries(c.spots).filter(([k]) => /keeper/.test(k)).map(([k, m]) => [`${c.id}/${k}`, m.at] as const)), bad = kept.filter(([, at]) => nearest(at).at === at).map(([k]) => k); settle(() => false);
  expect(kept.length).toBeGreaterThan(2); expect(bad).toEqual([]);
});
