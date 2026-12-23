import { expect, it } from 'vitest';
import { SEEN } from '../../pages/one/missions';
import type { Zone } from '../../src/zone/open';
import ways from '../../src/zone/open/ways';
import { metAt, OVER, STORY } from '../../src/zone/reach';

const quests = import.meta.glob<{ level: number }>('../../story/quests/m*.json', { eager: true, import: 'default' });
it('knows how high the story leads: raise STORY on the day the next mission is let in', () => { expect(STORY).toBe(quests[`../../story/quests/${SEEN.at(-1)}.json`]!.level); });
it('keeps a place of high levels within reach of who comes early, and as written once the story leads there', () => {
  expect(metAt(18, 8, 7)).toBe(8 + OVER); expect(metAt(18, 16, 7)).toBe(18); expect(metAt(18, 8, 18)).toBe(18); expect(metAt(3, 1, 7)).toBe(3);
});
it('says over a way down at which level he will meet its people, and says it anew when he has risen', () => {
  const at = { x: 0, y: 0, z: 0 }, haul = { level: 8 }, words: string[] = [], names: string[] = [];
  const o = { place: 'a', haul, ground: { spots: {}, ways: [{ id: 'down', from: at, name: 'the cellar', level: 18, to: 'cellar' }] }, marks: (m: { name: string }[]) => names.push(m[0]!.name), offers: (x: { word: string }[]) => words.push(x[0]!.word), goes: () => {} } as unknown as Zone;
  const on = ways.begin(o)!; on.tick(); haul.level = 9; on.tick(); on.tick();
  expect(names).toEqual([`the cellar, level ${8 + OVER}`, `the cellar, level ${9 + OVER}`]); expect(words).toEqual(names.map((n) => `Go to ${n}`));
});
