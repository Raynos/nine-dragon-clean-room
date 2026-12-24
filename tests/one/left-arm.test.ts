// Left Arm in the city, as far as numbers can say: its steps are done in their order, its rooms have floor where he is put, its people stand in the White Wards, and whoever has
// their day off is gone and comes back. How it plays is for the walk by keys (tools/walks/left-arm.mjs).
import { describe, expect, it } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { INSIDE } from '../../pages/one/missions';
import { HUSH } from '../../src/kit/hush';
import { card } from '../../src/districts/white-wards/card';
import { people } from '../../src/districts/white-wards/people';
import { Set4 } from '../../src/look/hall/build';
import { BAGS, Squeeze } from '../../src/one/m14/bags';
import { M14 } from '../../src/one/m14/beats';
import { MARKS as ON, still as corridor } from '../../src/one/m14/long';
import { MARKS as BEDS, still as ward } from '../../src/one/m14/night';
import { MARKS } from '../../src/one/m14/ring';
import { solidsOf } from '../../src/one/m14/rooms';
import { WARD_AT, WHITE_AT } from '../../src/one/m14/where';
import { MARKS as TILES, still as white } from '../../src/one/m14/white';
import { OFF, parts, story } from '../../src/one/stories/city/left-arm';
import { story as book } from '../../src/zone/book';
import { Beats } from '../../src/zone/stories/beats';
import storyPart from '../../src/zone/parts/story';
import type { Tools } from '../../src/zone/stories/story';
import { finishes, ticks } from '../../src/zone/stories/ticks';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm14', tools = (visit: Visit): Tools => ({ o: { visit, game: {} }, scene() {} }) as unknown as Tools;
const begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 14; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };

it('played from start to end every step is done in its turn, with the cut across his palm on the way', () => {
  const visit = begun(), { quests } = visit, t = tools(visit), steps = book().get(ID)!.steps.map((s) => s.id), named = M14.flatMap((b) => ('step' in b ? [b.step as string] : [])); expect(named).toEqual(steps);
  const all = parts(t, {} as never); expect(all.map((p) => p.id)).toEqual(M14.map((b) => b.id));
  const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(ticks(visit, ID, s), s).toBe(true); } }); let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60);
  expect(is).toBe('done'); expect(quests.done(ID)).toBe(true); expect(visit.file.mine.get(storyPart).flags).toContain('tao-palm-cut');
});
it('whoever comes in at its end has it done all the same', () => { const visit = begun(); expect(finishes(visit, ID)).toBe(true); expect(visit.quests.done(ID)).toBe(true); });
describe('its places', () => {
  it('begin on the street of the White Wards', () => { const { min: a, max: b } = card.box; for (const [name, { at: p }] of Object.entries(MARKS)) expect(p.x >= a.x && p.x <= b.x && p.y >= a.y && p.y <= b.y && p.z >= a.z && p.z <= b.z, name).toBe(true); });
  it('have floor in the rooms where he is put', () => {
    const rooms = [...Object.values(BEDS).map((m) => [solidsOf(ward, WARD_AT), WARD_AT.to(m.at.x, m.at.y, m.at.z)] as const), ...Object.values(TILES).map((m) => [solidsOf(white, WHITE_AT), WHITE_AT.to(m.at.x, m.at.y, m.at.z)] as const), ...Object.values(ON).map((m) => [corridor(new Set4()), m.at] as const)];
    for (const [all, p] of rooms) { const near = all.filter((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = p.x - b.x, dz = p.z - b.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < b.hx && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < b.hz; }), top = Math.max(...near.filter((b) => b.y + b.hy < p.y + 0.4).map((b) => b.y + b.hy)); expect(Math.abs(p.y - top), JSON.stringify(p)).toBeLessThan(0.3); expect(near.some((b) => b.y + b.hy > p.y + 0.5 && b.y - b.hy < p.y + 1.7), 'nothing where he stands').toBe(false); }
  });
  it('take only people out of the street who live there', () => { const live = new Set([...people.stands, ...people.rounds].map((p) => `white-wards/${p.id}`)); for (const id of OFF) expect(live.has(id), id).toBe(true); });
});
describe('the bags', () => {
  it('counts one squeeze a click, and none in between', () => {
    const s = new Squeeze(), dt = 1 / 60; let t = 0.6; for (let i = 0; i < 60 * 40 && !s.done; i++) { const was = t; t = (t + dt) % HUSH.every; s.tick(t, dt); if (t < was) { expect(s.press(t)).toBe(true); expect(s.press(t)).toBe(false); } } expect(s.n).toBe(BAGS.many);
    const c = new Squeeze(); for (let i = 0; i < 5; i++) { c.tick(1.2, dt); expect(c.press(1.2)).toBe(false); } expect(c.n).toBe(0);
  });
});
it('is shut until the missions before it play in the city', () => { const before = Array.from({ length: 12 }, (_, i) => `m${i + 2}`); if (!before.every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
