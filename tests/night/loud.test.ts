import { describe, expect, it } from 'vitest';
import { shapes } from '../../src/districts/night-market/shapes';
import { LIES } from '../../src/kit/wreck-hall';
import { heardAt } from '../../src/night/band';
import { next, WHO } from '../../src/night/hawkers';
import { ABOVE, COOKS, GALLERIES, HEARTHS, MORE, QUEUES, RING } from '../../src/night/loud';
import { SPOTS } from '../../src/night/spots';
import { takes } from '../../src/sound/book';

/** where the market's own gangs are to stand: x, z, m */
const FREE = [[24, 134, 6], [-22, 114, 5], [-42, 70, 6]] as const;
const solids = shapes({ phone: false }).ground!.solids.map((s) => ({ x: s.x + LIES.x, z: s.z + LIES.z, hx: s.hx, hz: s.hz, low: s.y - s.hy, high: s.y + s.hy }));

describe('the loud market', () => {
  it('leaves the gangs their ground', () => {
    for (const [x, z, r] of FREE) for (const [name, all] of [['stall', MORE.map(([x, z]) => ({ x, z }))], ['kitchen', HEARTHS], ['cook', COOKS], ['queue', QUEUES], ['ring', RING]] as const) for (const q of all) expect(Math.hypot(q.x - x, q.z - z), `${name} at ${q.x}, ${q.z}`).toBeGreaterThan(r);
  });
  it('leaves the fire watch its field', () => { for (const q of [...MORE.map(([x, z]) => ({ x, z })), ...HEARTHS, ...COOKS, ...QUEUES, ...RING]) expect(q.x > -28 && q.x < -14 && q.z > 132 && q.z < 141, `${q.x}, ${q.z}`).toBe(false); });
  it('has free floor before every kitchen and behind it', () => {
    for (const { id } of HEARTHS) for (const name of [id, `${id}-keeper`]) { const { at } = SPOTS[name]!, x = at.x + LIES.x, z = at.z + LIES.z; expect(solids.find((s) => s.high > 0.2 && s.low < 1.8 && Math.abs(s.x - x) < s.hx + 0.28 && Math.abs(s.z - z) < s.hz + 0.28), name).toBeUndefined(); }
  });
  it('has nothing solid in the air where he flies: only galleries stand out from the walls there', () => {
    const air = solids.filter((s) => s.low > 3 && s.high < 20 && s.hx < 30 && s.hz < 30 && s.x > -32 && s.x < 32 && s.z > 80);
    const ofGallery = (s: (typeof air)[number]): boolean => GALLERIES.some(({ from, to, y }) => s.low > y - 0.2 && s.high < y + 1.1 && s.x > Math.min(from[0], to[0]) - 2 && s.x < Math.max(from[0], to[0]) + 2 && s.z > Math.min(from[1], to[1]) - 2 && s.z < Math.max(from[1], to[1]) + 2);
    expect(air.filter((s) => !ofGallery(s) && s.x > -28 && s.x < 30 && s.z > 104 && s.z < 143)).toEqual([]); expect(air.filter(ofGallery).length).toBeGreaterThanOrEqual(GALLERIES.length * 2);
  });
  it('has everybody on a gallery stand on its boards', () => {
    for (const p of ABOVE) expect(solids.some((s) => Math.abs(p.x - s.x) < s.hx && Math.abs(p.z - s.z) < s.hz && Math.abs(s.high - p.y!) < 0.05), `${p.x}, ${p.z}`).toBe(true);
  });
  it('is heard two streets away, and not beyond', () => { expect(heardAt(5).left).toBe(1); expect(heardAt(60).left).toBeGreaterThan(0.1); expect(heardAt(60).to).toBeLessThan(heardAt(10).to); expect(heardAt(151).left).toBe(0); });
  it('lets the hawkers take turns', () => {
    const had: number[] = []; let last = -1; for (let i = 0; i < 40; i++) { const n = next({ x: 1, z: 122 }, last, (i * 0.37) % 1); expect(n).not.toBe(last); had.push(n); last = n; }
    expect(new Set(had).size).toBeGreaterThan(3); expect(next({ x: 400, z: 400 }, 0, 0.5)).toBe(-1); for (const { voice } of WHO) expect(takes('effects', voice).length, voice).toBe(2);
  });
  it('has nobody of the ring stand in anything', () => { for (const p of RING) expect(solids.find((s) => s.high > 0.2 && s.low < 1.8 && Math.abs(s.x - p.x) < s.hx + 0.2 && Math.abs(s.z - p.z) < s.hz + 0.2), `${p.x}, ${p.z}`).toBeUndefined(); });
});
