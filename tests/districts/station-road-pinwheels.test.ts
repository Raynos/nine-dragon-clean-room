// The pinwheels on the railing south of Station Road (src/districts/station-road-south/pinwheels.ts): they stand on the railing, still but for a gust, and turn for whoever runs along them.
import { describe, expect, it } from 'vitest';
import { COUNT, WHEELS, gust, pinwheels, swept } from '../../src/districts/station-road-south/pinwheels';
import { on } from '../../src/districts/station-road-south/plan';
import { west } from '../../src/districts/station-road-south/shapes';
import { zone } from '../../src/districts/station-road-south/zone';

describe('the pinwheels south of Station Road', () => {
  it('stand on the railing, all of them', () => {
    for (let i = 0; i < COUNT; i++) { const [x, , z] = on(WHEELS.from + i * WHEELS.every, -3.98).at; expect.soft(Math.min(...west.PIECES.map((p) => Math.hypot(p.at[0] - x, p.at[2] - z))), `wheel ${i}`).toBeLessThan(1.3); }
  });
  it('turn by the wind now and then, one after the other, and fast for whoever runs past', () => {
    const calm = Array.from({ length: 170 }, (_, i) => gust(10, i / 10)).filter((v) => v < 1).length; expect(calm).toBeGreaterThan(110);
    const peak = (along: number): number => { let best = 0, at = 0; for (let t = 0; t < 17; t += .05) if (gust(along, t) > best) { best = gust(along, t); at = t; } return at; }; expect(peak(30) - peak(6)).toBeCloseTo(2, 1);
    expect(swept(1.3, 7)).toBeGreaterThan(20); expect(swept(3, 7)).toBe(0); expect(swept(1, 0)).toBe(0);
  });
  it('are laid anew every picture without a number that is none, even when he stands still or is set down elsewhere', () => {
    const all = pinwheels(), [x, y, z] = on(20, -2.6).at; for (const him of [{ x, y, z }, { x, y, z }, { x: 0, y: 0, z: 0 }, { x, y, z }]) all.draw(1 / 60, him); all.draw(0, { x, y, z });
    const wheels = all.group.children[0] as unknown as { instanceMatrix: { array: Float32Array } }; expect([...wheels.instanceMatrix.array].every(Number.isFinite)).toBe(true); all.end();
  });
  it('have a run along them that comes near enough to every one, and that he can win', () => {
    const run = zone.jobs.find((j) => j.work?.kind === 'run')?.work; if (run?.kind !== 'run') throw new Error('there is no run'); const { through, secs } = run, long = through.slice(1).reduce((n, b, i) => n + Math.hypot(b.x - through[i]!.x, b.z - through[i]!.z), 0);
    expect(long / secs, 'm/s').toBeLessThan(5); expect(long / secs).toBeGreaterThan(3); for (const q of through) expect(Math.min(...west.PIECES.map((p) => Math.hypot(p.at[0] - q.x, p.at[2] - q.z)))).toBeLessThan(2.4);
  });
});
