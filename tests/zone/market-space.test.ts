import { expect, test } from 'vitest';
import { people as birds } from '../../src/districts/bird-market/people';
import { people as well } from '../../src/districts/the-well/people';
import { Crowd, type World } from '../../src/town/crowd';
import { planOf } from '../../src/zone/people';

test('when a shopper stops to turn, they keep the return trip of the loaded porter clear', () => {
  const at = (x: number, z: number) => ({ x, y: 0, z });
  const c = new Crowd();
  c.add(planOf({ stands: [], rounds: [{ id: 'buyer', along: [at(0, 0), at(9, 0)], pace: 1,
    stops: [{ at: 0, secs: 7 }, { at: 1, secs: 1 }] }] }, 'stall').plan);
  const courier = { pos: at(0, .26), vel: at(0, 0) };
  const w: World = {
    hero: at(0, 5), vel: at(0, 0), rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0, carriers: [courier],
  };
  let near = Infinity, count = 0;
  for (let i = 0; i < 2400; i++) {
    c.tick(1 / 60, w);
    for (const a of c.awake) if (Math.abs(a.pos.x) < .35 && i > 60) {
      near = Math.min(near, Math.hypot(a.pos.x, a.pos.z - courier.pos.z));
      count++;
    }
  }
  expect(count).toBeGreaterThan(120);
  expect(near).toBeGreaterThan(.57);
});

test('a porter sorting freight in the aisle keeps his place while a shopper passes on foot', () => {
  const at = (x: number, z: number) => ({ x, y: 0, z });
  const c = new Crowd();
  c.add(planOf({ stands: [], rounds: [{ id: 'by', along: [at(-14, 0), at(14, 0)], pace: 1.25 }] }, 'x').plan);
  const porter = { pos: at(0, 0), vel: at(0, 0) };
  const w = {
    hero: at(0, 5), vel: at(0, 0), rain: 0, danger: [], keep: [], ready: () => true, feel: () => 0, carriers: [porter],
  };
  let near = Infinity, speed = 0, beside = 0;
  for (let i = 0; i < 3600; i++) {
    c.tick(1 / 60, w);
    for (const a of c.awake) {
      if (Math.abs(a.pos.x) > .4) continue;
      near = Math.min(near, Math.hypot(a.pos.x, a.pos.z));
      speed = Math.max(speed, Math.hypot(a.vel.x, a.vel.z));
      beside++;
    }
  }
  expect(near).toBeGreaterThan(.67);
  expect(speed).toBeLessThan(1.8);
  expect(beside).toBeGreaterThan(48);
});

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
