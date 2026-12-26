// The Well's street houses with their new front: whoever serves, climbs or hangs a rope there finds everything where it was.
import { expect, test } from 'vitest';
import type { House } from '../../src/districts/the-well/house';
import { HOUSES } from '../../src/districts/the-well/street';
import { houseFront, ringFront, told } from '../../src/fronts/street-house';
import { Shape } from '../../src/look/parts/shape';

const draw = (h: House): Shape => { const s = new Shape(); houseFront(s, h); return s; };
const corners = (s: Shape): [number, number, number][] => { const p = s.build().getAttribute('position').array as Float32Array, out: [number, number, number][] = []; for (let i = 0; i < p.length; i += 3) out.push([p[i]!, p[i + 1]!, p[i + 2]!]); return out; };
const ring: House[] = Array.from({ length: 12 }, (_, i) => ({ wide: 6.8, high: 9.8, deep: 5.2, seed: 40 + i, below: i % 2 ? 'shop' : 'shut', far: true }));

test('nothing stands out into the way further than a counter did, and nothing over it further than the ropes', () => {
  for (const h of [...HOUSES, ...ring]) for (const [, y, z] of corners(draw(h))) { if (y > 0.15 && y < 2.3) expect(z).toBeLessThan(0.25); expect(z).toBeLessThan(1.75); }
});
test('it stays within its own width, but for the sign at its end', () => { for (const h of [...HOUSES, ...ring].filter((q) => !q.word)) for (const [x] of corners(draw(h))) expect(Math.abs(x)).toBeLessThan(h.wide / 2 + 0.05); });
test('the same house looks the same every time', () => { for (const h of ring.slice(0, 3)) expect(corners(draw(h))).toEqual(corners(draw(h))); });
test('a house in the ring has every part of its front, and only an open shop has lamps', () => {
  for (const h of ring) { const s = draw(h); expect(s.boards.length).toBe(1); expect(s.panes.length).toBeGreaterThan(1); if (h.below === 'shut') expect(s.lamps.length).toBe(0); }
});
test('an upper door is still open: no window, ledge or cage in it', () => {
  const h = HOUSES.find((q) => q.upper !== undefined)!, s = draw(h); for (const q of s.panes) { const [x, y] = q.at; expect(x < 0.8 && x + q.wide > 0 && y < h.upper! + 2 && y + q.tall > h.upper! + 0.2).toBe(false); }
});
const inside = (s: Shape, x: number, y0: number, y1: number, z0: number, z1: number): number => corners(s).filter(([a, b, c]) => Math.abs(a) < x && b > y0 && b < y1 && c > z0 && c < z1).length;
test('where one walks into a room the opening is free, and 1.2 m before it up to 3 m', () => {
  // (the first two are the noodle shop's and the grocer's; over others a plant may hang a hand lower)
  for (const seed of [891, 969, -40, 7]) {
    const s = new Shape(); ringFront(s, 6.68, 9.8, 7.9, seed, { over: 3.02 }); expect(inside(s, 2.7, 0.01, 2.58, -7.8, 1.2)).toBe(0); expect(inside(s, 3.3, 0.5, seed > 800 ? 2.99 : 2.85, 0.2, 1.2)).toBe(0); expect(s.boards.length).toBe(0); expect(s.lamps.length).toBe(0);
    // (the sign of the room: x -3.09 to -2.59, y 3.20 to 4.04, z 0.25 to 1.09)
    expect(corners(s).filter(([x, y, z]) => x > -3.09 && x < -2.59 && y > 3.2 && y < 4.04 && z > 0.25 && z < 1.09).length).toBe(0);
  }
});
test('a house on the street leaves its opening free too, where a room is asked for', () => {
  for (const h of ring.slice(0, 6)) { const s = draw({ ...h, below: 'room' }); expect(inside(s, 2.28, 0.01, 2.7, -5, 1.2)).toBe(0); expect(inside(s, 2.4, 0.5, 2.85, 0.2, 1.2)).toBe(0); expect(s.boards.length).toBe(0); expect(s.lamps.length).toBe(0); }
});
test('every counter tells where it stands, each under a name of its own, and none where a room is', () => {
  told.shops = []; try {
    for (const [i, seed] of [1, 2, 3, 4, 5, 6, 7, 8].entries()) { const s = new Shape(); s.at([i * 10, -15, 3], 90, () => ringFront(s, 6.68, 9.8, 5, seed)); s.at([i * 10, 0, 3], 90, () => ringFront(s, 6.68, 9.8, 5, seed, { over: 3.02 })); }
    expect(told.shops.length).toBeGreaterThan(2); expect(new Set(told.shops.map((q) => q.key)).size).toBe(told.shops.length); for (const q of told.shops) { expect(q.turn).toBe(90); expect(q.at[1]).toBe(-15); expect(q.wide).toBeCloseTo(5.48); }
  } finally { told.shops = undefined; }
});
