import { describe, expect, it } from 'vitest';
import { Green } from '../../src/look/green/green';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { clouds, stainAt, type Drip } from '../../src/look/stand/plaster';
import { dice } from '../../src/look/stand/street';
import { SUNNY_BOXES, SUNNY_SPOT, sunny } from '../../src/look/stand/sunny';
import { awning } from '../../src/look/green/awning';

const [walls, ground] = [0, 1].map(() => new Shape()) as [Shape, Shape], green = new Green(), linen = new Green(), sails = new Green(), wares = new Green();
sunny(walls, ground, green, linen, sails, true, wares);

describe('the sunny street', () => {
  it('stays inside its budget of triangles', () => {
    expect(walls.triangles + ground.triangles + green.triangles + linen.triangles + sails.triangles + wares.triangles).toBeLessThan(900_000);
  });

  it('draws only the awning by the lens fine', () => {
    const MOST = 38_000, count = (near: 0 | 1 | 2): number => { const c = new Green(); awning(c, { seed: 60, wide: 3.9, out: 2.7, cloth: 'teal', near }); return c.triangles; };
    expect(sails.triangles).toBeLessThan(MOST);
    // what it must catch: one more drawn as fine as that
    expect(sails.triangles + count(2) - count(1)).toBeGreaterThan(MOST);
  });

  it('keeps the lens out of everything that stands in the light', () => {
    const [x, y, z] = SUNNY_SPOT.eye;
    for (const [lo, hi] of SUNNY_BOXES) expect(x > lo[0] && x < hi[0] && y > lo[1] && y < hi[1] && z > lo[2] && z < hi[2]).toBe(false);
  });

  it('leaves the palace free: nothing high stands before its wings', () => {
    const before = (at: readonly number[]): number => { let n = 0; for (let i = 0; i < at.length; i += 3) if (Math.abs(at[i]!) < 9 && at[i + 1]! > 6 && at[i + 2]! < -34.5 && at[i + 2]! > -40.5) n++; return n; }, p = [...walls.build().attributes.position!.array];
    expect(before(p)).toBe(0);
    // what it must catch: the rows going on to the end, as they did
    expect(before([...p, -5.2, 12, -38])).toBe(1);
  });

  it('has no point that is not a number', () => {
    const bad = (s: Shape | Green): number => [...s.build().attributes.position!.array].filter((v) => !Number.isFinite(v)).length;
    expect([walls, ground, green, linen, sails, wares].map(bad)).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe('old plaster', () => {
  const soft = clouds(dice(53)), sill: Drip = { x0: 1, x1: 2.2, y: 8, long: 1.5 }, bright = (c: Readonly<V3>): number => (c[0] + c[1] + c[2]) / 3;
  const mean = (y: number, drips: readonly Drip[]): number => { let sum = 0; for (let i = 0; i < 60; i++) sum += bright(stainAt(1 + i * .02, y, 15, drips, soft)); return sum / 60; };

  it('is darker under a sill than it would be without one, and not over it', () => {
    expect(mean(7.7, [sill])).toBeLessThan(mean(7.7, []) * .85);
    expect(mean(8.3, [sill])).toBe(mean(8.3, []));
  });
  it('lets the run fade as it goes down', () => {
    const lost = (y: number): number => 1 - mean(y, [sill]) / mean(y, []);
    expect(lost(7.7)).toBeGreaterThan(lost(5.5) * 1.5);
  });
  it('runs red under iron', () => {
    const [r, , b] = [0, 1, 2].map((c) => { let sum = 0; for (let i = 0; i < 60; i++) sum += stainAt(1 + i * .02, 7.7, 15, [{ ...sill, rust: 1 }], soft)[c]; return sum; }); const [r0, , b0] = [0, 1, 2].map((c) => { let sum = 0; for (let i = 0; i < 60; i++) sum += stainAt(1 + i * .02, 7.7, 15, [], soft)[c]; return sum; });
    expect(r / b).toBeGreaterThan(r0 / b0 * 1.1);
  });
});
