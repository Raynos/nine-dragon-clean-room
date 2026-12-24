// The Gate in the city, as far as numbers can say: its steps are done in their order, and where it stands is where it should. How it plays is for the walk by keys (tools/walks/the-gate.mjs);
// Master Lo by herself: m10-lo.test.ts; Zhen: m10-gate.test.ts.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { INSIDE } from '../../pages/one/missions';
import type { Playing } from '../../pages/one/types';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/foundry/card';
import { DRUM, HALL, LEAF, PIT, inHall } from '../../src/districts/foundry/hall';
import { RUNS } from '../../src/districts/foundry/runs';
import { FLOOR } from '../../src/districts/foundry/where';
import { M10 } from '../../src/one/m10/beats';
import { MARKS as YARD_MARKS, YARD } from '../../src/one/m10/gate';
import { MARKS as ROOM_MARKS, ROOM } from '../../src/one/m10/room';
import { BEGINS, DOOR, MEN, near } from '../../src/one/m10/street';
import { GATE_YARD, LO_ROOM } from '../../src/one/m10/where';
import { Works } from '../../src/one/m10/works';
import { parts, story, Tunnel } from '../../src/one/stories/city/the-gate';
import { builtCity, type Packed } from '../../src/page/city-file';
import storyPart from '../../src/zone/parts/story';
import { story as book } from '../../src/zone/book';
import { CARDS, inside } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { finishes, ticks } from '../../src/zone/stories/ticks';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm10', begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 10; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };
const at = (p: { x: number; y: number; z: number }) => ({ ...p, hx: 0, hy: 0, hz: 0 });

it('played from its first beat to its last every step is done in its turn, and he has the new sword', () => {
  const visit = begun(), { quests } = visit, done: string[] = [], all = parts({ o: { visit, game: {} }, scene() {} } as unknown as Tools, { city: {} } as never); expect(all.map((p) => p.id)).toEqual(M10.map((b) => b.id));
  const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(ticks(visit, ID, s), s).toBe(true); done.push(s); } });
  let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); expect(done).toEqual(book().get(ID)!.steps.map((s) => s.id)); expect(quests.done(ID)).toBe(true);
  expect(visit.file.mine.get(storyPart).flags).toEqual(expect.arrayContaining(['tao-sword-new', 'zhen-sash-half', 'zhen-cheek-cut']));
});
it('whoever comes in at its end has it done all the same', () => { const visit = begun(); expect(finishes(visit, ID)).toBe(true); expect(visit.quests.done(ID)).toBe(true); });
it('has an act for every step, and stands where the Foundry is walked on', () => {
  expect(Object.keys(story.acts!).sort()).toEqual(book().get(ID)!.steps.map((s) => s.id).sort());
  for (const p of [BEGINS.at, DOOR.at, ...MEN, ...['start', 'roller', 'before', 'fight', 'pump', 'lip', 'under'].map((k) => { const m = YARD_MARKS[k]!.at; return GATE_YARD.to(m.x, m.y, m.z); })]) expect(card.walk!.some((w) => inside(at(p), w)), JSON.stringify(p)).toBe(true);
  expect(near(BEGINS.at)).toBe(true); expect(near(card.spots.end!.at)).toBe(false); expect(near(card.spots.gate!.at)).toBe(true);
});
it('has its yard in the hall: the leaf, the roller and the pit lie where her fight thinks they are', () => {
  const [x, y, z] = inHall(HALL.axis, 0), p = GATE_YARD.from({ x, y, z }); expect(Math.hypot(p.x, p.y, p.z)).toBeLessThan(1e-6); const q = GATE_YARD.from(Object.fromEntries(inHall(HALL.axis + 3, 5).map((v, i) => ['xyz'[i], v])) as never); expect(q.x).toBeCloseTo(3); expect(q.z).toBeCloseTo(5); expect(GATE_YARD.at.y).toBe(FLOOR);
  expect(LEAF.x0 - HALL.axis).toBeCloseTo(-YARD.leaf.hx); expect(LEAF.x1 - HALL.axis).toBeCloseTo(YARD.leaf.hx); expect(DRUM.x - HALL.axis).toBeCloseTo(YARD.drum.x); expect(DRUM.z).toBeCloseTo(YARD.drum.z); expect(PIT.x1 - HALL.axis).toBeGreaterThan(YARD.pit.x1 - 0.1); expect(PIT.x1 - HALL.axis).toBeLessThan(YARD.pit.x1 + 0.5);
});
it('lifts the leaf while it is played, brings it down, and leaves the street as it was', () => {
  const g = { scene: { add() {}, remove() {}, children: [] }, hero: { pos: { x: 0, y: 0, z: 15 }, carry() {} }, camera: { position: { x: 0, y: 2, z: 19 } }, sound() {} } as never, w = new Works(g); expect(RUNS).toEqual({ up: 0, drum: DRUM.z });
  w.works(true); w.draw(); expect(RUNS.up).toBeGreaterThan(5); w.yard.falls = true; for (let i = 0; i < 13 * 60; i++) { w.tick(); w.draw(); } expect(RUNS.up).toBeLessThan(0.03); w.yard.drum = null; w.draw(); expect(RUNS.drum).toBeNull(); w.works(false); w.draw(); expect(RUNS).toEqual({ up: 0, drum: DRUM.z });
});
it('leaves him in the tunnel behind the leaf, and nowhere else is that', () => { expect(Tunnel.holds(GATE_YARD.to(0, 0, -2.4))).toBe(true); for (const k of ['start', 'before', 'under']) { const m = YARD_MARKS[k]!.at; expect(Tunnel.holds(GATE_YARD.to(m.x, m.y, m.z)), k).toBe(false); } });
const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('Lo\u2019s room stands in free air: no home and no other district, five metres round it', () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); const m = LO_ROOM.to(0, ROOM.high / 2, -1), HIGH = ROOM.high / 2 + 0.5, LONG = 9.5, MORE = 5;
  // (whatever lies turned is measured by the circle round it)
  const by = (builtCity(file, places as never).geo.solids as Solid[]).filter((b) => Math.abs(b.y - m.y) < b.hy + HIGH + MORE && Math.hypot(b.x - m.x, b.z - m.z) < Math.hypot(b.hx, b.hz) + LONG + MORE); expect(by.map((b) => [b.x, b.y, b.z].map(Math.round).join())).toEqual([]);
  const r = LONG + 3; const close = CARDS.filter((c) => (/* (its box is the air over a whole quay, 150 m up: what stands in it is the quay and the shaft) */ c.id === 'gorge-lift' ? c.walk! : [c.box]).some(({ min, max }) => m.x + r > min.x && m.x - r < max.x && m.y + HIGH > min.y && m.y - HIGH < max.y && m.z + r > min.z && m.z - r < max.z)); expect(close.map((c) => c.id)).toEqual([]); for (const k of Object.values(ROOM_MARKS)) expect(Math.abs(k.at.x)).toBeLessThan(ROOM.hx);
}, 60_000);
it('is shut until the missions before it play in the city', () => { if (!['m4', 'm5', 'm6', 'm7', 'm8', 'm9'].every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
