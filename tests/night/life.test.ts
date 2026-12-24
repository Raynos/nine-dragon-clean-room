// The people of the market's great floor (src/night/life.ts): nobody stands in a table or a stall, and no stream of people leads through one.
import { describe, expect, it } from 'vitest';
import { HERE, SHOWS, THINGS } from '../../src/night/dress';
import { shapes } from '../../src/districts/night-market/shapes';
import { LIES } from '../../src/kit/wreck-hall';
import { AUDIENCE, BENCHES, BUYERS, DINERS, FLOWS, LOOKERS, OUTSIDE, SELLERS, STREAMS, TABLES } from '../../src/night/life';
import { Walker } from '../../src/night/walk';

/** what comes out of the art catalogue and stands on the floor: how wide, how high and how deep the half of it is */
const art = [...THINGS, ...SHOWS].flatMap(({ at: [x, y, z], solid }) => (solid && y < 1 ? [{ x, y: solid[1] / 2, z, hx: solid[0], hy: solid[1] / 2, hz: solid[2] }] : [])), props = HERE.filter((q) => !q.small && q.at[1] === 0).map(({ at: [x, , z] }) => ({ x: x!, y: 0.5, z: z!, hx: 0.4, hy: 0.5, hz: 0.3 }));
const near: { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { y: number; w: number } }[] = [...shapes({ phone: false }).ground!.solids, ...art, ...props].filter((b) => b.y + b.hy > 0.2 && b.y - b.hy < 1.7);
/** what is in the way at this place, in the city's metres */
const hit = (x: number, z: number, r: number): string | null => {
  const px = x - LIES.x, pz = z - LIES.z, b = near.find((q) => { const a = q.rot ? 2 * Math.atan2(q.rot.y, q.rot.w) : 0, dx = px - q.x, dz = pz - q.z, u = dx * Math.cos(a) - dz * Math.sin(a), w = dx * Math.sin(a) + dz * Math.cos(a); return Math.hypot(Math.max(0, Math.abs(u) - q.hx), Math.max(0, Math.abs(w) - q.hz)) < r; });
  return b ? `${(b.x + LIES.x).toFixed(1)}, ${(b.z + LIES.z).toFixed(1)}` : null;
};
describe('the people of the great floor', () => {
  it('stand free of everything', () => {
    const faults: string[] = []; for (const [name, list] of Object.entries({ SELLERS, BUYERS, LOOKERS, OUTSIDE: OUTSIDE.filter((q) => !q.seat), AUDIENCE: AUDIENCE.filter((q) => !q.seat) })) for (const { x, z } of list) { const h = hit(x, z, 0.12); if (h) faults.push(`${name} at ${x.toFixed(1)}, ${z.toFixed(1)}: ${h}`); }
    expect(faults).toEqual([]);
  });
  it('are three times as many as they were', () => { expect(SELLERS.length + BUYERS.length + DINERS.length + AUDIENCE.length + LOOKERS.length + FLOWS.length).toBeGreaterThan(200); expect(BENCHES.length + TABLES.length).toBeGreaterThan(20); });
  it('go in streams that no table, stall or column stands in', () => {
    const faults: string[] = []; for (const [n, { ring }] of STREAMS.entries()) ring.forEach(([x, z], i) => { const [a, b] = ring[(i + 1) % ring.length]!; for (let t = 0; t <= 1; t += 0.02) { const h = hit(x + (a - x) * t, z + (b - z) * t, 0.45); if (h) { faults.push(`stream ${n}, leg ${i} at ${(x + (a - x) * t).toFixed(1)}, ${(z + (b - z) * t).toFixed(1)}: ${h}`); break; } } });
    expect(faults).toEqual([]);
  });
  it('keep going, and out of the things, for three minutes', () => {
    const all = FLOWS.map(({ way, start }, i) => new Walker(way, 2210 + i * 23, start)), gone = all.map(() => 0), him = { x: 0, z: -900 }; let inside = 0, n = 0;
    for (let t = 0; t < 180 * 30; t++) all.forEach((w, i) => { w.tick(1 / 30, all.filter((o) => Math.abs(o.x - w.x) < 2.5 && Math.abs(o.z - w.z) < 2.5), him); gone[i]! += Math.hypot(w.vx, w.vz) / 30; if (t % 30 === 0) { n++; if (hit(w.x, w.z, 0.02)) inside++; } });
    expect(Math.min(...gone)).toBeGreaterThan(70); expect(inside / n).toBeLessThan(0.004);
  }, 60_000);
});
