// The ninth mission's beats in the city against the real story file: every step is done in its turn. And the buttons under the cup: they lie side by side, or nobody could count them.
import { expect, it } from 'vitest';
import { INSIDE } from '../../pages/one/missions';
import type { Playing } from '../../pages/one/types';
import { Rng } from '../../src/core/rng';
import { M9 } from '../../src/one/m9/beats';
import { places } from '../../src/one/m9/folk';
import { ROOM } from '../../src/one/m9/room';
import { COUNT, strewn } from '../../src/one/m9/staged';
import { parts, story } from '../../src/one/stories/city/goodnight';
import { story as book } from '../../src/zone/book';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { ticks } from '../../src/zone/stories/ticks';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm9';
it('played from its first beat to its last every step is done in its turn', () => {
  const visit = new Visit(new City(null), null), { quests } = visit, done: string[] = []; for (let i = 1; i < 9; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true);
  const all = parts({ o: { visit, game: {} }, scene() {} } as unknown as Tools, { at: { street: {} } } as never); expect(all.map((p) => p.id)).toEqual(M9.map((b) => b.id));
  const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(ticks(visit, ID, s), s).toBe(true); done.push(s); } });
  let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); expect(done).toEqual(book().get(ID)!.steps.map((s) => s.id)); expect(quests.done(ID)).toBe(true);
});
it('has an act for every step, and is shut until the missions before it play in the city', () => { expect(Object.keys(story.acts!).sort()).toEqual(book().get(ID)!.steps.map((s) => s.id).sort()); if (!INSIDE.includes('m8')) expect(INSIDE).not.toContain(ID); });
it('strews as many buttons as it says, and every number left over comes up', () => {
  const left = new Set<number>(); for (let s = 1; s <= 80; s++) { const rng = new Rng(s), n = COUNT.least + Math.floor(rng.next() * (COUNT.more + 1)), all = strewn(n, rng); expect(all).toHaveLength(n); left.add(n % 4); }
  expect(left.size).toBe(4);
});
it('has nobody standing on the floor where they fight, or in the wall', () => { for (const { x, z } of places()) { expect(Math.abs(x) > ROOM.hx || Math.abs(z) > ROOM.hz).toBe(true); expect(Math.abs(x)).toBeLessThan(ROOM.wide - 0.3); expect(Math.abs(z)).toBeLessThan(ROOM.deep - 0.3); } });
