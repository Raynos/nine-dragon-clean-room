import { expect, it } from 'vitest';
import { INSIDE } from '../../pages/one/missions';
import type { Zone } from '../../src/zone/open';
import ways from '../../src/zone/open/ways';
import { matched, metAt, OVER, STORY } from '../../src/zone/reach';

const quests = import.meta.glob<{ level: number }>('../../story/quests/m*.json', { eager: true, import: 'default' });
it('is never behind the story: raise STORY on the day a mission above it is let in', () => { for (const id of INSIDE) expect(STORY, id).toBeGreaterThanOrEqual(quests[`../../story/quests/${id}.json`]!.level); });
it('keeps a place of high levels within reach of who comes early, and as written once the story leads there', () => {
  expect(metAt(18, 8, 7)).toBe(8 + OVER); expect(metAt(18, 16, 7)).toBe(18); expect(metAt(18, 8, 18)).toBe(18); expect(metAt(3, 1, 7)).toBe(3);
});
it('sets a gang one above him where it is written at least three higher, never over what is written, and not for a beginner', () => {
  expect([4, 7, 9, 10, 11, 12, 15].map((his) => matched(12, his) - his)).toEqual([1, 1, 1, 0, 0, 0, -3]); expect([1, 2, 3].map((his) => matched(8, his) - his)).toEqual([0, 0, 0]);
  expect(matched(12, 7, true), 'a hard one is that anyway, and no more').toBe(8); expect(matched(12, 11, true)).toBe(12); expect(matched(12, 12, true)).toBe(12);
  expect([matched(12, 7, false, true), matched(12, 7, true, true)], 'with an elite').toEqual([7, 8]);
  for (let his = 2; his <= 20; his++) expect(matched(12, his), 'it never comes down when he rises').toBeGreaterThanOrEqual(matched(12, his - 1));
});
it('says over a way down at which level he will meet its people, and says it anew when he has risen', () => {
  const at = { x: 0, y: 0, z: 0 }, haul = { level: 8 }, words: string[] = [], names: string[] = [];
  const o = { place: 'a', haul, ground: { spots: {}, ways: [{ id: 'down', from: at, name: 'the cellar', /* (above whatever the story leads to) */ level: 30, to: 'cellar' }] }, marks: (m: { name: string }[]) => names.push(m[0]!.name), offers: (x: { word: string }[]) => words.push(x[0]!.word), goes: () => {} } as unknown as Zone;
  const on = ways.begin(o)!; on.tick(); haul.level = 9; on.tick(); on.tick();
  expect(names).toEqual([`the cellar, level ${8 + OVER}`, `the cellar, level ${9 + OVER}`]); expect(words).toEqual(names.map((n) => `Go to ${n}`));
});
