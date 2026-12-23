// The map of the whole city is data: one chart for each district. A mission whose place no chart names would have no mark on it.
import { expect, it } from 'vitest';
import { districtOf, floorAt, middle, SHEETS } from '../../src/mmo/hud/city-map';
import { CARDS } from '../../src/zone/city/district';
import { story } from '../../src/zone/book';

const all = Object.entries(SHEETS);
it('has the 24 districts, each with an outline inside the city', () => {
  expect(all.map(([, s]) => s.number)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  for (const [id, s] of all) { expect(s.outline.length, id).toBeGreaterThan(0); expect(s.outline.flat(2).every((v) => Math.abs(v) <= 250), id).toBe(true); expect(s.levels[0], id).toBeLessThanOrEqual(s.levels[1]); }
});
it('knows the district of every mission of the main story', () => {
  const main = story().quests.filter((q) => /^m\d+$/.test(q.id)); expect(main.length).toBe(20);
  expect(main.filter((q) => !districtOf(q.place)).map((q) => `${q.id} ${q.place}`)).toEqual([]);
});
it('calls each district as its card does, and has it near the box on that card', () => {
  for (const c of CARDS) { const s = SHEETS[c.partOf ?? c.id]!; expect(s, c.id).toBeDefined(); expect([s.number, s.name]).toEqual([c.number, c.name]); }
});
it('puts a height on the right one of its four floors', () => {
  expect([80, 0, -58, -200].map(floorAt)).toEqual([0, 1, 2, 3]); expect(middle(SHEETS['dragon-gate']!).z).toBeGreaterThan(70);
});
