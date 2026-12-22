// The practice ground, played from the pad: each boss does his move to the player, each is beaten and has taught it, the next
// thing in the way gives to nothing else, and Zhen's blow is answered by it.
import { expect, it } from 'vitest';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { GridNav } from '../../src/foes/nav';
import { M } from '../../src/metrics';
import { Moves } from '../../src/moves/moves';
import { BOUNDS, COURSE, Course, OPEN, type Part } from '../../src/moves/page/course';
import type { Person } from '../../src/moves/page/people';
import { Pupil } from '../../src/moves/page/pupil';
import { School } from '../../src/moves/school';
import movesPart from '../../src/zone/parts/moves';

async function course(seed = 'lessons') {
  const phys = await Physics.create(), spawn = { x: 0, y: M.bodySkin, z: 4 }, place = new Place(phys, { solids: COURSE, anchors: [], updrafts: [], labels: [], spawn });
  const fight = new Fight({ place, hero: new Mover(place, spawn), nav: new GridNav(phys, BOUNDS), level: 6, seed }), school = new School(movesPart.fresh()), m = new Moves(fight, school); fight.moves = m;
  const c = new Course(fight, m, school, OPEN), p = new Pupil(c);
  const tick = () => { p.think(); fight.tick(p.hand, p.look); c.tick(); };
  return { c, p, m, school, fight, tick, /** plays that part; how long it took, or null */ part(at: number, part: Part, secs: number): number | null { c.go(at, part); for (let i = 0; i < secs * 60; i++) { tick(); if (c.part !== part || c.at !== at || c.done) return i / 60; } return null; } };
}

it.each(OPEN.map((id, i) => [id, i] as const))('%s: done to him first, then his, then asked for, then an answer to Zhen', async (id, i) => {
  const g = await course(); let seen = 0;
  g.c.on((e) => { if (e.type === 'learned') seen = (g.c.foe!.mind as unknown as Person).times; });
  expect(g.school.does(id)).toBe(false);
  expect(g.part(i, 'boss', 60), 'the boss').not.toBeNull();
  expect(seen, 'times it was done to him').toBeGreaterThan(0);
  expect(g.school.does(id)).toBe(true);
  expect(g.part(i, 'next', 40), 'the next thing').not.toBeNull();
  expect(g.part(i, 'zhen', 40), 'Zhen').not.toBeNull();
}, 60_000);
it.each(OPEN.map((id, i) => [id, i] as const))('%s: without it, the same hands do not get past the next thing', async (_id, i) => {
  const g = await course();
  expect(g.part(i, 'next', 25)).toBeNull();
}, 60_000);
it('goes from one end to the other by itself', async () => {
  const g = await course(); let over = false;
  g.c.on((e) => { if (e.type === 'over') over = true; });
  g.c.go(0, 'boss');
  for (let i = 0; i < 60 * 480 && !over; i++) g.tick();
  expect([over, g.school.save.learned]).toEqual([true, [...OPEN]]);
}, 120_000);
