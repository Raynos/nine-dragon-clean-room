import { describe, expect, it } from 'vitest';
import { MARKET } from '../../src/one/crowds';
import { STARTLE, Startle } from '../../src/one/startle';

const T = 1 / 60, FAR = { x: 0, y: 0, z: 0 }, run = (s: Startle, secs: number, him = FAR, each?: () => void): void => { for (let i = 0; i < secs * 60; i++) { s.tick(T, him); each?.(); } };
const apart = (s: Startle): number => { let d = 9; s.people.forEach((a, i) => s.people.forEach((b, k) => { if (k > i) d = Math.min(d, Math.hypot(a.x - b.x, a.z - b.z)); })); return d; };
describe('the market when he comes through its roof', () => {
  it('talks before, throws up its arms, gasps and stares, and talks again', () => {
    const s = new Startle(MARKET), all = (): Set<string> => new Set(s.people.map((p) => p.pose ?? 'runs')); run(s, 2); expect(all()).toContain('talk'); expect(all()).not.toContain('startled');
    s.falls(FAR); run(s, 0.9); expect(s.people.filter((p) => p.pose === 'startled').length).toBeGreaterThan(5); expect(s.people.filter((p) => p.pose === 'grips').length).toBeGreaterThan(3);
    run(s, 6); expect(all()).not.toContain('startled'); expect(all()).not.toContain('talk'); expect(all()).toContain('gasps'); expect(all()).toContain('stares');
    run(s, 34); expect(all()).toContain('talk');
  });
  it('sees it one after the other', () => { const s = new Startle(MARKET), t = MARKET.map((_, i) => s.sees(i).toFixed(2)); expect(new Set(t).size).toBeGreaterThan(MARKET.length * 0.7); expect(Math.min(...t.map(Number))).toBeLessThan(0.3); });
  it('steps back from him, and the children are with their mothers', () => {
    const s = new Startle(MARKET); s.falls(FAR); run(s, 5);
    MARKET.forEach((p, i) => { const q = s.people[i]; if (p.back) expect(Math.hypot(q.x, q.z)).toBeGreaterThan(Math.hypot(p.x, p.z) + 0.1); if (p.pulls !== undefined) { const c = s.people[p.pulls]; expect(Math.hypot(c.x - q.x, c.z - q.z)).toBeLessThan(0.4); } });
  });
  it('gives way when he comes near, and comes back', () => {
    const i = MARKET.findIndex((p) => p.back && p.with === undefined && p.pulls === undefined), p = MARKET[i], s = new Startle(MARKET); s.falls(FAR); run(s, 6); const was = { ...s.people[i] };
    run(s, 2, { x: p.x, y: 0, z: p.z - 1.6 }); expect(Math.hypot(s.people[i].x - was.x, s.people[i].z - was.z)).toBeGreaterThan(0.2); run(s, 8); expect(Math.hypot(s.people[i].x - was.x, s.people[i].z - was.z)).toBeLessThan(0.2);
  });
  it('never stands in one another, and moves without a jump', () => {
    const s = new Startle(MARKET); s.falls(FAR); let was = s.people.map((p) => ({ ...p })), most = 0, least = 9;
    run(s, 45, { x: 2, y: 0, z: 1 }, () => { s.people.forEach((p, i) => { most = Math.max(most, Math.hypot(p.x - was[i].x, p.z - was[i].z)); }); was = s.people.map((p) => ({ ...p })); least = Math.min(least, apart(s)); });
    expect(most).toBeLessThan(STARTLE.runs * 1.1 * T * 1.02); expect(least).toBeGreaterThan(0.3);
  });
  it('leaves the fight its ground, from four and a half seconds after he has landed, but for a strip at the eastern shop (kit/wreck-hall.ts)', () => {
    const s = new Startle(MARKET); s.falls(FAR); run(s, 4.5);
    run(s, 40, { x: 4, y: 0, z: 3 }, () => { for (const p of s.people) { expect(p.z > -2.8 && p.z < 1.7).toBe(false); expect(p.z > 2.9 && p.z < 6.1 && p.x < 12.9).toBe(false); expect(p.x < -2.1 && p.z > 6.4).toBe(false); expect(p.x > 3.9 && p.x < 5.1 && p.z < -4).toBe(false); expect(Math.hypot(p.x - 8.6, p.z - 5.3)).toBeGreaterThan(1.6); } });
  });
  it('stands still while the lamps are out', () => { const s = new Startle(MARKET); s.still(true); const was = JSON.stringify(s.people); run(s, 5); expect(JSON.stringify(s.people)).toBe(was); expect(was).not.toContain('"talk"'); s.still(false); run(s, 40); expect(s.people.some((p) => p.pose === 'talk')).toBe(true); });
});
