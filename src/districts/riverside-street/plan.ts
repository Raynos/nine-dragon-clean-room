// Her street as the street kit takes it (src/look/street/plan.ts): three gaming houses, hers, and the rail over the river. What their ground floors are is in houses.ts.
import type { Front, StreetPlan } from '../../look/street/plan';
import { HER, HERS, HOUSES, RAIL, RED, ROAD, ROW, WAY, on } from './where';

const TOPS = [7.4, 9.6, 8.2] as const, MUD = { scan: 'plaster-mossy', tint: [0.62, 0.5, 0.4] } as const;
export const PLAN: StreetPlan = {
  id: 'riverside-street', seed: 911, bare: true, yard: 3, way: WAY.map(([x, z]) => ({ at: [x, ROAD, z], free: 3 })),
  fronts: [
    ...HOUSES.map(([a, b], i): Front => ({ id: `games ${i + 1}`, left: on(a, ROW), right: on(b, ROW), foot: [ROAD, ROAD], top: ROAD + TOPS[i]!, deep: 1.3, ground: 'blank', base: MUD, tidy: true, corner: true, doors: [] })),
    { id: 'hers', left: on(HER[0], HERS), right: on(HER[1], HERS), foot: [ROAD, ROAD], top: ROAD + 7.8, deep: 1.2, ground: 'blank', base: MUD, tidy: true, doors: [{ id: 'the red door', at: RED - HER[0], y: ROAD, wide: 1.6, high: 2.4, open: false }] },
    { id: 'river', kind: 'rail', left: RAIL[1], right: RAIL[0], foot: [ROAD, ROAD], top: ROAD, deep: 0, doors: [] },
  ],
};
