// Station Road (D24): its street has no fault, lorries can pass, and the railing keeps its gaps.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/station-road/card';
import { GAPS, PIECES } from '../../src/districts/station-road/edge';
import { PLAN, RAILS, Y } from '../../src/districts/station-road/plan';
import { LAMPS, LONG, on, stands } from '../../src/districts/station-road/things';
import { faults, onWay } from '../../src/look/street/plan';

test('the street kit takes the plan as it is', () => { expect(faults(PLAN)).toEqual([]); });
test('a lane 5 m wide stays free of everything that stands on the road, for a lorry', () => {
  for (const { name, at, half } of stands()) expect(onWay(PLAN.way, at[0], at[2]).off - half, name).toBeGreaterThan(2.2);
  expect(Math.max(...LAMPS)).toBeLessThan(LONG);
});
test('the railing stands at the drop on every metre but the gaps', () => {
  const long = RAILS.reduce((n, [a, b, c, d]) => n + Math.hypot(c - a, d - b), 0), railed = PIECES.reduce((n, p) => n + p.wide, 0);
  expect(railed).toBeGreaterThan(long - GAPS.length * 7); expect(railed).toBeLessThan(long - GAPS.length * 2);
  for (const [z] of GAPS) expect(PIECES.every((p) => Math.abs(p.at[2] - z) > 1.5)).toBe(true);
});
test('the plain paving is covered, and what lies under the road is not', () => {
  const [road] = card.covers!; expect(road!.max.y).toBeGreaterThan(Y); expect(road!.min.y).toBeGreaterThan(Y - 1.2);
  const [x, , z] = on(LONG / 2, 0).at; expect(x > road!.min.x && x < road!.max.x && z > road!.min.z && z < road!.max.z).toBe(true);
});
