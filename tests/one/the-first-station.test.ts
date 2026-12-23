// The First Station in the city, as far as numbers can say: its steps are done in their order, and where he is put he stands in the two parts of the station. How it plays is
// for the walk by keys (tools/walks/the-first-station.mjs).
import { expect, it } from 'vitest';
import type { Game, Mark, Playing } from '../../pages/one/types';
import { INSIDE } from '../../pages/one/missions';
import { RUNS } from '../../src/districts/first-station-wheels/runs';
import { M12 } from '../../src/one/m12/beats';
import { parts, story, ticks } from '../../src/one/stories/city/the-first-station';
import { story as book } from '../../src/zone/book';
import { CARDS } from '../../src/zone/city/district';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm12', inside = (p: { x: number; y: number; z: number }): boolean => CARDS.filter((c) => c.id.startsWith('first-station')).some(({ box: { min: a, max: b } }) => p.x > a.x && p.x < b.x && p.y > a.y && p.y < b.y && p.z > a.z && p.z < b.z);
const tools = (visit: Visit): Tools => ({ o: { visit, game: {} }, scene() {} }) as unknown as Tools;

it('played from the knock to the cable every step is done in its turn, and the quest is over', () => {
  const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 12; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true);
  const t = tools(visit), all = parts(t, {} as never), steps = book().get(ID)!.steps.map((s) => s.id), done: string[] = []; expect(all.map((p) => p.id)).toEqual(M12.map((b) => b.id));
  const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { const now = quests.step(ID)!; expect(now.id).toBe(s); done.push(s); ticks(t, s); if (now.goal.do === 'beat') { /* (the quest sees with the next tick of the city who is beaten) */ expect(visit.won.camps).toContain(now.goal.foes); quests.save.on[ID] = steps[steps.indexOf(s) + 1]!; } } });
  let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); expect(done).toEqual(steps); expect(quests.done(ID)).toBe(true);
});
it('begins at the back door and is led to places in the station', () => { for (const [name, p] of Object.entries(story.places)) expect(inside(p), name).toBe(true); });
it('puts him only where the station has its floors', () => {
  const put: Mark[] = [], g = { marks: {}, light: {}, put: (m: Mark) => { put.push(m); } } as unknown as Game, o = { visit: new Visit(new City(null), null), game: g }; story.begin!({ o } as unknown as Tools); expect(RUNS.open).toBe(0); expect(put).toHaveLength(0);
});
it('is shut until the missions before it play in the city', () => { const before = Array.from({ length: 10 }, (_, i) => `m${i + 2}`); if (!before.every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
