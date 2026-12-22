import { describe, expect, it } from 'vitest';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { clouds, stainAt, type Drip } from '../../src/look/stand/plaster';
import { dice } from '../../src/look/stand/street';
import { SUNNY_BOXES, SUNNY_SPOT, sunny } from '../../src/look/stand/sunny';
import { awningCloth } from '../../src/look/things/market';

const [walls, ground, cloth, green] = [0, 1, 2, 3].map(() => new Shape()) as [Shape, Shape, Shape, Shape];
sunny(walls, ground, cloth, green);

describe('the sunny street', () => {
  it('stays inside its budget of triangles', () => {
    expect(walls.triangles + ground.triangles + cloth.triangles + green.triangles).toBeLessThan(900_000);
  });

  it('tears the awning by the lens and no other', () => {
    const MOST = 32_000, one = (seed: number, torn?: null): number => { const s = new Shape(); awningCloth(s, { seed, wide: 3.9, out: 2.9, high: 3.4, colours: [[.5, .05, .045], [.62, .58, .5]], ...(torn === null ? { torn } : {}) }); return s.triangles; };
    expect(cloth.triangles).toBeLessThan(MOST);
    // what it was: every ninth seed tears by itself, and two of those hang where nobody sees it
    expect(cloth.triangles + [63, 72].reduce((sum, seed) => sum + one(seed) - one(seed, null), 0)).toBeGreaterThan(MOST);
  });

  it('keeps the lens out of everything that stands in the light', () => {
    const [x, y, z] = SUNNY_SPOT.eye;
    for (const [lo, hi] of SUNNY_BOXES) expect(x > lo[0] && x < hi[0] && y > lo[1] && y < hi[1] && z > lo[2] && z < hi[2]).toBe(false);
  });

  it('has no point that is not a number', () => {
    const bad = (s: Shape): number => (s as unknown as { p: number[] }).p.filter((v) => !Number.isFinite(v)).length;
    expect([walls, ground, cloth, green].map(bad)).toEqual([0, 0, 0, 0]);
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
