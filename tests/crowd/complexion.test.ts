// The market's skin detail is registered to each resident before animation,
// independently of which street job and clothes they happen to wear.
import { expect, it } from 'vitest';
import { complexion, registration } from '../../src/crowd/complexion';
import { wanted } from '../../src/crowd/cut';
import { uvAtSkin } from '../../src/hero/head';
import { tailor } from '../../src/town/tailor';

it('keeps adult age detail off the children and varies it within each age group', () => {
  expect(complexion(9, 1, 0)).toBe(-1);
  for (const sex of [0, 1]) {
    const tones = new Set<number>();
    for (const age of [24, 45, 70]) for (const variation of [0, 1]) {
      const tile = complexion(age, sex, variation);
      expect(tile).toBeGreaterThanOrEqual(0);
      expect(tile).toBeLessThan(12);
      expect(complexion(age, sex, variation + 2)).toBe(tile);
      tones.add(tile);
    }
    expect(tones.size).toBe(6);
  }
});

it('aligns detail with the eyes and lip seam on the street’s different skulls', () => {
  for (const slot of [0, 1, 2, 4, 8]) {
    const { head } = tailor({ ...wanted(slot), figure: undefined });
    const marks = head.marks, { ex, ey, ez, R, yM } = marks;
    const [x, y, w, h] = registration(marks)!;
    const [eye, line] = uvAtSkin(ex!, ey!, ez! + R!);
    // Independently project the resident's eyes back through the atlas
    // crop and require the 63 mm spacing used to rasterize the source.
    const crop = ((eye - x) / w - .5) * 1.24;
    const mm = Math.sin(Math.PI * crop / (3 - 2 * Math.abs(crop))) * 82.31;
    expect(mm * 2).toBeCloseTo(63, 2);
    expect(y + h * 60 / 176).toBeCloseTo(1 - line, 6);
    expect(y + h * 128 / 176).toBeCloseTo(1 - uvAtSkin(0, yM!, 0)[1], 6);
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
    expect(x + w).toBeLessThan(1);
    expect(y + h).toBeLessThan(1);
  }
  expect(registration({})).toBeNull();
});
