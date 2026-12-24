// After a mission the screen names the next goal, also while the next mission is not in the city yet (src/zone/open/onward.ts): never an empty line.
import { expect, it } from 'vitest';
import { INSIDE } from '../../pages/one/missions';
import type { Zone } from '../../src/zone/open';
import part, { ALL } from '../../src/zone/open/onward';
import { CARDS } from '../../src/zone/city/district';
import { story } from '../../src/zone/book';
import { City, Visit } from '../../src/zone/visit';

function city(done: readonly string[]) {
  const visit = new Visit(new City(null), null), logs: { name: string; at?: unknown; lines: readonly { text?: string }[] }[][] = [], pos = { x: 0, y: 250, z: 100 }; for (const id of done) visit.quests.save.over.push({ id, how: 'done' });
  const o = { visit, ground: { name: 'the city' }, game: { hero: { pos } }, marks() {}, mmo: { log: (_: string, q: (typeof logs)[number]) => { logs.push(q); } } }, run = part.begin(o as unknown as Zone)!; return { visit, pos, now: () => { run.tick!(1); return logs.at(-1) ?? []; } };
}
it('says nothing to a new player, whose first goal is the first mission', () => { expect(city([]).now()).toEqual([]); });
it('leads him on once that is over, says what there is to do while he is there, and goes when the next part begins', () => {
  const c = city(INSIDE), [goal] = c.now(), there = CARDS.find((x) => x.id === ALL[0]!.to)!.spots![ALL[0]!.spot]!.at; expect(goal).toMatchObject({ at: there }); expect(goal!.lines[0]!.text).toBeTruthy();
  Object.assign(c.pos, there); const [here] = c.now(); expect(here!.lines[0]!.text).toBe(ALL[0]!.there); expect(!!here!.at).toBe(!!ALL[0]!.job); Object.assign(c.pos, { x: 0, y: 250, z: 100 }); expect(c.now()).toHaveLength(1); const { before } = ALL[0]!; if (before) { c.visit.quests.save.on[before] = 'first'; expect(c.now()).toEqual([]); }
});
it('leads him on also when the next mission is on in his save already, but shut: the page begins it so', () => {
  const c = city(INSIDE), { before } = ALL[0]!; if (!before) return; c.visit.quests.save.on[before] = 'first'; expect(c.now()).toEqual([]); c.visit.quests.elsewhere = (id) => id === before; expect(c.now()[0]!.name).toBe(ALL[0]!.name);
});
it('sends nobody to a story that is too late to begin', () => {
  const late = ALL.find((g) => g.after === INSIDE.at(-1) && g.job); if (!late) return; const c = city(INSIDE); expect(c.now()[0]!.name).toBe(late.name); c.visit.quests.save.over.push({ id: late.job!, how: 'late' }); expect(c.now()[0]!.name).not.toBe(late.name); expect(c.now()).toHaveLength(1);
});
it('knows only quests, open districts and spots that there are, and follows the last mission that is in the city', () => {
  const ids = story().quests.map((q) => q.id); for (const g of ALL) { expect(ids).toContain(g.after); if (g.before) expect(ids).toContain(g.before); const card = CARDS.find((c) => c.id === g.to)!; expect(card.open).toBe(true); expect(card.spots?.[g.spot]).toBeTruthy(); }
  expect(ALL.some((g) => g.after === INSIDE.at(-1) && (g.before ? !INSIDE.includes(g.before) : g.after === 'm20'))).toBe(true); for (const g of ALL) if (g.job) expect(ids).toContain(g.job);
});
it('has a goal for him after the last mission whatever else he has done: job after job, and then one that never runs out', () => {
  const mine = ALL.filter((g) => g.after === INSIDE.at(-1)), jobs = mine.flatMap((g) => g.job ?? []), done = [...INSIDE]; expect(mine.filter((g) => !g.job)).toHaveLength(1);
  for (const job of jobs) { const c = city(done), [goal] = c.now(); expect(goal!.name).toBe(mine.find((g) => g.job === job)!.name); c.visit.quests.save.on[job] = 'first'; expect(c.now(), `${job} stands in the tracker itself`).toEqual([]); done.push(job); }
  expect(city(done).now()[0]!.name).toBe(mine.at(-1)!.name);
});
