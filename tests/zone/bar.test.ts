// What tools/zone/bar.mjs calls missing, from numbers made up here. One thing is asked of the city itself: whoever opens a
// district also says how one gets there. (On 23 December 2026 Riverside was open for half an hour, with no way on foot and a stop that nobody was told of.)
import { expect, it } from 'vitest';
// @ts-expect-error: a tool, without types
import { AGREED, APART, count, cutOff, ends, lacks, met, sheet, tales, waiting } from '../../tools/zone/bar.mjs';

const full = { id: 'made-up', number: 6, name: 'Made Up', open: true, stops: 1, camps: 2, patrols: 1, elites: 1, rares: [], jobs: 2, quiet: 1, stories: ['one'], soon: [], shops: ['trader'], food: ['tea'], plays: ['race'], views: 1, finds: 6, ways: ['a', 'b'], later: [], people: 12, hours: 3, missions: [], head: 'closed', reach: 0, reached: true, wrong: [] };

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
it('asks one way of two districts and no story of four, and says why', () => {
  const one = { ...full, number: 13, ways: ['a'] }, none = { ...full, number: 14, stories: [] };
  for (const d of [one, none]) { expect(lacks(d)[0]).toEqual([]); expect(lacks({ ...d, number: 6 })[0]).toHaveLength(1); }
  expect(lacks({ ...one, number: 23 })[0]).toEqual([]);
  for (const number of [5, 7, 12]) expect(lacks({ ...none, number })[0]).toEqual([]);
  expect(lacks({ ...one, ways: [] })[0]).toEqual(['way in on foot']); expect(sheet(one)).toMatch(/agreed .*one way.*\n  finished   \S/); expect(sheet(none)).toMatch(/agreed .*no side story/);
});
it('names the heads that wait as waiting, not as missing, and none of them stands open in the city', () => {
  const d = { ...full, number: 21, head: 'closed' }; expect(lacks(d)[1].join()).not.toMatch(/its head/); expect(lacks({ ...d, number: 6 })[1].join()).toMatch(/its head/); expect(sheet(d)).toMatch(/agreed .*Mak, waits for mission 18/);
  expect(waiting()).toMatch(/mak \(until mission 18\), fung \(until the ending\), kwok \(until mission 15\)/);
  const files = import.meta.glob<string>('../../src/zone/open/*.ts', { eager: true, query: '?raw', import: 'default' }), heads = [...Object.values(AGREED as Record<string, { head?: string }>).flatMap((a) => a.head ?? []), ...Object.keys(APART)];
  for (const id of heads) { const text = files[`../../src/zone/open/${id}.ts`]; if (text !== undefined) expect(text, `${id} waits: see AGREED in tools/zone/bar.mjs`).toMatch(/\bclosed: true\b|\bopen(: |\()/); }
});
it('names a way that a later mission opens, and does not count it', () => {
  const d = { ...full, ways: ['a'], later: ['b (after mission 17)'] }; expect(lacks(d)[0]).toEqual(['1 way in on foot']); expect(sheet(d)).toMatch(/not counted yet: b \(after mission 17\)/);
});
it('waits for no mission that is not played in the city yet', () => {
  const quest = { id: 'x', opens: { done: 'm13' } }, late = { quest: { id: 'late', opens: { done: 'm3' }, steps: [{ id: 'a', waits: { done: 'm9' }, unbuilt: true }] }, built: true, untried: false, reach: 0 };
  expect(met(quest, 0, 7)).toBe(false); expect(met(quest, 0, 7, ['m1'])).toBe(true); expect(met(quest, 0, 7, ['m1', 'm13'])).toBe(false); expect(met(quest, null, 7, [])).toBe(false); expect(met({ ...quest, until: { done: 'm14' } }, 0, 7, ['m1'])).toBe(true);
  expect(tales([late], 7, ['m1'])).toMatch(/Missions in the city: m1\. Players can meet 1 of them today; 0 can be finished today/); expect(tales([late], 7, ['m1'])).toMatch(/late \(its last part isn't built yet\)/);
  // (a part that is built comes at its mission's level)
  expect(tales([{ ...late, quest: { ...late.quest, steps: [{ id: 'a', waits: { done: 'm9' } }] } }], 7, ['m1'])).toMatch(/1 can be finished today/);
});
it('knows which side stories somebody can meet who is led on to mission 7', () => {
  const can = (opens: object, until: object | string = 'never', reach: number | null = 0) => met({ id: 'x', opens, until }, reach, 7);
  expect(can({ done: 'm7' })).toBe(true); expect(can({ done: 'm8' })).toBe(false); expect(can({ done: 'm2' }, { done: 'm9' })).toBe(true); expect(can({ on: 'm6' }, { past: ['m6', 'roof'] })).toBe(true); expect(can({ past: ['m6', 'roof'] }, { done: 'm6' })).toBe(true);
  // (its place cannot be got to, or only once it is too late)
  expect(can({ done: 'm2' }, 'never', null)).toBe(false); expect(can({ done: 'm2' }, { done: 'm4' }, 5)).toBe(false);
  const all = [{ quest: { id: 'one', opens: { done: 'm2' } }, built: true, untried: false, reach: 0 }, { quest: { id: 'two', opens: { done: 'm9' } }, built: true, untried: false, reach: 0 }, { quest: { id: 'three', opens: { done: 'm1' } }, built: true, untried: true, reach: 0 }, { quest: { id: 'four', opens: { done: 'm1' } }, built: false, untried: false, reach: null }];
  expect(tales(all, 7)).toMatch(/4 written, 2 open to players.*mission 7, and can meet 1 of them today; 1 can be finished today\.\n  Can be finished: one\.\n.*yet: two\.\n.*three/);
});
it('knows which of them stop on the way, because a step waits for a later mission', () => {
  const goal = { do: 'choose', options: [{ id: 'tell' }, { id: 'keep' }] }, sleeps = { id: 'late', goal: { do: 'go' }, waits: { done: 'm13' } }, of = (...steps: object[]) => [{ quest: { id: 'one', opens: { done: 'm2' }, steps }, built: true, untried: false, reach: 0 }];
  expect(ends({ id: 'none' })).toEqual([{ by: '', unbuilt: false, waits: 0 }]);
  expect(tales(of(sleeps), 7)).toMatch(/can meet 1 of them today; 0 can be finished today\.\n.*none\.\n.*one \(its last part waits for mission 13\)/); expect(tales(of(sleeps), 13)).toMatch(/1 can be finished today/);
  // (only one of the two answers leads on to the step that waits)
  expect(tales(of({ id: 'hui', goal }, { ...sleeps, only: { chose: ['one', 'hui', 'tell'] } }), 7)).toMatch(/1 can be finished today\.\n.*one \(not with the choice "tell", which waits for mission 13\)\.$/);
});
it('says when a district could not be read whole', () => { expect(sheet({ ...full, wrong: ['no such file'] })).toMatch(/could not be read.*no such file/); });
it('says when nobody can get to an open district, or not yet', () => {
  expect(cutOff(full)).toBeNull(); expect(cutOff({ ...full, open: false, reach: null, reached: false })).toBeNull();
  expect(sheet({ ...full, reach: null, reached: false })).toMatch(/REACH: nobody can get here \(/); expect(sheet({ ...full, reach: 12, reached: false })).toMatch(/REACH: nobody can get here before mission 12/);
});
it('can get to every open district, by the end of the story at the latest', async () => {
  const { cards } = await count(20, true); expect(cards).toHaveLength(24);
  const lost = (cards as { id: string; open: boolean; reach: number | null }[]).filter((d) => d.open && d.reach === null);
  expect(lost.map(({ id }) => `${id} is open, and nobody can get there: it needs a travel stop on its card, or an open way from a neighbour`)).toEqual([]);
});
