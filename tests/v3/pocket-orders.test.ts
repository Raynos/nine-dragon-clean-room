import { expect, test } from 'vitest';
import { inOrder, lighter, ready } from '../../src/look/far/hand-over';
import { fitsRain, RAIN_OFFSET, RAIN_METRES, rainCopy } from '../../src/look/scans/runs';
import { COARSE, lotsOfWalls } from '../../src/zone/city/dress';
import { cutIn, TILE, type Shapes } from '../../src/zone/city/shapes';

const streets = import.meta.glob<{ shapes: Shapes }>('../../src/districts/*/shapes.ts');
const selected = process.env.POCKET_ORDERED?.split(',') ?? ['coil-steps'];

test('ordered phone lots retain the full distances of extrapolated wall faces', async () => {
  await ready();
  for (const name of selected) {
    const { shapes } = await streets['../../src/districts/' + name + '/shapes.ts']!();
    const { look } = shapes({ phone: true });
    const walls = Object.entries(look.shapes).flatMap(([id, s]) => s.triangles
      ? cutIn(look.shapes, id, TILE.walls).map(part => ({ part })) : []);
    const lots = lotsOfWalls(walls, 90_000);
    let packed = 0, raw = 0, large = 0, negative = 0, tiny = 0, changed = 0, min = 0, max = 60, rescued = 0;
    for (const lot of lots) {
      expect(fitsRain(lot), name).toBe(true);
      let outside = false, over = false;
      const reduced = lot.map(({ part }) => {
        const all = inOrder(part), { geometry, levels } = lighter(all, COARSE);
        const projected = levels[0]?.from === COARSE;
        const run = geometry.attributes.aRun!;
        expect(run.count).toBe(geometry.attributes.position!.count);
        for (let i = 0; i < run.array.length; i++) {
          const v = run.array[i]!;
          if (v >= 0 && v <= 60) continue;
          outside = true;
          if (!projected || v < Math.fround(-RAIN_OFFSET) || v > 60) over = true;
          min = Math.min(v, min);
          max = Math.max(v, max);
          negative += +(v < 0);
          large += +(v > 60);
          tiny += +(v >= -.0005 && v <= 60.0005);
        }
        all.geometry.dispose();
        part.dispose();
        return { part: geometry, projected };
      });
      expect(fitsRain(reduced.map(({ part }) => ({ part }))), name).toBe(!outside);
      expect(fitsRain(reduced), name).toBe(!over);
      changed += +outside;
      rescued += +(outside && !over);
      for (const { part } of reduced) {
        if (over) raw += part.attributes.position!.count;
        else {
          packed += part.attributes.position!.count;
          const before = part.attributes.aRun!.array;
          let worst = 0;
          rainCopy(part, () => {
            const words = part.attributes.aRun!.array;
            for (let i = 0; i < words.length; i++)
              worst = Math.max(worst, Math.abs(words[i]! / 65535 * RAIN_METRES - RAIN_OFFSET - before[i]!));
          });
          expect(worst, name).toBeLessThanOrEqual(.0005);
        }
        part.dispose();
      }
    }
    expect(Number.isFinite(min) && Number.isFinite(max)).toBe(true);
    expect(raw + packed).toBeGreaterThan(0);
    if (process.env.POCKET_ORDERED) console.log('Post-order distances', name, {
      lots: lots.length, changed, rescued, packed, raw, large, negative, tiny, min, max,
    });
  }
}, process.env.POCKET_ORDERED ? 150_000 : 15_000);
