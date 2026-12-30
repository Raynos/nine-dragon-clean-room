import { expect, it } from 'vitest';
import type { BufferAttribute } from 'three/webgpu';
import { Shape } from '../../src/look/parts/shape';
import { across } from '../../src/districts/dragon-gate/across';
import { Wash } from '../../src/districts/dragon-gate/wash';

it.each([20, 30, 60])('pegs hold, folds change and a dive lifts the drying clothes at %s Hz', hz => {
  const lines = across(new Shape());
  const { g } = lines;
  const p = g.attributes.position as BufferAttribute, n = g.attributes.normal!;
  expect(lines.parts.length).toBe(2);
  expect(p.count).toBeGreaterThan(900);
  expect(p.count).toBeLessThan(4200);
  const sweep = new Wash(g), still = new Wash(g.clone());
  const h = { pos: { x: 2, y: 249, z: 114 }, vel: { x: -1, y: -14, z: .6 }, open: 1 };
  const first = p.array.slice(), old = n.array.slice();
  let widest = 0, slip = 0, late = 0, heard = 0;
  for (let j = 0; j < 5 * hz; j++) {
    const t = j / hz;
    h.pos.y = Math.max(238, 249 - t * 14);
    if (h.pos.y <= 238) h.vel.y = 0;
    sweep.tick(1 / hz, h, () => heard++);
    still.tick(1 / hz);
    const rest = still.g.attributes.position!.array;
    for (let i = 0; i < first.length; i += 3) {
      const d = Math.hypot(p.array[i]! - rest[i]!, p.array[i+1]! - rest[i+1]!, p.array[i+2]! - rest[i+2]!);
      if (g.attributes.aWind!.getX(i/3) < .03) slip = Math.max(slip, Math.abs(first[i+2]! - p.array[i+2]!));
      if (t > 4.95) late = Math.max(late, d);
      widest = Math.max(widest, d);
    }
  }
  const label = JSON.stringify({ count: p.count, slip, late, widest, heard });
  expect(slip, label).toBeLessThan(.002);
  expect(widest, label).toBeGreaterThan(.24);
  expect(widest, label).toBeLessThan(1.5);
  expect(late, label).toBeLessThan(.087);
  expect(heard, label).toBeGreaterThan(0);
  expect(heard, label).toBeLessThanOrEqual(3);
  expect(n.array.some((v, j) => v !== old[j])).toBe(true);
  expect(n.array.every(Number.isFinite)).toBe(true);
  const before = p.version;
  sweep.tick(0, h);
  expect(p.version).toBe(before);
});
