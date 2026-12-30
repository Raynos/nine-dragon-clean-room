import { expect, it } from 'vitest';
import type { V3 } from '../../src/look/parts/shape';
import { CABINS, cabins } from '../../src/zone/city/line-cabins';

it('leaves the rope a clear path beside each hanger and under its two rollers', () => {
  const shape = cabins(), flat = Math.hypot(250.55, 243.37), ux = 250.55 / flat, uz = -243.37 / flat;
  for (const [[x, y, z]] of CABINS) {
    const posts: number[] = [], wheels = new Set<number>();
    shape.each((a, b, c) => {
      for (const [i, j, k] of [a, b, c]) {
        const along = (i - x) * ux + (k - z) * uz, across = (k - z) * ux - (i - x) * uz;
        if (Math.abs(along) < .48 && j - y > 2.12 && j - y < 2.47) posts.push(Math.abs(across));
        if (Math.abs(Math.abs(along) - .5) < .04 && j - y > 2.7 && across < -.15 && across > -.25) wheels.add(Math.sign(along));
      }
    });
    expect(posts.length).toBeGreaterThan(0);
    expect(Math.min(...posts)).toBeGreaterThan(.12);
    expect(wheels.size).toBe(2);
  }
});

it.each([false, true])('keeps both old cable cars on continuous ropes across the valley (phone %s)', (phone) => {
  const shape = cabins(phone), wires: [V3, V3][] = [];
  // The map has a few short sections near the player. Here, at a
  // distance, the entire span should still pass through each saddle.
  shape.each((a, b, c) => {
    if (Math.abs(a[0] - b[0]) > 5) wires.push([a, b]);
    if (Math.abs(b[0] - c[0]) > 5) wires.push([b, c]);
    if (Math.abs(c[0] - a[0]) > 5) wires.push([c, a]);
  });
  const near = (x: number, y: number, z: number) => wires.some(([a, b]) => {
    const t = (x - a[0]) / (b[0] - a[0]);
    return t >= -.01 && t <= 1.01 && Math.hypot(a[1] + t * (b[1] - a[1]) - y, a[2] + t * (b[2] - a[2]) - z) < .25;
  });
  for (const [[x, y, z]] of CABINS) expect(near(x, y + 2.8, z)).toBe(true);
  for (const dx of [-2, 2]) for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    expect(near(224.55 + dx - 250.55 * t, 406 - 147 * t - 52 * t * (1 - t), -80.37 + 243.37 * t)).toBe(true);
  }
});
