import { expect, test } from 'vitest';
import { Day } from '../../pages/city/day';
import { Dress } from '../../src/zone/city/dress';

test.each([false, true])('the plain city sun uses the district shadow ranges, also when its second map is missing (%s)', district => {
  const day = new Day(), own = district ? new Day() : null, ranges: number[][] = [];
  const counts = Uint32Array.from({ length: 128 }, () => 72);
  const tile = {
    order: { levels: [{ from: 0, start: 0, counts }, { from: 24, start: 108, counts }] },
    stretch: [0, 108], d: 4, out: false,
    part: (start: number, count: number) => ranges.push([start, count]),
  };
  const street = { card: {}, thin: [tile], whole: [], lones: [] };
  const dress = Object.assign(Object.create(Dress.prototype) as object, {
    air: { hours: { shade: own?.shade ?? null } }, all: new Map([['stalls', street]]),
  }) as unknown as Dress;
  dress.casts(day.shade);
  if (own) expect(own.shade.around).toBe(day.shade.around);
  day.shade.around!(true); day.shade.around!(false);
  tile.out = true;
  day.shade.around!(true); day.shade.around!(false);
  expect(ranges).toEqual([[108, 72], [0, 108], [108, 72], [0, 0]]);
});
