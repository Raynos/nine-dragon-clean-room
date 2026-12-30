import { expect, it } from 'vitest';
import { skyline, HIP } from '../../../src/look/light/kowloon/streets';
import type { Offshore } from '../../../src/look/light/ferry';

it('leaves low stretches and streets of tall neighbours against the hills', () => {
  const blocks = Array.from({ length: 32 }, () => [] as Offshore[]);
  for (const h of skyline().filter(h => h.base === 0)) {
    const r = Math.hypot(h.x, h.z), reach = Math.hypot(h.wide, h.deep) * .5;
    if (r <= 2030 || r + reach > 2610) throw Error('the far bank crossed a slope');
    blocks[Math.floor((Math.atan2(h.z, h.x) + Math.PI) * 16 / Math.PI)]!.push(h);
  }
  expect(blocks.every(homes => homes.some(h => h.high < 120))).toBe(true);
  expect(blocks.filter(homes => homes.every(h => h.high < 158)).length).toBeGreaterThanOrEqual(4);
  expect(blocks.filter(homes => homes.filter(h => h.high > 191).length >= 2).length).toBeGreaterThanOrEqual(5);
  expect(blocks.filter(homes => {
    const streets = homes.map(h => Math.hypot(h.x, h.z));
    return Math.max(...streets) - Math.min(...streets) > 208;
  }).length).toBeGreaterThanOrEqual(21);
});

it('supports each crown on the floor below and keeps the radio masts attached', () => {
  const pieces = skyline(), roofs = pieces.filter(h => h.base > 0);
  expect(roofs.filter(p => p.part === HIP).length).toBeGreaterThanOrEqual(16);
  expect(roofs.filter(p => p.wide < 7 && p.high > 14).length).toBeGreaterThanOrEqual(6);
  for (const p of roofs) {
    const seat = pieces.find(b => b.x === p.x && b.z === p.z && b.base + b.high === p.base);
    expect(seat).toBeDefined();
    // The hip runs across the block. Test all corners in the supporting
    // floor's local axes, including where a mast stands on a turned roof.
    const angle = p.turn - seat!.turn;
    const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
    expect(c * p.wide + s * p.deep).toBeLessThanOrEqual(seat!.wide + 1e-8);
    expect(c * p.deep + s * p.wide).toBeLessThanOrEqual(seat!.deep + 1e-8);
  }
});
