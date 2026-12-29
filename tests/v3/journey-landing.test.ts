import { expect, test } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { wind } from '../../src/one/m4/roofs';
import { DOWN } from '../../src/one/m4/where';
import { Pad } from '../bot';
import { all } from '../zone/follows';

// The last uninterrupted stretches of the roof-to-market glide, sampled in real play.
// No fake floor underneath. At the instant feet cross the deck, look up the real walkable surface.
test.each([
  { deck: 'street', to: DOWN[0]!, spawn: { x: 174.99, y: 179.53, z: 91.29 } },
  { deck: 'bridge', to: DOWN[1]!, spawn: { x: 178.86, y: 144.53, z: 114.81 } },
])('fly toward the $deck without circling past its edge', async ({ to, spawn }) => {
  const phys = await Physics.create(), hand = new Pad(), aim = () => Math.atan2(to.at.x - hero.pos.x, to.at.z - hero.pos.z);
  const hero = new Climber(new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn }), spawn);
  hero.st = 'glide'; hero.grounded = false; hero.facing = aim();
  Object.assign(hero.vel, { x: Math.sin(aim()) * M.glideSpeed, y: -M.glideOpen, z: Math.cos(aim()) * M.glideSpeed });
  hand.push(0, 1);
  const at = hero.pos, range = () => Math.hypot(at.x - to.at.x, at.z - to.at.z);
  while (at.y > to.at.y && hand.now < 12) {
    hero.tick(hand, { yaw: aim() + Math.PI, pitch: -0.1 });
    phys.step(); hand.now += M.tick;
    wind(hero, to, range(), M.tick);
  }
  expect(hero.st).toBe('glide');
  expect(at.y).toBeLessThanOrEqual(to.at.y);
  expect(range(), JSON.stringify(at)).toBeLessThan(2);
  const ground = all.nearest(at, 0.9);
  expect(ground && Math.abs(ground.y - at.y)).toBeLessThan(0.65);
});

test('the sheltered air changes speed without steering or catching a closed umbrella', () => {
  const to = DOWN[0]!, pos = { ...to.at, y: to.at.y + 5 };
  const across = { x: 3, y: -4, z: -7 }, vel = { ...across };
  wind({ pos, vel, st: 'move' }, to, 1, M.tick);
  expect(vel).toEqual(across);
  wind({ pos, vel, st: 'glide' }, to, 15, M.tick);
  expect([vel.x, vel.z]).toEqual([across.x, across.z]);
  wind({ pos, vel, st: 'glide' }, to, 1, M.tick);
  expect(vel.x).toBeGreaterThan(0);
  expect(vel.x).toBeLessThan(across.x);
  expect(vel.x / vel.z).toBeCloseTo(across.x / across.z, 8);
});
