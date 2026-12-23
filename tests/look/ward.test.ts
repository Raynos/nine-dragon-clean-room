import { describe, expect, it } from 'vitest';
import { BRIDGES, STREET, glideAt } from '../../src/look/hall/ward';
import { Block } from '../../src/look/kit/block';
import { BY_HAND, sizeOf } from '../../src/look/street/by-hand';
import { dress } from '../../src/look/street/dress';
import { streetLook } from '../../src/look/street/look';
import { wardRoofs } from '../../src/look/street/m4';
import { faults, onWay } from '../../src/look/street/plan';

const PLAN = { ...STREET, day: true, sky: (_x: number, z: number) => glideAt(z) - 7 };
/** what hangs over the middle of the street above a height of its own: the highest corner over it, for every metre */
const over = (b: Block, from: number): { z: number; y: number }[] => { const out: { z: number; y: number }[] = []; for (const g of [b.walls, b.washing, b.leaves]) { if (!g.triangles) continue; const p = g.build().attributes.position!; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 2.6 && p.getZ(i) > 1 && p.getY(i) > from) out.push({ z: p.getZ(i), y: p.getY(i) }); } return out; };
describe('the street under the glide of mission 4', () => {
  it('strings nothing into the air he flies through, and nothing low over the fight', () => {
    expect(faults(PLAN)).toEqual([]); const b = new Block(); wardRoofs(b); const all = over(b, .5); expect(all.length).toBeGreaterThan(500);
    expect(all.filter((q) => q.y > glideAt(q.z) - 6.5)).toEqual([]); expect(all.filter((q) => q.z > 106 && q.y < 3.4)).toEqual([]); expect(all.filter((q) => BRIDGES.some((e) => Math.abs(e.z - q.z) < 3.4 && q.y > e.y - 1))).toEqual([]);
    for (const q of dress(PLAN).pieces.flatMap((p) => p.hung)) if (q.part === 'wire' || q.ask.to) expect(q.at[1], `${q.part} at ${q.at[2].toFixed(0)}`).toBeLessThan(glideAt(q.at[2]) - 6.4);
    // (and without that rule some would hang there)
    const { sky, ...open } = PLAN; expect(sky(0, 0)).toBe(23); expect(dress(open).pieces.flatMap((p) => p.hung).filter((q) => q.ask.to && q.at[1] > glideAt(q.at[2]) - 6.4).length).toBeGreaterThan(0);
  });
  it('sets things before its homes and none into the free way', () => { for (const { name, at } of BY_HAND['m4-ward']!) { const q = onWay(PLAN.way, at[0], at[2]), [w, , d] = sizeOf(name); expect(q.off - (name.includes('stool') ? Math.max(w, d) : d) / 2, name).toBeGreaterThan(q.free / 2 - .06); } });
  it('stays under 900,000 triangles and 40 lamps', () => { const q = streetLook(PLAN, wardRoofs), L = q.look, n = { walls: L.shapes['m4-ward']!.triangles, leaves: L.green.triangles, cloth: L.cloth.triangles, awnings: L.awnings.triangles, goods: L.goods.triangles, wet: L.wet.triangles }; console.log(JSON.stringify(n), 'lamps', q.lamps.length, 'solids', q.solids.length); expect(Object.values(n).reduce((a, b) => a + b)).toBeLessThan(9e5); expect(q.lamps.length).toBeLessThan(40); });
});
