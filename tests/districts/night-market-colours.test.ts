import { describe, expect, it } from 'vitest';
import { colours, GLASS, hangs, lying, STRINGS } from '../../src/districts/night-market/colours';
import { marketBetween } from '../../src/look/market/market';
import { Shape } from '../../src/look/parts/shape';

describe('the evening colours of the market', () => {
  it('lights four bulbs that hang there already, each in its own colour, and adds no lamp', async () => {
    const { lamps } = await marketBetween(false), before = lamps.map((l) => l.colour), s = new Shape(); colours(s, lamps);
    const changed = lamps.filter((l, i) => l.colour !== before[i]); expect(lamps.length).toBe(before.length); expect(changed.filter((l) => l.at[1] < 2.6).map((l) => l.colour).sort()).toEqual(GLASS.map((g) => g.colour).sort());
    expect(s.lamps.length).toBe(0); expect(s.triangles).toBeGreaterThan(0); expect(s.triangles).toBeLessThan(12000);
  }, 30000);
  it('lays no more than twenty-four lines in the paving, those of the coloured lamps among them, where they hang in the city', () => {
    const at = lying({ x: 100, y: 200, z: 300 }); expect(at.length).toBeLessThanOrEqual(24);
    for (const g of GLASS) expect(at.some((l) => Math.hypot(l.at[0] - 100 - g.x, l.at[2] - 300 - g.z) < 1.1), `${g.x}`).toBe(true);
  });
  it('hangs its strings of bulbs higher than a hat or the lens behind him', () => { for (const q of STRINGS) for (let t = 0; t <= 1; t += .05) expect(hangs(q, t)[1]).toBeGreaterThan(3.7); });
});
