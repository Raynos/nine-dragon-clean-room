import { expect, it } from 'vitest';
import { floor, Hands, yard } from './hands';

it.each([4, 5.1, 6, 6.5, 7.1, 12])('a dive opens on one press after falling %s metres without a lip', async metres => {
  const d = new Hands(await yard([floor(0)]), { x: 0, y: 60, z: 0 });
  d.pad.tap('dodge');
  d.run(1, () => d.hero.drop >= metres);
  expect(d.hero.st).toBe('dive');
  expect(d.hero.drop).toBeGreaterThanOrEqual(metres);
  const before = d.hero.vel.y;
  d.pad.tap('jump');
  d.tick();
  expect(d.hero.st).toBe('glide');
  expect(d.hero.vel.y).toBeCloseTo(before, 1);
  d.run(.67);
  expect(d.hero.vel.y).toBeGreaterThan(-6);
  expect(d.hero.vel.y).toBeLessThan(0);
  d.remove();
});

it('a jump in the same gap in a plain fall still uses his legs', async () => {
  const d = new Hands(await yard([floor(0)]), { x: 0, y: 60, z: 0 });
  d.run(1, () => d.hero.drop >= 6);
  d.pad.tap('jump');
  d.tick();
  expect(d.hero.st).toBe('move');
  expect(d.hero.vel.y).toBeGreaterThan(6);
  d.remove();
});
