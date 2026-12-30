import { expect, test } from 'vitest';
import { kiteHooks } from '../../src/districts/dragon-gate/canvas';
import { people } from '../../src/districts/dragon-gate/people';
import { FLOOR, KIOSKS } from '../../src/districts/dragon-gate/plan';
import type { V3 } from '../../src/look/parts/shape';
import { hawker, peg } from '../../src/zone/neighbourhood/dragon-gate/kite-stall';

test('each kite loop seats on a visible hook that reaches the front bar and clears its neighbour', () => {
  const lines: (readonly V3[])[] = [];
  kiteHooks({ tube(line) { lines.push(line); } });
  const [x, z, turn] = KIOSKS[1];
  expect(turn).toBe(-90);
  expect(people.stands.find(s => s.id === 'stall-1')?.at).toEqual(hawker);
  const width = 1.52 * .84;
  expect(peg.jade.at.z - peg.red.at.z).toBeGreaterThan(width + .2);
  for (const { at, yaw } of [peg.red, peg.jade]) {
    const hook = lines.find(line => line.some(([across, up, out]) =>
      Math.hypot(x + out - at.x, FLOOR + 3 + up - at.y, z - across - at.z) < .002));
    expect(hook).toBeDefined();
    const [across, up, out] = hook![0]!;
    expect(out).toBeCloseTo(1.7);
    expect(up).toBeGreaterThan(-.72);
    expect(up).toBeLessThan(-.65);
    expect(Math.abs(across) + width / 2).toBeLessThan(1.65);
    expect(Math.sin(yaw)).toBeGreaterThan(.99);
    expect(at.y - (1.02 + 1.3) * .84).toBeGreaterThan(FLOOR + .12);
  }
});
