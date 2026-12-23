// What tools/zone/bar.mjs calls missing, from numbers made up here. One thing is asked of the city itself: whoever opens a
// district also says how one gets there. (On 23 December 2026 Riverside was open for half an hour, with no way on foot and a stop that nobody was told of.)
import { expect, it } from 'vitest';
// @ts-expect-error: a tool, without types
import { count, cutOff, lacks, sheet } from '../../tools/zone/bar.mjs';

const full = { id: 'made-up', number: 5, name: 'Made Up', open: true, stops: 1, camps: 2, patrols: 1, elites: 1, rares: [], jobs: 2, quiet: 1, stories: ['one'], soon: [], shops: ['trader'], food: ['tea'], plays: ['race'], views: 1, finds: 6, ways: ['a', 'b'], people: 12, hours: 3, missions: [], head: 'closed', reach: 0, reached: true, wrong: [] };

it('finds nothing missing for "open" where the plan\'s whole list is there', () => { expect(lacks(full)[0]).toEqual([]); });
it('says how many are missing, and which story is only still shut', () => {
  const [open] = lacks({ ...full, camps: 0, finds: 5, stories: [], soon: ['two'], plays: [] });
  expect(open).toEqual(['2 camps', 'side story (still shut: two)', 'thing to do without fighting (it has only contracts)', '1 find']);
});
it('asks no gangs of the square and the Night Market, and no head of the square', () => {
  const bare = { ...full, camps: 0, patrols: 0, elites: 0 };
  for (const number of [1, 14]) expect(lacks({ ...bare, number })[0]).toEqual([]);
  expect(lacks({ ...bare, number: 1, head: null })[1].join()).not.toMatch(/head|camp/); expect(lacks({ ...bare, number: 14 })[1].join()).toMatch(/its head/);
});
it('says when a district could not be read whole', () => { expect(sheet({ ...full, wrong: ['no such file'] })).toMatch(/could not be read.*no such file/); });
it('says when nobody can get to an open district, or not yet', () => {
  expect(cutOff(full)).toBeNull(); expect(cutOff({ ...full, open: false, reach: null, reached: false })).toBeNull();
  expect(sheet({ ...full, reach: null, reached: false })).toMatch(/REACH: nobody can get here \(/); expect(sheet({ ...full, reach: 12, reached: false })).toMatch(/REACH: nobody can get here before mission 12/);
});
it('can get to every open district, by the end of the story at the latest', async () => {
  const { cards } = await count(20, true); expect(cards).toHaveLength(24);
  const lost = (cards as { id: string; open: boolean; reach: number | null }[]).filter((d) => d.open && d.reach === null);
  expect(lost.map(({ id }) => `${id} is open, and nobody can get there: its stop needs \`known\` in src/districts/${id}/chart.json, or it needs an open way from a neighbour`)).toEqual([]);
});
