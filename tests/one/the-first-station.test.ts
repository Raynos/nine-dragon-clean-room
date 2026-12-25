// The First Station in the city, as far as numbers can say: its steps are done in their order, and where he is put he stands in the two parts of the station. How it plays is
// for the walk by keys (tools/walks/the-first-station.mjs).
import { expect, it } from 'vitest';
import type { Game, Mark, Playing } from '../../pages/one/types';
import { INSIDE } from '../../pages/one/missions';
import { RUNS } from '../../src/districts/first-station-wheels/runs';
import { M12 } from '../../src/one/m12/beats';
import { SPOTS } from '../../src/one/m12/hall';
import { beside, BY, STAY } from '../../src/one/m12/supper';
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
it('lets whoever goes back to the telephone hear Wen, and holds up nobody else', () => {
  const at = { x: 0, y: SPOTS.phone.y, z: 0 }, said: string[] = [], talk = { hands: 'none', tick: () => 'done', stop() {} } as unknown as Playing, goal = { x: 9, y: 0, z: 9 }; let main = 0;
  const game = { hero: { pos: at, facing: 0 }, scene: { add() {} }, extras: new Set(), light: {}, line: null, put: (m: Mark) => { Object.assign(at, m.at); }, talk: (id: string) => { said.push(id); return talk; } } as unknown as Game;
  const p = beside(() => ({ hands: 'walk', to: goal, tick: () => (++main > 2 ? 'done' : 'on'), stop() {} }) as unknown as Playing, { id: 'rings-only', first: 'wen', at: SPOTS.phone, word: 'Look', from: { at: SPOTS.phone, facing: 0 }, there: { wen: [0, 0, 0] } })({ game } as never) as Playing & { to?: unknown };
  expect(p.use!()).toBeNull(); expect(p.to).toBe(goal); expect(p.tick(.1)).toBe('on'); Object.assign(at, SPOTS.phone); p.use!()!.press(); expect(said).toEqual(['m12/rings-only']); expect(p.hands).toBe('none');
  expect(p.tick(.1)).toBe('on'); expect(main).toBe(1); /* (heard once, and it goes on where it was) */ expect(p.use!()).toBeNull(); expect(p.hands).toBe('walk'); expect(p.tick(.1)).toBe('on'); expect(p.tick(.1)).toBe('done'); p.stop();
});
it('lets nobody wait for the two who stay in the hall afterwards', () => {
  const visit = new Visit(new City(null), null), t = { o: { visit, near: () => false, game: { marks: {}, light: {} } } } as unknown as Tools; story.begin!(t); const a = story.after!(t, true); a.tick!(.1); expect(a.offers!()).toEqual([]); expect(a.to!()).toBeNull();
  for (const p of [STAY.wen, STAY.yip, BY.wen.at, BY.yip.at]) expect(inside(p)).toBe(true);
});
it('puts him only where the station has its floors', () => {
  const put: Mark[] = [], g = { marks: {}, light: {}, put: (m: Mark) => { put.push(m); } } as unknown as Game, o = { visit: new Visit(new City(null), null), game: g }; story.begin!({ o } as unknown as Tools); expect(RUNS.open).toBe(0); expect(put).toHaveLength(0);
});
it('is shut until the missions before it play in the city', () => { const before = Array.from({ length: 10 }, (_, i) => `m${i + 2}`); if (!before.every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
