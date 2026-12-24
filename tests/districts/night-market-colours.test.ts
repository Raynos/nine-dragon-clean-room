import { describe, expect, it } from 'vitest';
import { BUYERS, colours, damp, GLASS, hangs, lying, OUT, STRINGS } from '../../src/districts/night-market/colours';
import { marketBetween } from '../../src/look/market/market';
import { Shape } from '../../src/look/parts/shape';

describe('the evening colours of the market', () => {
  it('lights four bulbs that hang there already, each in its own colour, and adds no lamp', async () => {
    const { lamps } = await marketBetween(false), before = lamps.map((l) => l.colour), hung = lamps.map((l) => l.at), s = new Shape(); colours(s, lamps);
    const changed = lamps.filter((l, i) => l.colour !== before[i]); expect(lamps.length).toBe(before.length); expect(changed.filter((l) => l.at[1] < 2.6 && l.colour !== BUYERS).map((l) => l.colour).sort()).toEqual(GLASS.map((g) => g.colour).sort());
    // (and the four that stay warm shine from over the buyers, not from over the goods)
    const out = lamps.map((l, i) => ({ l, was: hung[i]! })).filter(({ l }) => l.colour === BUYERS); expect(out.length).toBe(4); for (const { l, was } of out) expect(Math.abs(was[2]) - Math.abs(l.at[2])).toBeCloseTo(OUT, 5);
    expect(s.lamps.length).toBe(0); expect(s.triangles).toBeGreaterThan(0); expect(s.triangles).toBeLessThan(12000);
  }, 30000);
  it('draws no more than twenty-four lines in the paving at a time, those of the coloured lamps among them, where they hang in the city', () => {
    const at = lying({ x: 100, y: 200, z: 300 }); expect(damp(false).most).toBeLessThanOrEqual(24);
    for (const g of GLASS) expect(at.some((l) => Math.hypot(l.at[0] - 100 - g.x, l.at[2] - 300 - g.z) < 1.1), `${g.x}`).toBe(true);
  });
  it('lays only a few on a phone, thinner and weaker', () => { const at = { x: 0, y: 0, z: 0 }, all = lying(at), few = lying(at, true), sum = (q: typeof all): number => q.reduce((a, l) => a + l.power * l.wide, 0); expect(damp(true).most).toBeLessThanOrEqual(8); expect(few.length).toBeLessThan(all.length / 2); expect(sum(few)).toBeLessThan(sum(all) * .4); });
  it('hangs its strings of bulbs higher than a hat or the lens behind him', () => { for (const q of STRINGS) for (let t = 0; t <= 1; t += .05) expect(hangs(q, t)[1]).toBeGreaterThan(3.7); });
});
