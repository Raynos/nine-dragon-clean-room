// Whoever has fallen off the net of The Goddess Wants Duck is shown the way up again, round the temple and over the two cages. (24 December 2026: the arrow lay straight through the square's opening, and he fell into the market)
import { expect, it } from 'vitest';
import { rises, story } from '../../src/one/stories/dragon-gate/the-goddess-wants-duck';
import { story as book } from '../../src/zone/book';
import { Way } from '../../src/zone/stories/way';

const quest = book().get(story.quest)!, gap = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
it('every step up there has a way', () => {
  const up = quest.steps.filter((s) => story.acts?.[s.id] ? s.id !== 'down' : typeof s.goal.talk === 'string' && /choi|quiet|thief/.test(s.id)).map((s) => s.id); expect(up).toContain('fight'); expect(up).toContain('thief');
  expect(up.filter((id) => !story.ways?.[id])).toEqual([]); expect(Object.keys(story.ways!).filter((id) => !quest.steps.some((s) => s.id === id))).toEqual([]);
});
it('from the square to the lane, up the cages one by one, and over the net to Choi', () => {
  const way = new Way(story.ways!.thief!), all = story.ways!.thief!, choi = all.at(-1)!; expect(way.over({ x: 0, y: 250, z: 100 })).toBe(false); expect(way.next({ x: 0, y: 250, z: 100 }).y).toBeLessThan(251);
  for (const [i, c] of all.entries()) if (i + 1 < all.length) expect(gap(way.next(c, 0.5), all[i + 1]!), `after corner ${i}`).toBeLessThan(0.01);
  /* (on the net, wherever he stands: to Choi, and never down into the lane) */ for (const x of [-3, 0, 2]) for (const z of [144.5, 146.6, 149]) expect(gap(way.next({ x, y: 256.7, z }), choi), `${x} ${z}`).toBeLessThan(0.01);
});
it('and in the fight the next hold, until he is up', () => {
  expect(rises({ x: -8.6, y: 250, z: 147.8 })!.y).toBeCloseTo(252.35); expect(rises({ x: -8.7, y: 252.4, z: 150.5 })!.y).toBeCloseTo(254.55); expect(rises({ x: -6.3, y: 254.6, z: 150.4 })!.y).toBeCloseTo(256.7); expect(rises({ x: 0, y: 256.7, z: 146 })).toBeNull();
});
