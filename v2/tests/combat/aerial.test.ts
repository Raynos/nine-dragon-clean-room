import { expect, it } from 'vitest';
import { CHASE, LIFT, SPIKE, THROW } from '../../src/combat/techniques';
import { box } from '../bot';
import { ring, type Ring } from './ring';

function waiting(r: Ring, d = 1.9) {
  const [f] = r.face(['cleaver_boy'], d);
  r.run(0.05);
  return f;
}

it('buffers the held cut through contact, lifts, chases and spikes on separate presses', async () => {
  const r = await ring(), f = waiting(r);
  r.hand.move.y = 1;
  r.hand.press('attack');
  r.run(0.28);
  r.hand.release('attack');
  expect(r.run(0.6, () => !!r.fighter.airTarget)).toBe(true);
  expect(r.fighter.airTarget).toBe(f);
  expect(r.hero.grounded).toBe(true);
  // These are presses during the impact pause, as on a real pad.
  r.hand.tap('attack');
  expect(r.run(1, () => r.of('hit').some((e) => e.hit.move === CHASE.id))).toBe(true);
  expect(r.hero.pos.y).toBeGreaterThan(50.8);
  expect(f.pos.y).toBeGreaterThan(r.hero.pos.y);
  r.hand.tap('attack');
  expect(r.run(1, () => r.of('hit').some((e) => e.hit.move === SPIKE.id))).toBe(true);
  expect(f.vel.y).toBeLessThan(-10);
  expect(r.fighter.airTarget).toBeNull();
  r.run(0.65);
  expect(r.hero.grounded && f.grounded).toBe(true);
  expect(f.st).toBe('down');
  expect(r.of('swing').map((e) => e.move)).toEqual(['cut', LIFT.id, CHASE.id, SPIKE.id]);
  expect(r.of('hit').every((e) => e.hit.foe === f)).toBe(true);
});

it('does not auto-chase and cannot launch an elite or a shield carrier', async () => {
  for (const kind of ['cleaver_boy', 'red_pole', 'visor_blade'] as const) {
    const r = await ring(), [f] = r.face([kind], 2);
    r.hand.press('attack');
    r.run(1.8);
    expect(r.of('swing').map((e) => e.move)).toEqual(['cut', kind === 'cleaver_boy' ? LIFT.id : 'draw cut']);
    expect(r.hero.grounded && f.grounded).toBe(true);
    expect(r.fighter.airTarget).toBeNull();
  }
});

it('ends the chase at a low ceiling, without passing through its collider', async () => {
  const r = await ring({ boxes: [box(0, 52.7, -1, 6, 0.2, 6)] }), f = waiting(r);
  r.hand.move.y = 1; r.hand.tap('heavy');
  expect(r.run(0.45, () => !!r.fighter.airTarget)).toBe(true);
  r.hand.tap('attack');
  for (let i = 0; i < 75; i++) {
    r.tick();
    expect(Math.max(r.hero.pos.y, f.pos.y)).toBeLessThan(51);
  }
  expect(r.fighter.airTarget).toBeNull();
  expect(r.hero.grounded && f.grounded).toBe(true);
});

it('casts a staggered foe into a wall once, with no zip or ground hook charge', async () => {
  const r = await ring({ boxes: [box(0, 53, -4, 6, 3, 0.15)] }), f = waiting(r);
  f.reel(1, true);
  r.hand.tap('grapple'); r.tick();
  expect(r.fighter.act?.move).toBe(THROW);
  r.run(1.2);
  expect(r.of('yank')).toHaveLength(0);
  expect(r.of('hit').map((e) => e.hit.move)).toEqual([THROW.id, 'wall impact']);
  expect(f.pos.z).toBeGreaterThan(-4);
  expect(f.st).toBe('down');
  expect(r.hero.st).toBe('move');
  expect(r.fighter.hookCool).toBeLessThanOrEqual(0);
});
