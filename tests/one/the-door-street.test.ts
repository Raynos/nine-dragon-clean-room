// The Door in the city, from its first beat to its last, with a new save: every step of the quest is told, and its places lie where the city has them.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Playing } from '../../pages/one/types';
import type { Solid } from '../../src/core/place';
import { builtCity, type Packed } from '../../src/page/city-file';
import { CARDS, inside } from '../../src/zone/city/district';
import { undress } from '../../src/zone/city/undress';
import { DEEP, FAR, parts, story, type Here } from '../../src/one/stories/city/the-door';
import { RED_DOOR } from '../../src/districts/red-door/doorway';
import { card } from '../../src/districts/red-door/card';
import { card as under } from '../../src/districts/stair-below-red-door/card';
import { HEAD, UPPER } from '../../src/districts/stair-below-red-door/plan';
import { FLIGHT, LANDING, MARKS, onFlight, WAITS } from '../../src/one/m3/landing';
import { story as book } from '../../src/zone/book';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';

const list = (): ReturnType<typeof parts> => parts({ o: { game: { hero: {} } } } as unknown as Tools, { tries: 0, door: { tells: () => () => null }, stair: { tells: () => () => null }, deep: { marks: {} }, room: { on: false } } as unknown as Here);
it('played from its first beat to its last it is over, and each step was told once', () => {
  const { quests } = new Visit(new City(null), null), done: string[] = []; quests.start('m1'); quests.save.on.m3 = 'climb'; quests.save.past.m3 = [];
  const b = new Beats(list().map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.did('m3', s), s).toBe(true); done.push(s); } });
  let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60);
  expect(is).toBe('done'); expect(done).toEqual(book().get('m3')!.steps.map((s) => s.id)); expect(quests.done('m3')).toBe(true);
});
it('has an act for every step, and is begun where one may walk', () => {
  expect(Object.keys(story.acts!).sort()).toEqual(book().get('m3')!.steps.map((s) => s.id).sort());
  const p = { ...RED_DOOR.to(0, .1, 2.6), hx: 0, hy: 0, hz: 0 }; expect(card.walk!.some((w) => inside(p, w))).toBe(true); expect(Math.hypot(DEEP.at.x - RED_DOOR.at.x, DEEP.at.y - RED_DOOR.at.y)).toBeGreaterThan(60);
});
it('begins on the stair as it is built: the landing at the rock, the next one below, and the terrace over it', () => {
  const y = (p: { x: number; y: number; z: number }): number => { const q = LANDING.from(p); return q.y - onFlight(q.z, q.x); }, top = UPPER.streets.at(-1)!;
  const rock = { x: UPPER.rock[0], y: top + UPPER.storey * 2.5, z: UPPER.rock[1] }, below = { x: UPPER.landing[0], y: top + UPPER.storey * 2, z: UPPER.landing[1] }, head = LANDING.from(HEAD);
  expect(y(rock)).toBeCloseTo(0, 1); expect(y(below)).toBeCloseTo(0, 1); expect(head.y).toBeCloseTo(FLIGHT.rise, 1); expect(head.x).toBeLessThan(0); expect(head.z).toBeGreaterThan(FLIGHT.run - .3);
  for (const m of [...Object.values(MARKS), { at: { x: WAITS.x, y: onFlight(WAITS.z) + .1, z: WAITS.z } }]) { const p = { ...LANDING.to(m.at.x, m.at.y, m.at.z), hx: 0, hy: 0, hz: 0 }; expect(under.walk!.some((w) => inside(p, w)), JSON.stringify(p)).toBe(true); }
});
const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('the gate under the theatre stands in free air: no home and no other district, ten metres round it', () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); const m = DEEP.to(0, 3.5, FAR / 2), HIGH = 5.5, LONG = FAR / 2 + 2.5, MORE = 10;
  // (whatever lies turned is measured by the circle round it)
  const near = (builtCity(file, places as never).geo.solids as Solid[]).filter((b) => Math.abs(b.y - m.y) < b.hy + HIGH + MORE && Math.hypot(b.x - m.x, b.z - m.z) < Math.hypot(b.hx, b.hz) + LONG + MORE);
  expect(near.map((b) => [b.x, b.y, b.z].map(Math.round).join())).toEqual([]); const r = LONG + MORE; expect(CARDS.filter(({ id, box: { min, max } }) => id !== card.id && m.x + r > min.x && m.x - r < max.x && m.y + HIGH > min.y && m.y - HIGH < max.y && m.z + r > min.z && m.z - r < max.z).map((c) => c.id)).toEqual([]);
}, 60_000);
