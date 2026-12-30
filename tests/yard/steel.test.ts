import { expect, it } from 'vitest';
import { Bits } from '../../src/yard/effects';

const contact = { x: 0, y: 1.2, z: 0 };

it('a fan of sparks turns with the strike and cools towards amber before it disappears', () => {
  const a = new Bits(), b = new Bits();
  a.sparks(contact, 0, 1, 18, 0);
  b.sparks(contact, 1, 0, 18, 0);
  a.update(.033); b.update(.033);
  const tint = a.mesh.geometry.getAttribute('aTint');
  const hot = tint.getZ(0) / tint.getX(0);
  const m = a.mesh.instanceMatrix.array, n = b.mesh.instanceMatrix.array;
  let left = 0, right = 0;
  for (let i = 0; i < 18; i++) {
    const offset = i * 16 + 12;
    expect(m[offset + 2]).toBeCloseTo(n[offset], 5);
    expect(m[offset]).toBeCloseTo(-n[offset + 2], 5);
    if (m[offset] < -.035) left++;
    if (m[offset] > .035) right++;
  }
  expect(Math.min(left, right)).toBeGreaterThan(4);
  a.update(.04);
  expect(tint.getZ(0) / tint.getX(0)).toBeLessThan(hot * .65);
  a.update(.055);
  expect(a.mesh.count).toBeGreaterThan(1);
  a.update(.2);
  expect(a.mesh.count).toBe(0);
});

it('steel filings skip off a plate at his feet instead of falling through it', () => {
  const bits = new Bits();
  bits.sparks({ x: 0, y: .035, z: 0 }, 0, .5, 24, 0);
  let skips = 0;
  for (let tick = 0; tick < 10; tick++) {
    bits.update(1 / 60);
    const m = bits.mesh.instanceMatrix.array;
    for (let i = 0; i < bits.mesh.count; i++) {
      expect(m[i * 16 + 13]).toBeGreaterThanOrEqual(.004);
      if (tick === 0 && m[i * 16 + 13] < .03) skips++;
    }
  }
  expect(skips).toBeGreaterThan(1);
});
