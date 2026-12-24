// Six Hundred and Eleven in the city, as far as numbers can say: its steps are done in their order, its places are where they should be, and the way home carries him from roof to roof.
// How it plays is for the walk by keys (tools/walks/six-hundred-and-eleven.mjs).
import { expect, it } from 'vitest';
import { INSIDE } from '../../pages/one/missions';
import type { Playing } from '../../pages/one/types';
import { heap } from '../../src/kit/bouts/heap';
import { M7 } from '../../src/one/m7/beats';
import { gives } from '../../src/one/m7/glide';
import { wayUp } from '../../src/one/m7/heap';
import { STOPS } from '../../src/one/m7/lift';
import { CHANGING, DEEP, FRAMED, FRAMED_MARKS, HEAP, HEAP_MARKS, HOIST, HUT_FRONT, LAMPS, LINE, LINE_MARKS, PLANK, RAILS, ROOFS } from '../../src/one/m7/where';
import { parts, story } from '../../src/one/stories/city/six-hundred-and-eleven';
import { story as book } from '../../src/zone/book';
import { CARDS } from '../../src/zone/city/district';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { finishes, ticks } from '../../src/zone/stories/ticks';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm7', tools = (visit: Visit): Tools => ({ o: { visit, game: {} }, scene() {} }) as unknown as Tools;
type P = { x: number; y: number; z: number };
const within = (id: string, p: P): boolean => { const { min: a, max: b } = CARDS.find((c) => c.id === id)!.box; return p.x >= a.x && p.x <= b.x && p.y >= a.y && p.y <= b.y && p.z >= a.z && p.z <= b.z; };
const begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 7; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };

it('played from its first beat to its last every step is done in its turn, and the quest is over', () => {
  const visit = begun(), { quests } = visit, done: string[] = [], all = parts(tools(visit), {} as never); expect(all.map((p) => p.id)).toEqual(M7.map((b) => b.id));
  const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); if (s === 'forty') quests.choose(ID, s, 'wave'); else ticks(visit, ID, s); done.push(s); } });
  let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); expect(done).toEqual(book().get(ID)!.steps.map((s) => s.id)); expect(quests.done(ID)).toBe(true);
});
it('has a place for each of its steps', () => { for (const s of book().get(ID)!.steps) expect(Object.keys(story.acts!), s.id).toContain(s.id); });
it('stands on the terrace before Red Door, and comes home to it', () => {
  for (const [d, marks] of [[HEAP, HEAP_MARKS], [LINE, LINE_MARKS], [FRAMED, FRAMED_MARKS]] as const) for (const [name, m] of Object.entries(marks)) expect(within('red-door', d.to(m.at.x, m.at.y, m.at.z)), name).toBe(true); expect(within('red-door', HUT_FRONT)).toBe(true);
});
it('lays the plank to the roof of the car: near enough for one leap, and not below it', () => {
  const end = HEAP.to(PLANK.x, PLANK.high, PLANK.z2), on = RAILS.from(end); expect(on.y).toBeGreaterThan(0); expect(on.y).toBeLessThan(3); expect(Math.hypot(Math.max(0, Math.abs(on.x) - 3), Math.max(0, Math.abs(on.z) - 4))).toBeLessThan(3);
});
it('leads up the treads to the boards, and never under their edge', () => {
  const { at } = HEAP_MARKS.talk!, /* (the slope, and the boards that lie level on it) */ hill = (p: P): number => (Math.abs(p.x - 9) < 1.3 && Math.abs(p.z - 9.8) < 0.85 && p.y > 4.4 ? 5.35 : Math.max(0, (16 - p.z) * 0.76));
  for (const from of [HEAP_MARKS.start!.at, { x: 9.3, y: 4.2, z: 11 }, { x: 13.4, y: 0, z: 19 }, { x: 10, y: 1, z: 14.6 }]) { const p = { ...from }; let under = false; for (let i = 0; i < 3000 && Math.hypot(p.x - at.x, p.z - at.z) > 0.3; i++) { const to = wayUp(p, at), d = Math.hypot(to.x - p.x, to.z - p.z) || 1; p.x += ((to.x - p.x) / d) * 0.05; p.z += ((to.z - p.z) / d) * 0.05; p.y = hill(p); if (i > 100 && p.x < 10.3 && p.y < 4.3) under = true; } expect(Math.hypot(p.x - at.x, p.z - at.z), JSON.stringify(from)).toBeLessThan(0.31); expect(under).toBe(false); }
});
it('goes up past bridges the city has, to the head of the rails', () => { expect(STOPS).toEqual([...STOPS].sort((a, b) => a - b)); expect(RAILS.at.y + STOPS.at(-1)!).toBeLessThan(CHANGING.at.y); });
it('keeps its two closed places out of each other and of the kit', () => { const [{ frame = [] }] = heap(); expect(frame.length).toBeGreaterThan(0); expect(CHANGING.at.y - DEEP.at.y).toBeGreaterThan(200); });
it('comes down from the hoist over three roofs, each within what the umbrella gives', () => {
  let from: P = RAILS.to(HOIST.x, HOIST.y, HOIST.z); for (const [i, r] of ROOFS.entries()) {
    const long = Math.hypot(r.x - from.x, r.z - from.z), drop = from.y - r.y; expect(drop, `roof ${i + 1}`).toBeGreaterThan(20); expect(long / drop, `roof ${i + 1}`).toBeLessThan(2); expect(Math.hypot(LAMPS[i]!.x - r.x, LAMPS[i]!.z - r.z)).toBeLessThan(r.r + 1);
    /* the law of his fall itself, from the edge to the middle */ let y = drop, d = long, t = 0; for (; t < 60 && y > 0; t += 1 / 60) { const { down, on } = gives(y, d, t); y -= down / 60; d = Math.max(0, d - (7 * on) / 60); } expect(d, `roof ${i + 1}: so far from its middle he is down`).toBeLessThan(r.r); from = r;
  }
});
it('whoever comes in at its end has it done all the same', () => { const visit = begun(), { quests } = visit; for (const id of ['lift', 'knocking', 'missing', 'fei', 'faces']) ticks(visit, ID, id); expect(quests.choose(ID, 'forty', 'home')).toBe(true); finishes(visit, ID); expect(quests.done(ID)).toBe(true); });
it('is shut until the missions before it play in the city', () => { if (!INSIDE.includes('m6')) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
