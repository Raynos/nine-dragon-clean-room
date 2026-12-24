// Which missions there are to play in the city stands in one list (INSIDE, pages/one/missions.ts), and all else follows it: their stories, and what the tracker names after the last of them.
import { expect, it } from 'vitest';
import { INSIDE } from '../../pages/one/missions';
import { story as book } from '../../src/zone/book';
import { shut } from '../../src/zone/open/stories';
import { ALL as ONWARD } from '../../src/zone/open/onward';
import type { Story } from '../../src/zone/stories/story';

const files = import.meta.glob<{ story: Story }>('../../src/one/stories/city/*.ts');
it('they open one after the other, from the first, and each has its story', async () => {
  expect([...INSIDE]).toEqual(INSIDE.map((_, i) => `m${i + 1}`)); const has = (await Promise.all(Object.values(files).map((get) => get()))).map((f) => f.story.quest); for (const id of INSIDE) expect(has, id).toContain(id);
}, 60_000);
it('a mission is shut until it is in that list, whatever its file says; a side story says so itself', () => {
  for (const { id } of book().quests.filter((q) => /^m\d+$/.test(q.id))) for (const untried of [undefined, true] as const) expect(shut({ quest: id, untried }), id).toBe(!INSIDE.includes(id));
  expect(shut({ quest: 'the-odds' })).toBe(false); expect(shut({ quest: 'the-odds', untried: true })).toBe(true);
});
it('after the last of them the tracker names a goal, until the next one opens', () => { expect(ONWARD.filter((x) => x.after === INSIDE.at(-1) && !x.job)).toHaveLength(1); expect(ONWARD.every((x) => !x.before || !INSIDE.includes(x.before))).toBe(true); });
