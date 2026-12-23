// The small rules of mission 16 that have no fight in them: the count, the day of that room, the string, the cable, her way over the bridge. That it goes
// through from the first beat to the last is in their-windows.test.ts.
import { expect, it } from 'vitest';
import { STRING, Sweeps } from '../../src/one/m16/strings';
import { timeAt } from '../../src/one/m16/beach';
import { COUNT, Counting, KNOCKS, onWay, TALL } from '../../src/one/m16/nine';
import { onCable } from '../../src/districts/steel-door/where';

const counts = (holds: (c: Counting) => boolean) => { const c = new Counting(); for (let i = 0; i < 60 * 60 && !c.over; i++) c.tick(1 / 60, holds(c)); return c; };
it('they meet at forty: quick skips a floor, slow moves his lips, and in between nobody is teased', () => {
  const quick = counts(() => true), slow = counts((c) => c.v < 1.4), well = counts((c) => c.v < 4.5); for (const c of [quick, slow, well]) { expect(c.floor).toBe(TALL.hers); expect(Math.round(c.hers)).toBe(TALL.hers); }
  expect(quick.word).toBe('skipped'); expect(slow.word).toBe('lips'); expect(well.word).toBe(null); expect(well.ticks).toBe(TALL.lit - TALL.hers); expect(COUNT.sweep).toBe(4);
});
it('the lamp only gets weaker on its way down, and redder', () => { let last = timeAt(0); for (let k = 0.05; k <= 1.001; k += 0.05) { const t = timeAt(k); expect(t.falls).toBeLessThanOrEqual(last.falls + 1e-9); expect(t.fill).toBeLessThanOrEqual(last.fill + 1e-9); if (k < 0.93) expect(t.light[2] / t.light[0]).toBeLessThanOrEqual(last.light[2] / last.light[0] + 1e-9); last = t; } expect(last.falls).toBe(0); });
it('a string finds each of them once, and nobody who dodges or stands higher', () => { const s = new Sweeps({ x: 0, y: 0, z: 0 }, 2), met: unknown[] = []; for (let i = 0; i < 60 * STRING.every; i++) met.push(...s.tick(1 / 60, [{ id: 'him', pos: { x: 1, y: 0, z: 0 }, safe: false }, { id: 'dodges', pos: { x: 2, y: 0, z: 0 }, safe: true }, { id: 'high', pos: { x: 0, y: 2.5, z: 0 }, safe: false }, { id: 'far', pos: { x: 0, y: 0, z: 4 }, safe: false }])); expect(met).toEqual(['him']); });
it('she goes as far as the middle of the footbridge, without a jump anywhere', () => { let was = onWay(0); expect(was).toMatchObject(KNOCKS[0]!); for (let m = 0; m < 60; m += 0.05) { const p = onWay(m); expect(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)).toBeLessThan(0.12); was = p; } expect(was.over).toBe(true); });
it('the cable is some 370 m long and goes down all the way', () => { let long = 0; for (let i = 0; i < 100; i++) { const a = onCable(i / 100), b = onCable((i + 1) / 100); long += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (i < 88) expect(b.y).toBeLessThan(a.y); } expect(long).toBeGreaterThan(355); expect(long).toBeLessThan(385); });
