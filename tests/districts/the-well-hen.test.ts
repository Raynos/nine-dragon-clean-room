// The hen of The Well (src/districts/the-well/hen-way.ts): she can always be caught, never leaves the street's lane, and is in her basket when nobody wants her.
import { describe, expect, it } from 'vitest';
import { BASKET, BREATH, HEN, Hen, LONG, SHY, lane } from '../../src/districts/the-well/hen-way';
import { AT } from '../../src/districts/the-well/where';
import { zone } from '../../src/districts/the-well/zone';

const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** he goes straight at her, so fast, until he can pick her up and she no longer runs */
function hunts(pace: number, from: number): { secs: number; darts: number; lowest: number; most: number } {
  const hen = new Hen(), l = lane(from), him = { x: l.x, y: AT.y, z: l.z }; hen.tells(0); let darts = 0, was = false, lowest = Infinity, most = 0;
  for (let t = 0; t < 90; t += 1 / 60) {
    hen.tick(1 / 60, him); if (hen.runs && !was) darts++; was = hen.runs; lowest = Math.min(lowest, hen.s); most = Math.max(most, hen.s); const d = far(him, hen.at); if (d < 1.5 && !hen.runs) return { secs: t, darts, lowest, most };
    const k = Math.min(1, (pace / 60) / Math.max(.01, d)); him.x += (hen.at.x - him.x) * k; him.z += (hen.at.z - him.z) * k;
  }
  return { secs: 99, darts, lowest, most };
}
describe('the hen of The Well', () => {
  it('is caught by whoever goes on after her, from either side, walking or running, and never at once', () => {
    for (const pace of [2, 4.5, 7]) for (const from of [0, 8, LONG]) { const r = hunts(pace, from); expect.soft(r.secs, `${pace} m/s from ${from}`).toBeLessThan(40); expect.soft(r.darts).toBeGreaterThanOrEqual(2); expect.soft(r.darts).toBeLessThanOrEqual(BREATH); expect.soft(r.lowest).toBeGreaterThanOrEqual(0); expect.soft(r.most).toBeLessThanOrEqual(LONG); }
  });
  it('gets her breath back when he leaves her alone', () => {
    const hen = new Hen(); hen.tells(0); for (let i = 0; i < 60 * 30; i++) hen.tick(1 / 60, { x: hen.at.x + 1, y: AT.y, z: hen.at.z }); expect(hen.tired).toBe(true);
    for (let i = 0; i < 60 * 12; i++) hen.tick(1 / 60, { x: hen.at.x + SHY * 4, y: AT.y, z: hen.at.z }); expect(hen.breath).toBe(BREATH);
  });
  it('sits in her basket over the rail before and after, and goes with him in between', () => {
    const hen = new Hen(), him = { x: 1, y: AT.y, z: 40 }; hen.tick(.1, him); expect(hen.at.y).toBeGreaterThan(AT.y + 5); hen.tells(0); hen.tick(.1, him); expect(hen.at.y).toBeLessThan(AT.y + .2); hen.tells(1); hen.tick(.1, him); expect(far(hen.at, him)).toBe(0);
    hen.tells(2); for (let i = 0; i < 100; i++) hen.tick(.1, him); expect(hen.hook).toBe(BASKET.high);
  });
  it('is what the contract points at, wherever she goes', () => {
    const job = zone.jobs.find((j) => j.work?.kind === 'bring' && j.work.take.at === HEN.at); expect(job).toBeTruthy(); if (job?.work?.kind !== 'bring') return; job.work.tells?.(0); expect(HEN.is).toBe('loose'); job.work.tells?.(2); expect(HEN.is).toBe('basket');
  });
});
