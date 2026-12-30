// The world streams while he moves. Take the end of a very long parapet and come back to it from another roof.
import { expect, it, vi } from 'vitest';
import { G_EDGE, Physics } from '../../src/core/physics';
import { box } from './hands';

const rail = (x: number, z: number, half: number) => ({ ...box(x, 2, z, half, 2, .05), edge: 1 as const });
it('holds the far end, forgets a gap on leaving, and updates when the district changes underfoot', async () => {
  const phys = await Physics.create(), x = 19.9;
  try {
    phys.addStatic(Array.from({ length: 400 }, (_, i) => rail(-100 - i, 10, 2)));
    const long = phys.addStatic([rail(0, 0, 20)]);
    phys.refreshQueries();
    const shut = (z: number) => { phys.edgesFor({ x, z }); return !!phys.cast(x, 1, -1, 0, 0, 1, 2, G_EDGE); };
    phys.edgesFor({ x: 23.9, z: -4 });
    expect(shut(.1)).toBe(false);
    expect(shut(-.1)).toBe(true);
    const close = phys.opens({ x, y: 1, z: 0 }, 1, true);
    expect(shut(-.1)).toBe(false);
    close();
    expect(shut(-.1)).toBe(false);
    phys.edgesFor({ x: -185, z: 10.1 });
    expect(shut(-.1)).toBe(true);
    phys.removeBody(long);
    const landing = phys.addStatic([rail(x, 0, .5)]);
    phys.refreshQueries();
    expect(shut(.1)).toBe(false);
    phys.removeBody(landing); phys.refreshQueries();
    expect(shut(-.1)).toBe(false);
  } finally { phys.world.free(); }
});

it('does not measure hundreds of remote parapets at every footfall', async () => {
  const phys = await Physics.create();
  try {
    phys.addStatic(Array.from({ length: 400 }, (_, i) => rail(i * 6, 0, 2)));
    phys.edgesFor({ x: 0, z: 1 });
    const distances = vi.spyOn(Math, 'hypot');
    try {
      for (let i = 1; i <= 60; i++) phys.edgesFor({ x: .06 * i, z: 1 });
      expect(distances.mock.calls.length).toBeLessThan(60 * 10);
    } finally { distances.mockRestore(); }
  } finally { phys.world.free(); }
});
