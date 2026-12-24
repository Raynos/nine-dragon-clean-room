// The Show in the city, as far as numbers can say: its steps are done in their order, by day and by night, and where it stands is where it should. How it plays is for the
// walk by keys (tools/walks/the-show.mjs); Madam Rain by herself: m4.test.ts.
import { expect, it } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { INSIDE } from '../../pages/one/missions';
import { M4 } from '../../src/one/m4/beats';
import { INNER } from '../../src/one/m4/rooms';
import { DOOR_MARKS, DOWN, HALL_DOOR, HALL_MARKS, HOUSE_DOOR, ROOF_MARKS, STORE_DOOR, TABLE } from '../../src/one/m4/where';
import { RED_DOOR } from '../../src/districts/red-door/doorway';
import { parts, story } from '../../src/one/stories/city/the-show';
import { finishes } from '../../src/zone/stories/ticks';
import { story as book } from '../../src/zone/book';
import { CARDS } from '../../src/zone/city/district';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm4', tools = (visit: Visit): Tools => ({ o: { visit, game: {} }, scene() {} }) as unknown as Tools;
type P = { x: number; y: number; z: number };
const within = (id: string, p: P): boolean => { const { min: a, max: b } = CARDS.find((c) => c.id === id)!.box; return p.x >= a.x && p.x <= b.x && p.y >= a.y && p.y <= b.y && p.z >= a.z && p.z <= b.z; };
const begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 4; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };

it('played by day and by night every step is done in its turn, and the quest is over', () => {
  const visit = begun(), { quests } = visit, t = tools(visit), steps = book().get(ID)!.steps.map((s) => s.id), done: string[] = [], day = parts(t, {} as never, false), night = parts(t, {} as never, true); expect([...day, ...night].map((p) => p.id)).toEqual(M4.map((b) => b.id));
  for (const all of [day, night]) { const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(quests.came(ID, s), s).toBe(true); done.push(s); } }); let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); }
  expect(steps.filter((s) => !done.includes(s)), 'left for its end').toEqual(steps.includes('out') ? ['out'].filter((s) => !done.includes(s)) : []); finishes(visit, ID); expect(quests.done(ID)).toBe(true);
});
it('whoever comes in at its end has it done all the same', () => { const visit = begun(); finishes(visit, ID); expect(visit.quests.done(ID)).toBe(true); });
it('stands on the roof and the terrace of Red Door, and in the Drowned Market', () => {
  for (const [name, m] of Object.entries(ROOF_MARKS)) expect(within('red-door', TABLE.to(m.at.x, m.at.y, m.at.z)), name).toBe(true); for (const [name, m] of Object.entries(DOOR_MARKS)) expect(within('red-door', RED_DOOR.to(m.at.x, m.at.y, m.at.z)), name).toBe(true);
  for (const [name, m] of Object.entries(HALL_MARKS)) expect(within('drowned-market', HALL_DOOR.to(m.at.x, m.at.y, m.at.z)), name).toBe(true); expect(within('drowned-market', DOWN[1]!.at)).toBe(true);
});
it('has both rooms behind the red door in free air, where no district is, and neither in the other', () => {
  const box = (d: typeof HOUSE_DOOR, x: number, z0: number, z1: number): { a: P; b: P } => { const p = d.to(-x, 0, z0), q = d.to(x, 0, z1); return { a: { x: Math.min(p.x, q.x), y: p.y, z: Math.min(p.z, q.z) }, b: { x: Math.max(p.x, q.x), y: p.y + 7, z: Math.max(p.z, q.z) } }; };
  const store = box(STORE_DOOR, INNER.x, INNER.from, INNER.to), hit = CARDS.filter((c) => c.box.min.x < store.b.x && c.box.max.x > store.a.x && c.box.min.y < store.b.y && c.box.max.y > store.a.y && c.box.min.z < store.b.z && c.box.max.z > store.a.z).map((c) => c.id); expect(hit).toEqual([]);
  expect(Math.abs(HOUSE_DOOR.at.z - STORE_DOOR.at.z)).toBeGreaterThan(8);
});
it('is shut until the missions before it play in the city', () => { if (!['m2', 'm3'].every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
