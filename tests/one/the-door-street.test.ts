// The Door in the city, from its first beat to its last, with a new save: every step of the quest is told, and its places lie where the city has them.
import { expect, it } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { DEEP, parts, story, type Here } from '../../src/one/stories/city/the-door';
import { RED_DOOR } from '../../src/districts/red-door/doorway';
import { card } from '../../src/districts/red-door/card';
import { card as under } from '../../src/districts/stair-below-red-door/card';
import { HEAD, UPPER } from '../../src/districts/stair-below-red-door/plan';
import { FLIGHT, LANDING, MARKS, onFlight, WAITS } from '../../src/one/m3/landing';
import { story as book } from '../../src/zone/book';
import { inside } from '../../src/zone/city/district';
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
  const p = { ...RED_DOOR.to(0, .1, 2.6), hx: 0, hy: 0, hz: 0 }; expect(card.walk!.some((w) => inside(p, w))).toBe(true); expect(Math.hypot(DEEP.at.x - RED_DOOR.at.x, DEEP.at.y - RED_DOOR.at.y)).toBeGreaterThan(100);
});
it('begins on the stair as it is built: the landing at the rock, the next one below, and the terrace over it', () => {
  const y = (p: { x: number; y: number; z: number }): number => { const q = LANDING.from(p); return q.y - onFlight(q.z, q.x); }, top = UPPER.streets.at(-1)!;
  const rock = { x: UPPER.rock[0], y: top + UPPER.storey * 2.5, z: UPPER.rock[1] }, below = { x: UPPER.landing[0], y: top + UPPER.storey * 2, z: UPPER.landing[1] }, head = LANDING.from(HEAD);
  expect(y(rock)).toBeCloseTo(0, 1); expect(y(below)).toBeCloseTo(0, 1); expect(head.y).toBeCloseTo(FLIGHT.rise, 1); expect(head.x).toBeLessThan(0); expect(head.z).toBeGreaterThan(FLIGHT.run - .3);
  for (const m of [...Object.values(MARKS), { at: { x: WAITS.x, y: onFlight(WAITS.z) + .1, z: WAITS.z } }]) { const p = { ...LANDING.to(m.at.x, m.at.y, m.at.z), hx: 0, hy: 0, hz: 0 }; expect(under.walk!.some((w) => inside(p, w)), JSON.stringify(p)).toBe(true); }
});
