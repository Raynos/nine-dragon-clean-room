// The corner and the bridge at the south end of Station Road (D24): they join the street, no way off is open, and there is room round the benches.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/station-road-bridge/card';
import { bridge, corner, DECK, EDGES, LAMPS, STANDS, VIEW } from '../../src/districts/station-road-bridge/plan';
import { zone } from '../../src/districts/station-road-bridge/zone';
import { card as south } from '../../src/districts/station-road-south/card';
import { on, WEST } from '../../src/districts/station-road-south/plan';
import { STATION } from '../../src/look/catalogue/station';
import { faults } from '../../src/look/street/plan';
import { PLAN } from '../../src/districts/station-road-bridge/plan';

test('the street kit takes the plan as it is', () => { expect(faults(PLAN)).toEqual([]); });
test('it joins the street, and their shutters are one', () => {
  const [x, , z] = corner.on(corner.LONG, 0).at, a = on(0, 0).at; expect(Math.hypot(x - a[0], z - a[2])).toBeLessThan(.05);
  const there = south.ways!.find((w) => w.to === card.id)!, back = card.ways!.find((w) => w.to === south.id)!; expect(back.at).toEqual(there.at); expect(back.wide).toBe(there.wide);
});
test('the railing goes on without a gap, from the street round to the bridge and back', () => {
  const near = (p: readonly [number, number, number], all: readonly { at: readonly [number, number, number]; wide: number }[]): number => Math.min(...all.map((q) => Math.hypot(q.at[0] - p[0], q.at[2] - p[2]) - q.wide / 2)), end = WEST[0]!;
  expect(near([end[0], 0, end[1]], EDGES.street.PIECES) < near([end[2], 0, end[3]], EDGES.street.PIECES) ? near([end[0], 0, end[1]], EDGES.street.PIECES) : near([end[2], 0, end[3]], EDGES.street.PIECES)).toBeLessThan(.4);
  for (const [p, a, b] of [[[209.99, 0, 128.8], EDGES.street, EDGES.north], [[211.62, 0, 136.72], EDGES.corner, EDGES.south], [[193.39, 0, 132.36], EDGES.north, EDGES.north], [[195.07, 0, 140.12], EDGES.south, EDGES.south]] as const) for (const e of [a, b]) expect(near(p, e.PIECES), `${p[0]}, ${p[2]}`).toBeLessThan(.35);
});
test('there is room between benches, lamps, telescope and the find, and the middle of the bridge is free', () => {
  const all = [...STANDS.map((q) => ({ id: `${q.name} ${q.along}`, along: q.along, across: q.across, half: STATION[q.name].size[0]! / 2 })), { id: 'telescope', ...VIEW, half: .4 }, ...LAMPS.map((along) => ({ id: `lamp ${along}`, along, across: -3.62, half: .16 }))];
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a.along - b.along, a.across - b.across) - a.half - b.half, `${a.id} and ${b.id}`).toBeGreaterThan(.6)));
  for (const q of STANDS) expect(q.across - STATION[q.name].size[2]! / 2, q.name).toBeGreaterThan(1.5);
  for (const v of [...zone.finds!.views, ...zone.finds!.hidden]) expect(Math.abs(v.on!.at.y - DECK - .05)).toBeLessThan(.001);
  expect(bridge.LONG).toBeGreaterThan(LAMPS.at(-1)!);
});
