// The market's skin detail is registered to each resident before animation,
// independently of which street job and clothes they happen to wear.
import { expect, it } from 'vitest';
import { complexion, registration, grooves } from '../../src/crowd/complexion';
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

it('folds the skin just behind each actual upper lid and follows the mouth in the same UVs', () => {
  for (const slot of [0, 2, 4, 5]) {
    const { marks } = tailor({ ...wanted(slot), figure: undefined }, { street: true }).head;
    const skin = grooves(marks, 0), old = grooves(marks, 4);
    expect(old.length).toBeGreaterThan(skin.length);
    for (const { path, wide, depth } of old) {
      expect(wide).toBeGreaterThan(0);
      expect(depth).toBeGreaterThan(0);
      expect(depth).toBeLessThan(.5);
      for (const [u, v] of path) expect(u > 0 && u < 1 && v > 0 && v < 1).toBe(true);
    }
    const matches = (x: number, y: number, z: number, lo: number, hi: number): boolean => {
      const [a, b] = uvAtSkin(x, y, z);
      return skin.some(line => line.path.some(([u, v]) => Math.abs(a - u) < .001 && v - b >= lo && v - b <= hi));
    };
    const upper = marks.lidUp!, [x, y, z] = upper[upper.length >> 1];
    for (const side of [-1, 1]) expect(matches(side * x, y, z, .005, .015)).toBe(true);
    const lips = marks.lipLine!, [a, b, c] = lips[lips.length >> 1];
    expect(matches(a, b, c, -.004, .004)).toBe(true);
  }
  expect(grooves({}, 1)).toEqual([]);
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
