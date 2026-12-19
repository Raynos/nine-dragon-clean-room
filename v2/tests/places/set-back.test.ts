// Nothing the plain city draws lies in a plane with a hand-built floor: the two would win each pixel by turns, and flicker.
import { describe, expect, it } from 'vitest';
import { HandCity } from '../../src/ground/city';
import { SUNNY } from '../../src/ground/sunny';
import { BEHIND, setBack } from '../../src/look/far';
import { massing } from '../../src/places/massing';

describe('the plain city round the hand-built one', () => {
  const { walls } = massing(new Set(SUNNY.map((p) => p.id))), back = setBack(walls), city = new HandCity(SUNNY);
  /** floors in one plane with a deck they lie on, when each deck is drawn `by` lower than planned */
  const shared = (by: (i: number) => number): string[] => {
    const tops = walls.flatMap((w, i) => (!w.basis && w.size[1] === Math.min(...w.size) ? [{ w, top: w.at[1] + w.size[1] / 2 - by(i) }] : [])), bad: string[] = [];
    for (const [id, b] of city.builds) for (const p of b.parts) {
      if (p.ghost || p.shade !== 'floor' || (p.rot && Math.abs(p.rot.x) + Math.abs(p.rot.z) > 0.01)) continue;
      for (const { w, top } of tops) if (Math.abs(top - p.y - p.hy) < 0.02 && Math.abs(p.x - w.at[0]) < w.size[0] / 2 && Math.abs(p.z - w.at[2]) < w.size[2] / 2) bad.push(`${id} floor at ${[p.x, p.y + p.hy, p.z].map((v) => v.toFixed(1))}`);
    }
    return bad;
  };
  it('keeps every deck under the floors that lie on it, a slanted one too', () => {
    expect(shared(() => 0).length).toBeGreaterThan(0); // (as planned they do share a plane: the Lantern Arcade did)
    expect(shared((i) => back[i])).toEqual([]);
  });
  it('is set back all over, and nothing is thinned away', () => {
    walls.forEach((w, i) => { const thin = Math.min(...w.size); expect(back[i]).toBeGreaterThanOrEqual(Math.min(BEHIND, thin * 0.4)); expect(thin - 2 * back[i]).toBeGreaterThan(0); });
  });
});
