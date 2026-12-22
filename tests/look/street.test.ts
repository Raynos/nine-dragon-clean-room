import { describe, expect, it } from 'vitest';
import { dress } from '../../src/look/street/dress';
import { faults, longWay } from '../../src/look/street/plan';
import { TRIAL } from '../../src/look/street/trial';
import { whole } from './in-the-way';

describe('the street kit', () => {
  it('finds nothing wrong with the trial street, and says what is wrong with a bad one', () => {
    expect(faults(TRIAL)).toEqual([]); const f = TRIAL.fronts[0]!, bad = (change: Partial<typeof f>): string => faults({ ...TRIAL, fronts: [{ ...f, ...change }] }).join();
    expect(bad({ left: f.right, right: f.left })).toMatch(/turns its back/); expect(bad({ left: [-1, 8], right: [-1, -14] })).toMatch(/in the free way/); expect(bad({ doors: [{ ...f.doors[0]!, y: 1.4 }] })).toMatch(/sill/); expect(bad({ doors: [{ ...f.doors[0]!, to: undefined }] })).toMatch(/lead somewhere/); expect(bad({ doors: [{ ...f.doors[0]!, at: .3 }] })).toMatch(/does not fit/);
    expect(faults({ ...TRIAL, way: [{ at: [0, 0, 0], free: 4 }, { at: [0, 4, -10], free: 4 }] }).join()).toMatch(/too steep/); expect(faults({ ...TRIAL, bridges: [{ id: 'low', from: [-5, 2, 0], to: [5, 2, 0], wide: 2 }] }).join()).toMatch(/over the way/);
  });
  it('gives every door its place, open and shut as the list says', () => {
    const doors = dress(TRIAL).pieces.flatMap((p) => p.hung).filter((q) => q.part === 'door'), told = TRIAL.fronts.flatMap((f) => f.doors); expect(doors).toHaveLength(told.length);
    expect(doors.filter((q) => q.ask.open).map((q) => q.leads).sort()).toEqual(told.filter((d) => d.open).map((d) => d.to).sort());
  });
  it('cuts the street into pieces of 30 to 40 m, each light enough, the same every time', () => {
    const { pieces } = dress(TRIAL); expect(pieces.length).toBe(Math.round(longWay(TRIAL.way) / 35)); for (const p of pieces) { expect(p.to - p.from).toBeGreaterThan(28); expect(p.to - p.from).toBeLessThan(42); }
    const cost = pieces.map((p) => { const b = whole(p); return { walls: b.walls.triangles, all: b.triangles }; }); console.log('street kit, triangles a piece:', JSON.stringify(cost)); for (const c of cost) expect(c.all).toBeLessThan(200_000);
    expect(whole(dress(TRIAL).pieces[0]!).triangles).toBe(cost[0]!.all);
  });
  it('puts something in the way of light wherever a house stands', () => { const { solids } = dress(TRIAL); expect(solids.length).toBeGreaterThan(TRIAL.fronts.length * 2); for (const q of solids) for (const v of [q.x, q.y, q.z, q.hx, q.hy, q.hz]) expect(Number.isFinite(v)).toBe(true); });
});
