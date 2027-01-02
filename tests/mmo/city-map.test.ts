// The map of the whole city is data: one chart for each district. A mission whose place no chart names would have no mark on it.
import { expect, it } from 'vitest';
import { districtOf, farAbove, floorAt, levelsOf, warnsOf, middle, names, SHEETS, touch, type Name } from '../../src/mmo/hud/city-map';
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
  for (const c of CARDS.filter((q) => q.story)) expect(SHEETS[c.id], `${c.id} is the ground of a story: the map doesn't name it`).toBeUndefined();
  for (const c of CARDS.filter((q) => !q.story)) { const s = SHEETS[c.partOf ?? c.id]!; expect(s, c.id).toBeDefined(); expect([s.number, s.name]).toEqual([c.number, c.name]); }
});
it('has every open travel stop on a district\'s card, those of a story\'s own ground too: no other list leads there', () => {
  for (const c of CARDS.filter((q) => q.open && Object.keys(q.stops ?? {}).length)) expect(SHEETS[c.onMap ?? c.partOf ?? c.id], c.id).toBeDefined();
});
/** a bit wider than the real letters */
const letters = (dpr: number) => (t: string, size: number): number => t.length * size * dpr * 0.54;
const PAPERS = { desktop: { w: 1200, h: 620, dpr: 1 }, laptop: { w: 920, h: 540, dpr: 1 }, sharp: { w: 1840, h: 1080, dpr: 2 }, phone: { w: 1050, h: 1350, dpr: 3 }, sideways: { w: 1560, h: 840, dpr: 3 } };
it.each(Object.entries(PAPERS))('sets no two names on each other, and leaves none out: %s', (_, paper) => {
  const ids = Object.keys(SHEETS), one = ['dragon-gate', 'red-door', 'west-market', 'night-market', 'station-road', 'new-tower'], small = paper.w / paper.dpr < 620, bad: string[] = [];
  for (const open of [['dragon-gate'], one, ids]) for (const at of ids) for (const floor of small ? [SHEETS[at]!.floor] : [0, 1, 2, 3]) {
    const him = { ...middle(SHEETS[at]!), floor: SHEETS[at]!.floor, facing: 0, district: at }, stops = open.map((id) => ({ id, name: id, district: id, at: middle(SHEETS[id]!)}));
    const parts = [0, 1, 2, 3].map((i) => (i === floor ? (small ? 4.2 : 1.7) : 1)), set: Name[] = names(paper, parts, floor, { open, him, goal: { district: one[3]!, name: '' }, stops }, letters(paper.dpr)), said = `${at}, floor ${floor}, ${open.length} open: `;
    for (const [i, a] of set.entries()) for (const b of set.slice(i + 1)) if (touch(a, b)) bad.push(`${said}${a.name} on ${b.name}`);
    for (const id of ids) if ((!small || SHEETS[id]!.floor === floor) && !set.some((n) => n.id === id && !n.dot)) bad.push(`${said}no ${id}`);
  }
  expect([...new Set(bad)]).toEqual([]);
});
it('puts a height on the right one of its four floors', () => {
  expect([80, 0, -58, -200].map(floorAt)).toEqual([0, 1, 2, 3]); expect(middle(SHEETS['dragon-gate']!).z).toBeGreaterThan(70);
});
it('warns a beginner of every district far above him but the one that is only a way through, and nobody of level 20', () => {
  const none = (): boolean => false; let warned = 0;
  for (const [id, s] of all) { const is = warnsOf(id, none, 1); if (is) warned++; expect(is, id).toBe(s.levels[0] > 4 && !s.part); expect(warnsOf(id, none, 20), id).toBe(false); }
  expect(warned).toBeGreaterThan(10); expect(warnsOf('no such place', none, 1)).toBe(false); expect(warnsOf('new-tower', () => true, 1)).toBe(true);
});
it('warns of a district whose weakest foes are more than 3 levels above him, and of no other', () => {
  const none = (): boolean => false; expect(farAbove(levelsOf('engine-row', none), 7)).toBe(true);
  for (const [id, { levels: [low] }] of all) { expect(farAbove(levelsOf(id, none), low - 4), id).toBe(true); expect(farAbove(levelsOf(id, none), low - 3), id).toBe(false); expect(farAbove(levelsOf(id, none), low + 5), id).toBe(false); }
  // (the Night Market is another place after the quest that changes it; and outside the districts there is nothing to warn of)
  expect(levelsOf('night-market', () => true)).not.toEqual(levelsOf('night-market', none)); expect(farAbove(levelsOf('no such place', none), 1)).toBe(false);
});
