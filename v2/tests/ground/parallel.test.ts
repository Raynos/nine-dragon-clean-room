import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';

it('simultaneously requested cities have independent collider sets on a cold start', async () => {
  const [a, b] = await Promise.all([Physics.create(), Physics.create()]);
  a.addStatic([{ x: 0, y: 1, z: 1, hx: 3, hy: 3, hz: 3 }]);
  expect(a.world.colliders.len()).toBe(1);
  expect(b.world.colliders.len()).toBe(0);
  b.addStatic([{ x: 18, y: 0, z: 4, hx: 1, hy: 1, hz: 1 }]);
  expect(b.world.colliders.len()).toBe(1);
  expect(a.world.colliders.len()).toBe(1);
});
