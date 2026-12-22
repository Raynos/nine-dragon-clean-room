import { describe, expect, it } from 'vitest';
import { awning, awningFrame, awningShade, lieOf, type Awning } from '../../src/look/green/awning';
import { Green } from '../../src/look/green/green';
import { Shape } from '../../src/look/parts/shape';

const some = (near: 0 | 1 | 2, seeds = 14): Awning[] => Array.from({ length: seeds }, (_, i) => ({ seed: 60 + i, wide: 3.9, out: 2.5 + (i % 3) * .2, cloth: (['red', 'teal', 'rose'] as const)[i % 3]!, side: near === 2 && i % 2 ? 'dark' : 'same', near }));
const cloth = (o: Awning): Green => { const g = new Green(); awning(g, o); return g; }, frame = (o: Awning): Shape => { const s = new Shape(); awningFrame(s, { ...o, high: 3.15 }); return s; };
/** ridges across the middle of the cloth: how often it turns from rising to falling, by more than a centimetre */
const ridges = (y: (u: number) => number): number => { let n = 0, low = y(.04), high = low, up = true; for (let u = .04; u <= .96; u += .004) { const v = y(u); if (up) { high = Math.max(high, v); if (v < high - .01) { n++; up = false; low = v; } } else { low = Math.min(low, v); if (v > low + .01) { up = true; high = v; } } } return n; };

describe('a market awning', () => {
  it('has uneven folds, and no two hang alike', () => {
    const at = (o: Awning) => { const l = lieOf(o); return (u: number): number => l.top(u, .5)[1]; }, all = some(1).map((o) => ridges(at(o)));
    expect(Math.min(...all)).toBeGreaterThanOrEqual(4); expect(all.reduce((a, b) => a + b, 0) / all.length).toBeGreaterThan(5); expect(new Set(some(1).map((o) => at(o)(.37).toFixed(3))).size).toBeGreaterThan(11);
    // (what the judges called stiff: one even curve between the poles)
    expect(ridges((u) => -.2 * Math.sin(Math.PI * u))).toBeLessThan(4);
  });
  it('runs over the bar and down without a gap', () => { for (const o of some(1)) { const l = lieOf(o); for (const u of [0, .2, .55, 1]) { const gap = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!); expect(gap(l.top(u, 0), l.round(u, 0)), `${o.seed} ${u}`).toBeLessThan(.012); expect(gap(l.round(u, 1), l.hang(u, 0)), `${o.seed} ${u}`).toBeLessThan(.012); } } });
  it('ends in rounded lobes of different lengths', () => { for (const o of some(1)) { const l = lieOf(o), low = l.lobes.map((q) => l.hang((q.x0 + q.x1) / 2, 1)[1]), between = l.lobes.slice(1).map((q) => l.hang(q.x0, 1)[1]), mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / a.length; expect(l.lobes.length).toBeGreaterThanOrEqual(7); expect(mean(between) - mean(low), `${o.seed}`).toBeGreaterThan(.07); expect(new Set(l.lobes.map((q) => q.long.toFixed(2))).size).toBeGreaterThan(3); } });
  it('lets a tall man walk under its edge, and stays in its place', () => { for (const near of [0, 1, 2] as const) for (const o of some(near)) { const b = cloth(o).build().boundingBox!; expect(3.15 + b.min.y, `${o.seed}`).toBeGreaterThan(1.55); expect(b.max.y).toBeLessThan(.22); expect(Math.max(-b.min.x, b.max.x)).toBeLessThan(o.wide / 2 + .08); expect(b.min.z).toBeGreaterThan(-.01); expect(b.max.z).toBeLessThan(o.out + .3); } });
  it('lies on its rafters: none comes through', () => {
    const through = (lift: number): number => { let n = 0; for (const o of some(2, 8)) { const l = lieOf(o), g = frame(o).build(), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const v = 1 - p.getZ(i) / o.out; if (v < .06 || v > .94) continue; let u = p.getX(i) / o.wide + .5; if (u < 0 || u > 1) continue; for (let k = 0; k < 4; k++) u += (p.getX(i) - l.top(u, v)[0]) / o.wide; if (u > 0 && u < 1 && p.getY(i) + lift > l.top(u, v)[1] + .004) n++; } } return n; };
    expect(through(0)).toBeLessThan(12); expect(through(.12)).toBeGreaterThan(200);
  });
  it('faces up and out, no triangle turned over', () => { for (const near of [0, 1, 2] as const) { const g = cloth(some(near)[1]!).build(), p = g.getAttribute('position'), n = g.getAttribute('normal'), i = g.index!; let wrong = 0; for (let t = 0; t < i.count; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => [p.getX(i.getX(t + k)), p.getY(i.getX(t + k)), p.getZ(i.getX(t + k))]) as [number[], number[], number[]], d = b.map((v, k) => v - a[k]!), e = c.map((v, k) => v - a[k]!), f = [d[1]! * e[2]! - d[2]! * e[1]!, d[2]! * e[0]! - d[0]! * e[2]!, d[0]! * e[1]! - d[1]! * e[0]!], q = i.getX(t); if (f[0]! * n.getX(q) + f[1]! * n.getY(q) + f[2]! * n.getZ(q) < 0) wrong++; } expect(wrong / (i.count / 3)).toBeLessThan(.01); } });
  it('costs what it may: 38,000 triangles for the sunny street, poles and ties with it', () => {
    const street = [...some(2, 1), ...some(1, 5), ...some(0, 8)], c = new Green(), s = new Shape(); for (const o of street) { awning(c, o); awningFrame(s, { ...o, high: 3.15 }); } expect(c.triangles).toBe(10368 + 5 * 2496 + 8 * 840); expect(c.triangles + s.triangles).toBeLessThanOrEqual(38000);
  });
  it('is still where it is held, and moves most at its lowest edge', () => { const g = cloth(some(1)[0]!).build(), p = g.getAttribute('position'), w = g.getAttribute('aWind'), low = g.boundingBox!.min.y; let held = 0, free = 0; for (let i = 0; i < p.count; i++) { if (p.getZ(i) < .05) held = Math.max(held, w.getX(i)); if (p.getY(i) < low + .05) free = Math.max(free, w.getX(i)); } expect(held).toBeLessThan(.02); expect(free).toBeGreaterThan(.4); });
  it('says what it shades', () => { const o = some(1)[0]!, { corners, through } = awningShade(o); expect(corners).toHaveLength(4); expect(corners[1][2]).toBeCloseTo(o.out, 3); expect(through).toBeLessThan(.4); });
});
