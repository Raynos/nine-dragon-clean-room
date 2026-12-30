import { expect, it } from 'vitest';
import { Wishes } from '../../src/districts/dragon-gate/wish-flight';

it('unfurls in a wave from both balconies, clears the masonry and packs back onto the same rail', () => {
  const w = new Wishes();
  const start = w.all.map(a => [a.x, a.y, a.z]);
  expect(w.running).toBe(false);
  expect(w.release()).toBe(true);
  let crest = 0, spread = 0, speed = 0, below = 0, over = 0;
  const before = w.all.map(a => a.y);
  for (let j = 0; j < 40 * 60; j++) {
    w.move(1 / 60);
    if (j === 90) expect(w.release()).toBe(false);
    if (j === 240) {
      below = w.all.filter(a => a.y < 250).length;
      over = w.all.filter(a => a.y > 251).length;
    }
    w.all.forEach((a, i) => {
      speed = Math.max(speed, Math.abs(a.y - before[i]!) * 60);
      before[i] = a.y;
      crest = Math.max(crest, a.y);
      spread = Math.max(spread, Math.abs(a.x - 1), Math.abs(a.z - 114));
    });
  }
  expect(crest).toBeGreaterThan(264);
  expect(spread).toBeLessThan(8.44);
  expect(speed).toBeLessThan(4.9);
  expect(below).toBeGreaterThan(10);
  expect(over).toBeGreaterThan(6);
  expect(w.running).toBe(false);
  expect(w.all.map(a => [a.x, a.y, a.z])).toEqual(start);
  expect(w.release()).toBe(true);
});

it('pauses with the world, parts around a falling visitor and recovers without moving the other lights', () => {
  const w = new Wishes(), calm = new Wishes();
  w.release(); calm.release();
  for (let i = 0; i < 183; i++) { w.move(1 / 60); calm.move(1 / 60); }
  const a = w.all[0]!, b = calm.all[0]!;
  const distance = () => Math.hypot(a.x - b.x, a.z - b.z);
  const visitor = { x: a.x - .16, y: a.y - .9, z: a.z + .09 };
  w.move(0, visitor);
  expect(a.y).toBe(b.y);
  expect(distance()).toBe(0);
  for (let i = 0; i < 22; i++) { w.move(1 / 60, visitor); calm.move(1 / 60); }
  expect(distance()).toBeGreaterThan(.12);
  expect(w.all.at(-1)!.x).toBe(calm.all.at(-1)!.x);
  for (let i = 0; i < 180; i++) { w.move(1 / 60); calm.move(1 / 60); }
  expect(distance()).toBeLessThan(.025);
});

it('keeps the paper sleeves from passing through one another during the ascent', () => {
  const w = new Wishes();
  w.release();
  let worst = 1, hits = 0;
  for (let j = 0; j < 600; j++) {
    w.move(1 / 50);
    for (let k = 0; k < w.all.length; k++) {
      const a = w.all[k]!;
      for (let q = 0; q < k; q++) {
        const b = w.all[q]!;
        if (Math.abs(a.y - b.y) > .85 || Math.abs(a.z - b.z) > 1 || Math.abs(a.x - b.x) > 1) continue;
        const share = Math.hypot(a.x - b.x, (a.y - b.y) * .73, a.z - b.z) / (a.size + b.size);
        if (share < .19) hits++;
        worst = Math.min(share, worst);
      }
    }
  }
  expect({ hits, worst }).toMatchObject({ hits: 0 });
  expect(worst).toBeGreaterThan(.19);
});
