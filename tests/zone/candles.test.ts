// The candles on the sellers' tables (src/look/things/candles.ts), and what goes out with a street's power (src/zone/city/dress.ts).
import { expect, test } from 'vitest';
import { NORTH_STALLS, RAIL_STALLS } from '../../src/districts/west-market/stalls';
import { STALLS } from '../../src/districts/porters-row/dressing';
import { TOPS, candlesOn } from '../../src/districts/west-market/candles';
import { candleLamps, candles } from '../../src/look/things/candles';

test('every seller of the street has a candle, a third of them on a phone, and no two stand together', () => {
  const west = candlesOn([...RAIL_STALLS, ...NORTH_STALLS], false, TOPS), row = candlesOn(STALLS, false); expect(west).toHaveLength(RAIL_STALLS.length + NORTH_STALLS.length + TOPS.length); expect(row.length).toBeGreaterThanOrEqual(4);
  expect(candlesOn([...RAIL_STALLS, ...NORTH_STALLS], true, TOPS).length).toBeLessThanOrEqual(7); west.forEach((a, i) => { for (const b of west.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeGreaterThan(2); });
});
test('one mesh for all of them, a light over each flame', () => {
  const at = [[0, 1, 0], [5, 1, 0]] as const, { mesh, dispose } = candles(at), p = mesh.geometry.attributes.position!, lamps = candleLamps(at); expect(mesh.geometry.index!.count / 3).toBeLessThan(400); mesh.geometry.computeBoundingBox(); const { min, max } = mesh.geometry.boundingBox!;
  expect(min.y).toBeCloseTo(1, 2); expect(max.y).toBeLessThan(1.4); expect(p.count).toBeGreaterThan(50); expect(lamps).toHaveLength(2); expect(lamps[1]!.at[1]).toBeGreaterThan(max.y); dispose();
});
