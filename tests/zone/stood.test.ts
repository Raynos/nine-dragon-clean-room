// He opens the page again where he stood in the city: every mark of every open district is still there for its camps, bosses and shops, which find them by name.
import { expect, test } from 'vitest';
import { CARDS, settle, whose } from '../../src/zone/city/district';
import { knows } from '../../src/zone/city/known';
import { came, firstAt, MARKS, marksFor, nearest, tells } from '../../src/zone/city/marks';

// (those that open only after a mission as well: a gang of Riverside slept through all of this, for only what is open from the start was looked at)
settle(() => true);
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
test('he never gets up in a district he has not been told of, only in the one he was beaten in', () => {
  const none = (): boolean => false, of = (at: unknown): string => { const c = CARDS.find((q) => Object.values(q.spots).some((m) => m.at === at))!; return c.partOf ?? c.id; }; settle(none);
  const all = CARDS.filter((c) => c.open).flatMap((c) => Object.values(c.spots).map(({ at }) => ({ at, own: ((w) => w && (w.partOf ?? w.id))(whose(at, null)) }))), far = all.filter(({ at, own }) => { const to = of(nearest(at, none).at); return to !== own && !knows(to, none); });
  expect(far).toEqual([]);
  // (as things stand no open place is nearest to another one's ground, so here is one that is: between two of them, nearer to the untold)
  const told = CARDS.filter((c) => c.open && !knows(c.partOf ?? c.id, none)), at = told.map(({ box: { min, max } }) => ({ x: (min.x + max.x) / 2, y: max.y + 60, z: (min.z + max.z) / 2 })).find((p) => !whose(p, null) && !knows(of(nearest(p).at), none))!; expect(at).toBeTruthy();
  const near = nearest(at).at; expect(knows(of(nearest(at, none).at), none)).toBe(true); /* (and by the missions the city was opened with) */ tells(none); expect(nearest(at).at).not.toBe(near); tells(() => true); expect(nearest(at).at).toBe(near); tells(undefined);
});
// (23 December: on the way from the street to Temple Street by the map the square was laid out first, and then Temple Street, 2 s more)
test('whoever travels by a name has the city built there, and not where he was, nor at the square', () => {
  const was = { x: 1, y: 250, z: 2 }, stood = () => was, to = names.find((n) => n.endsWith('/stop'))!;
  expect(firstAt('start', { comes: () => to, stood })).toEqual(MARKS[to]!.at); expect(came.byName).toBe(true);
  /* (a spot that is not there, or none) */ for (const comes of [() => 'nowhere/stop', () => null]) { came.byName = false; expect(firstAt('start', { comes, stood })).toEqual(was); expect(came.byName).toBe(false); }
  expect(firstAt('start', {})).toBe(null); expect(firstAt('dragon-gate/start', { comes: () => to, stood })).toBe(null);
});
