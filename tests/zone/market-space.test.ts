import { expect, test } from 'vitest';
import { people as birds } from '../../src/districts/bird-market/people';
import { people as well } from '../../src/districts/the-well/people';
import { Crowd, type World } from '../../src/town/crowd';
import { planOf } from '../../src/zone/people';

for (const [id, people, hero] of [
  ['bird-market', birds, { x: 192.4, y: 124.06, z: 191.4 }],
  ['the-well', well, { x: 1.354, y: 211.03, z: 40.994 }],
] as const) test(`walkers pass each other at ${id} without overlapping or sprinting`, () => {
  const crowd = new Crowd();
  crowd.add(planOf(people, id, { rain: true }).plan);
  const world: World = {
    hero, vel: { x: 0, y: 0, z: 0 }, rain: 0, danger: [], keep: [], ready: () => true, feel: p => p.y,
  };
  let near = Infinity, speed = 0, samples = 0;
  for (let t = 0; t < 60 * 60; t++) {
    crowd.tick(1 / 60, world);
    const all = [...crowd.awake].filter(a => a.far < 10 && Math.abs(a.pos.y - hero.y) < 1.5);
    for (const a of all) {
      if (!a.who.id.includes('/crowd-')) continue;
      speed = Math.max(speed, Math.hypot(a.vel.x, a.vel.z));
      for (const b of all) {
        if (a === b || Math.abs(a.pos.y - b.pos.y) > .55) continue;
        near = Math.min(near, Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z));
        samples++;
      }
    }
  }
  expect(samples).toBeGreaterThan(50_000);
  expect(near).toBeGreaterThan(.42);
  expect(speed).toBeLessThan(2.4);
});
