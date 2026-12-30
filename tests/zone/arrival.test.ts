import { expect, it } from 'vitest';
import type { Live } from '../../src/crowd/view';
import { Arrival } from '../../src/zone/arrival';

const glide = () => ({
  st: 'glide', grounded: false,
  pos: { x: -10, y: 253.35, z: 112.13 }, vel: { x: -3, y: -2.6, z: .6 },
});
const shopper = (): Live => ({
  who: { seed: 22 }, facing: Math.PI / 2, pos: { x: -13.02, y: 250.03, z: 111.1 },
  vel: { x: 0, y: 0, z: 0 }, doing: 'stand', look: null, stare: 0, holds: [], job: null,
}) as unknown as Live;

it('makes room only on the projected floor and hands back to ordinary avoidance within two metres', () => {
  const hero = glide();
  let floor = 250.03, rays = 0;
  const arrival = new Arrival({ cast(_x, y, _z, _dx, dy, _dz, max) {
    rays++;
    return dy === -1 && y - floor < max ? { t: y - floor } : null;
  } });
  const step = () => arrival.tick(1 / 60, hero);
  const runs = step()!;
  expect(runs.pos.y).toBeCloseTo(floor);
  expect(runs.pos.z).toBeCloseTo(112.45, 1);
  expect(runs.pos.x).toBeCloseTo(-11.6, 1);
  expect(runs.vel).toEqual({ x: 0, y: 0, z: 0 });
  floor = 234;
  expect(step()).toBeNull();
  floor = 252;
  expect(step()).toBeNull();
  hero.vel.y = 2;
  expect(step()).toBeNull();
  hero.st = 'move'; hero.grounded = true;
  expect(step()).toBeNull();
  expect(rays).toBe(3);
});

it('looks up, keeps hands on a load, and tracks briefly after the boots land', () => {
  const a = shopper(), h = glide(), arrival = new Arrival({ cast: () => null });
  arrival.tick(.01, h);
  arrival.notice(a);
  expect(a.look?.y).toBeGreaterThan(254.8);
  expect(a.stare).toBeGreaterThan(.3);
  const carrier = Object.assign(shopper(), { doing: 'walk' as const, holds: ['bowl'] as const });
  arrival.notice(carrier);
  expect(carrier.look?.x).toBeCloseTo(h.pos.x);
  expect(carrier.stare).toBe(0);
  expect(carrier.holds).toEqual(['bowl']);
  h.pos.y = 250.03; h.grounded = true; h.st = 'move';
  a.look = null; a.stare = 0;
  arrival.tick(.24, h);
  arrival.notice(a);
  expect(a.look).toEqual({ ...h.pos, y: 251.61 });
  const late = shopper();
  arrival.notice(late);
  expect(late.look).toBeNull();
  a.look = null;
  arrival.tick(.95, h);
  arrival.notice(a);
  expect(a.look).toBeNull();
});

it('does not borrow a look from work, from behind or through a wall', () => {
  let wall = false;
  const arrival = new Arrival({ cast: () => wall ? { t: 1 } : null });
  arrival.tick(.01, glide());
  const watch = (data: Partial<Live>): Live => {
    const a = Object.assign(shopper(), data);
    arrival.notice(a);
    return a;
  };
  const at = { x: 22, y: 251, z: 114 };
  expect(watch({ look: at }).look).toBe(at);
  expect(watch({ facing: -Math.PI / 2 }).look).toBeNull();
  expect(watch({ doing: 'sit' }).look).toBeNull();
  expect(watch({ pose: 'fold' }).stare).toBe(0);
  wall = true;
  expect(watch({}).look).toBeNull();
});

it('keeps tracking a glider that briefly passes close overhead, without attracting new looks from there', () => {
  const a = shopper(), h = glide(), arrival = new Arrival({ cast: () => null });
  arrival.tick(.01, h);
  arrival.notice(a);
  expect(a.look).not.toBeNull();
  a.look = null; a.stare = 0;
  h.pos.x = a.pos.x + .61; h.pos.z = a.pos.z; h.pos.y = a.pos.y + 2.74;
  arrival.tick(.18, h);
  arrival.notice(a);
  expect(a.look).not.toBeNull();
  const late = shopper();
  arrival.notice(late);
  expect(late.look).toBeNull();
});
