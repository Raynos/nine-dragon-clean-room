import { expect, it } from 'vitest';
import { SEEN } from '../../pages/one/missions';
import { metAt, OVER, STORY } from '../../src/zone/reach';

const quests = import.meta.glob<{ level: number }>('../../story/quests/m*.json', { eager: true, import: 'default' });
it('knows how high the story leads: raise STORY on the day the next mission is let in', () => { expect(STORY).toBe(quests[`../../story/quests/${SEEN.at(-1)}.json`]!.level); });
it('keeps a place of high levels within reach of who comes early, and as written once the story leads there', () => {
  expect(metAt(18, 8, 7)).toBe(8 + OVER); expect(metAt(18, 16, 7)).toBe(18); expect(metAt(18, 8, 18)).toBe(18); expect(metAt(3, 1, 7)).toBe(3);
});
