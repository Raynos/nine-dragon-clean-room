// What hangs on the bare walls (src/things/wall.ts): on the wall, inside its field, and in nobody's way
import { describe, expect, it } from 'vitest';
import CELLS from '../../src/things/papers.json';
import FIELDS from '../../src/things/walls.json';
import { along, dressed, floorAt, HEAD, most, plans, type Field } from '../../src/things/wall';

const field = (i: number, o: Partial<Field> = {}): Field => { const wide = 2.5 + (i * 1.7) % 9, high = 2.6 + (i * 0.37) % 3; return { id: `t:${i}`, at: [i * 20, 100, 0], out: [0, 1], wide, high, floors: Array.from({ length: Math.ceil(wide / 0.5) + 1 }, () => 100), top: null, room: i % 3 ? 3 : 1.3, floor: 7, ...o }; };
/** a stair down along the wall, as in the light stairwell */ const stair = (i: number): Field => { const f = field(i); return field(i, { id: `s:${i}`, high: 3, top: 103.4, room: 2.4, floors: Array.from({ length: Math.ceil(f.wide / 0.5) + 1 }, (_, k) => 100.17 - Math.max(0, k - 1) * 0.345) }); };
/** those that are really in the city, hung by hand */ const ours = FIELDS as unknown as Field[];
const many = [...Array.from({ length: 60 }, (_, i) => field(i)), ...Array.from({ length: 30 }, (_, i) => stair(i))], every = [...many, ...ours], under = (f: Field, x: number): number => floorAt(f, x) ?? 0;
const corners = (f: Field, level: 0 | 1): number[][] => { const { tin, goods, prints } = dressed(f, level), out: number[][] = []; for (const s of [tin, goods, prints]) { if (!s.triangles) continue; const p = s.build().getAttribute('position'); for (let k = 0; k < p.count; k++) out.push([p.getX(k), p.getY(k), p.getZ(k)]); } return out; };

describe('what hangs on a bare wall', () => {
  it('stays inside its field and lies on the wall', () => {
    for (const f of every) for (const level of [0, 1] as const) {
      const l = corners(f, level) as [number, number, number][], top = (f.top ? f.top - f.at[1] : f.high) + 0.03;
      expect(l.length, f.id).toBeGreaterThan(0); expect(Math.min(...l.map((c) => c[0])), f.id).toBeGreaterThan(-0.12); expect(Math.max(...l.map((c) => c[0])), f.id).toBeLessThan(f.wide + 0.12); expect(Math.min(...l.map(([x, y]) => y - Math.min(0, under(f, x)))), f.id).toBeGreaterThan(-0.12); expect(Math.max(...l.map((c) => c[1])), f.id).toBeLessThan(top); expect(Math.min(...l.map((c) => c[2])), f.id).toBeGreaterThan(-0.03); expect(Math.max(...l.map((c) => c[2])), f.id).toBeLessThan(0.36);
    }
  });
  it('is in nobody\'s way below the height of a head', () => { for (const f of every) for (const [x, y, z] of corners(f, 0) as [number, number, number][]) if (y - under(f, x) < HEAD - 0.06 && z > Math.max(most(f.room), 0.075) + 0.012) throw new Error(`${f.id}: ${z.toFixed(3)} m out at ${y.toFixed(2)}, along ${x.toFixed(2)}`); });
  it('has no two of the same side by side, and a stretch of bare wall between what belongs together', () => {
    for (const f of many) { const l = plans(f); for (let i = 1; i < l.length; i++) expect(l[i]!.is).not.toBe(l[i - 1]!.is); expect(l.length).toBeGreaterThan(0); expect(l.length).toBeLessThan(f.wide / 1.4 + 1); if (f.wide > 7) expect(Math.max(...[0, ...l.map((q) => q.x)].map((x, i, a) => (a[i + 1] ?? f.wide) - x)), f.id).toBeGreaterThan(2.2); }
    expect(new Set(many.map((f) => plans(f).map((q) => q.is).join())).size).toBeGreaterThan(18);
  });
  it('sets a door only where the floor is even', () => { for (let i = 0; i < 60; i++) { const f = field(i, { floors: Array.from({ length: 30 }, (_, k) => 100 + k * 0.2) }); expect(plans(f).some((q) => q.is === 'door')).toBe(false); expect(floorAt(f, 1)).toBeCloseTo(0.4); expect(floorAt(f, 1.25)).toBeCloseTo(0.5); } expect(along(stair(3), 0.5, 2.5).length).toBe(2); expect(along(stair(3), 0, 2.5).length).toBeLessThanOrEqual(3); });
  it('has nothing near black, for that reads as a hole in the wall', () => { for (const f of every) { const { tin } = dressed(f, 0); if (!tin.triangles) continue; const t = tin.build().getAttribute('aTint'); let dark = 0; for (let k = 0; k < t.count; k++) if (Math.max(t.getX(k), t.getY(k), t.getZ(k)) * 2 < 0.11) dark++; expect(dark, f.id).toBe(0); } });
  it('keeps everything printed on its sheet, with room round it', () => { const l = Object.entries(CELLS) as unknown as [string, [number, number, number, number]][]; for (const [n, [x, y, w, h]] of l) { expect(x + w, n).toBeLessThanOrEqual(2047); expect(y + h, n).toBeLessThanOrEqual(1535); for (const [m, [a, b, c, d]] of l) if (m !== n) expect(x + w + 1 < a || a + c + 1 < x || y + h + 1 < b || b + d + 1 < y, `${n} and ${m}`).toBe(true); } });
  it('is light: few triangles close by, far fewer from farther off', () => { const n = (f: Field, l: 0 | 1): number => { const d = dressed(f, l); return d.tin.triangles + d.goods.triangles + d.prints.triangles; }; for (const f of every) { expect(n(f, 0), f.id).toBeLessThan(9000); expect(n(f, 1), f.id).toBeLessThan(1600); } });
});
