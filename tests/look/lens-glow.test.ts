import { expect, it } from 'vitest';
import { LensGlow, fractions, gather } from '../../src/look/lens-glow';

it('preserves the integrated light of a uniform field through the downsampler and scatter', () => {
  const sum = (a: number[]) => a.reduce((x,y) => x+y,0);
  expect(sum(gather.map(k => k[2]))).toBeCloseTo(1,6);
  expect(sum(gather.map(k => k[0]*k[2]))).toBeCloseTo(0,6);
  expect(sum(gather.map(k => k[1]*k[2]))).toBeCloseTo(0,6);
  expect(sum([...fractions])).toBeCloseTo(3,5);
  expect(fractions.every(w => w > 0)).toBe(true);
});

it.each([[1440,900],[603,1311],[1,1],[123,83]])('holds a half-size bright image and a bounded pyramid for a %i x %i view', (w,h) => {
  const glow = new LensGlow(null,.16,2);
  glow.resize(h,w);
  glow.resize(w,h);
  expect(glow.levels.length).toBeLessThanOrEqual(8);
  let pixels = 0;
  for (const level of glow.levels) {
    expect(level.width).toBe(w = Math.max(1,Math.floor(w/2)));
    expect(level.height).toBe(h = Math.max(1,Math.floor(h/2)));
    expect(level.depthBuffer).toBe(false);
    pixels += w*h;
  }
  expect(pixels).toBeGreaterThan(0);
  glow.dispose();
});
