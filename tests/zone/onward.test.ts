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
it('leads him on once that is over, rests while he is there, and goes when the next part begins', () => {
  const c = city(INSIDE), [goal] = c.now(), there = CARDS.find((x) => x.id === ALL[0]!.to)!.spots![ALL[0]!.spot]!.at; expect(goal).toMatchObject({ at: there }); expect(goal!.lines[0]!.text).toBeTruthy();
  Object.assign(c.pos, there); expect(c.now()).toEqual([]); Object.assign(c.pos, { x: 0, y: 250, z: 100 }); expect(c.now()).toHaveLength(1); c.visit.quests.save.on[ALL[0]!.before] = 'first'; expect(c.now()).toEqual([]);
});
it('knows only quests, open districts and spots that there are, and follows the last mission that is in the city', () => {
  const ids = story().quests.map((q) => q.id); for (const g of ALL) { expect(ids).toContain(g.after); expect(ids).toContain(g.before); const card = CARDS.find((c) => c.id === g.to)!; expect(card.open).toBe(true); expect(card.spots?.[g.spot]).toBeTruthy(); }
  expect(ALL.some((g) => g.after === INSIDE.at(-1) && !INSIDE.includes(g.before))).toBe(true);
});
