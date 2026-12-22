import { describe, expect, it } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { LEAST, Rough } from '../../src/look/things/make';
import { WAYS, wayOf, type Kind } from '../../src/look/ways/ways';
import { dice } from '../../src/look/stand/street';
import { inside } from './inside';

const draw = (k: Kind, least = 0, seed = 3): { s: Shape; h: ReturnType<Kind['draw']> } => { const s = least ? new Rough(least) : new Shape(); return { s, h: k.draw(s, dice(seed), k.size) }; };
/** how far the nearest point drawn is from a place */
const nearest = (s: Shape, at: readonly number[]): number => { const p = s.build().getAttribute('position'); let d = Infinity; for (let i = 0; i < p.count; i++) d = Math.min(d, Math.hypot(p.getX(i) - at[0]!, p.getY(i) - at[1]!, p.getZ(i) - at[2]!)); return d; };
describe('piers, arches, rails, bridges and galleries', () => {
  it('knows its kinds: four sorts and more, no name twice', () => { expect(new Set(WAYS.map((k) => k.name)).size).toBe(WAYS.length); for (const sort of ['pier', 'arch', 'rail', 'ring'] as const) expect(WAYS.filter((k) => k.sort === sort).length).toBeGreaterThan(1); expect(() => wayOf('drawbridge')).toThrow(); });
  for (const k of WAYS) describe(k.name, () => {
    it('stays within its cost at all three distances', () => { for (let seed = 1; seed < 7; seed++) { const [a, b, c] = [0, LEAST.street, LEAST.far].map((l) => draw(k, l, seed).s.triangles) as [number, number, number]; expect(a).toBeLessThan(10_000); expect(b).toBeLessThan(1800); expect(c).toBeLessThan(600); expect(c, 'and is still there from afar').toBeGreaterThan(8); expect(b).toBeLessThanOrEqual(a); } });
    it('shows its outside, not its inside', () => { for (const l of [0, LEAST.street, LEAST.far]) expect(inside(draw(k, l).s)).toBeLessThan(.02); });
    it('keeps its place from afar', () => { const a = draw(k).s.build().boundingBox!, c = draw(k, LEAST.far).s.build().boundingBox!; for (const q of ['x', 'y', 'z'] as const) { expect(Math.abs(a.min[q] - c.min[q])).toBeLessThan(.5); expect(Math.abs(a.max[q] - c.max[q])).toBeLessThan(.5); } });
    it('has something drawn wherever it says a player can stand or hang', () => {
      const { s, h } = draw(k); expect(h.stand.length + h.hang.length).toBeGreaterThan(0);
      for (const [lo, hi] of h.stand) { expect(hi[1]).toBeGreaterThanOrEqual(lo[1]); const p = s.build().getAttribute('position'); let top = false; for (let i = 0; i < p.count && !top; i++) top = Math.abs(p.getY(i) - hi[1]) < .06 && p.getX(i) > lo[0] - .3 && p.getX(i) < hi[0] + .3 && p.getZ(i) > lo[2] - .3 && p.getZ(i) < hi[2] + .3; expect(top, `a top at ${hi[1]}`).toBe(true); }
      for (const [a, b] of h.hang) for (const e of [a, b]) expect(nearest(s, e), `a bar at ${e.map((v) => v.toFixed(2))}`).toBeLessThan(.3);
    });
  });
  it('notices a place to hang that is not drawn', () => { const { s, h } = draw(wayOf('lattice pier')); const [a] = h.hang[0]!; expect(nearest(s, [a[0], a[1] + 20, a[2]])).toBeGreaterThan(.3); });
});
