import { expect, it } from 'vitest';
import type { Offshore } from '../../../src/look/light/ferry';
import { terraces } from '../../../src/look/light/kowloon/terrace-light';

function block(x: number, high: number, z = 0): Offshore {
  return { x, z, base: 0, high, wide: 38, deep: 22, turn: 0, seed: .25, pier: -1 };
}

it('casts the shadow down the street at dusk and across the other side at dawn', () => {
  const a = block(-210, 189), b = block(-100, 210, 4), c = block(10, 32, 12);
  const [east, west] = terraces([a,b,c]);
  expect(east[0] * 2).toBeGreaterThan(155);
  expect(east[2*4]).toBe(0);
  expect(west[3]).toBe(0);
  expect(west[4+3] * 2).toBeCloseTo(189 - 110 * Math.tan(7 * Math.PI / 180), -1);
  expect(west[8+3] * 2).toBeCloseTo(210 - 110 * Math.tan(7 * Math.PI / 180), -1);
  expect(west[4] * 2).toBeLessThan(west[7] * 2);
});

it('keeps a clear lane and ignores the receiver’s own rooftop', () => {
  const a = block(-210, 120), cap = { ...a, base: 120, high: 60, wide: 19 };
  const next = block(-102, 140, 4), across = block(-102, 105, 106);
  const [east, west] = terraces([a, cap, next, across]);
  expect(east[0]).toBe(east[4]);
  expect(west[3] + west[7]).toBe(0);
  expect(west[11] * 2).toBeGreaterThan(155);
  expect(west[15]).toBe(0);
});
