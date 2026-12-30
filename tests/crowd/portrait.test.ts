import { expect, it } from 'vitest';
import { cityRoster } from '../../src/crowd/wardrobe';
import { tailor } from '../../src/town/tailor';

it.each(['skewer 5', 'porter 8', 'granny 2'])('supports the lip bow and a complete blink at both eyes of %s', key => {
  const resident = cityRoster().find(o => o.key === key)!;
  const { marks } = tailor({ ...resident, figure: undefined }, { street: true }).head;
  const { ey, ez, lidClose } = marks;
  const lip = marks.lipLine!, upper = marks.lidUp!, lower = marks.lidLow!;
  expect(lip.length).toBeGreaterThanOrEqual(9);
  // Even on a slight smile there must be points to each side of the
  // philtrum before the raised outer corners pull toward the cheeks.
  const centre = lip.length >> 1;
  expect(lip[centre + 1][0] - lip[centre][0]).toBeLessThan(.0067);
  expect(lip[centre - 1][0] - lip[centre][0]).toBeGreaterThan(-.0067);
  expect(Math.min(lip[centre + 2][1], lip[centre - 2][1])).toBeGreaterThan(lip[centre][1]);
  // A sharp V through the middle survives even a broad smile. Keep
  // this saddle shallow, including on the small jaw.
  const slope = (i: number): number => (lip[centre + i][1] - lip[centre][1]) / Math.abs(lip[centre + i][0] - lip[centre][0]);
  expect(Math.max(slope(1), slope(-1))).toBeLessThan(.086);
  const middle = upper.length >> 1;
  expect(upper.length).toBeGreaterThanOrEqual(7);
  expect(Math.abs(upper[middle][0] - marks.ex!)).toBeLessThan(.004);
  const [, y, z] = upper[middle];
  const closed = ey! + (y - ey!) * Math.cos(lidClose!) - (z - ez!) * Math.sin(lidClose!);
  expect(closed).toBeLessThan(lower[middle][1]);
  expect(closed).toBeGreaterThan(lower[middle][1] - .003);
});
