import { expect, it } from 'vitest';
import { dining } from '../src/cityscape/dining';
import { Geo } from '../src/look/geo';
import type { KitChunk } from '../src/look/kit';
import { greatLantern } from '../src/look/pieces';
import { DINING_TABLES } from '../src/places/stack/market';

for (const phone of [true, false]) {
  const tier = phone ? 'phone' : 'desktop';
  it('keeps the two Food Deck aisles and the stair landing clear on ' + tier, () => {
    const g = new Geo();
    dining(g, phone);
    expect(g.vertexCount).toBeGreaterThan(0);
    expect(g.pos.every(Number.isFinite)).toBe(true);
    const loose: number[][] = [];
    // The rail ends at z=31. It starts again on the other side of the
    // two-metre landing. All the new hardware must stay on its own side.
    for (let k = 0; k < g.pos.length; k += 3) {
      const x = g.pos[k], y = g.pos[k + 1], z = g.pos[k + 2];
      if (y > .42 || y < -2) continue;
      if (x > -10.22 && (z < 31 || z > 33)) continue;
      if (DINING_TABLES.some(at => Math.hypot(x + 11.68, z - at) < 1.1)) continue;
      if (x < -16.935 && [18.397,25.063,31.743,44.479].some(at => Math.abs(z - at) < .19)) continue;
      loose.push([x,y,z]);
    }
    expect(loose.slice(0, 4)).toEqual([]);
  });

  it('suspends the silk shell in the atrium, outside the deck on ' + tier, () => {
    const pieces: Geo[] = [];
    const chunk = { addGeo(g: Geo) { pieces.push(g); } } as unknown as KitChunk;
    greatLantern(chunk, -5.59, 23.9, -.49, 4.83, 2.863, phone);
    expect(pieces).toHaveLength(1);
    const g = pieces[0];
    expect(g.col.every(Number.isFinite)).toBe(true);
    let low = Infinity, high = -Infinity, west = Infinity;
    for (let k = 0; k < g.pos.length; k += 3) {
      low = Math.min(low, g.pos[k+1]);
      high = Math.max(high, g.pos[k+1]);
      west = Math.min(west, g.pos[k]);
    }
    expect(west).toBeGreaterThan(-9);
    expect(low).toBeLessThan(-2);
    expect(high).toBeGreaterThan(5.014); // threaded into the cable saddle
    expect(high).toBeLessThan(5.318);
  });
}
