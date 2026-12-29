// Engine Row as the street kit takes it (src/look/street/plan.ts): three houses with their backs to the rock's edge, and the keepers' shed between two engines.
import type { Front, StreetPlan } from '../../look/street/plan';
import { LIP, ROAD, SHELF, STRING, WAY } from './where';

/** the city's houses here: their front's x, from the south end to the north end, and the roof (its pieces are 6.5 m high) */
export const HOUSES = [
  { id: 'row 1', x: -229.4, south: -147.1, north: -159.7, top: 456.6, deep: 10.4, sells: ['tea', 'hardware'] }, { id: 'row 2', x: -228.95, south: -132.8, north: -143.2, top: 456.6, deep: 11, sells: ['noodles', 'tailor'] },
  { id: 'row 3', x: -228.95, south: -121.3, north: -132.1, top: 456.6, deep: 9.8, sells: ['fruit', 'tea'] }, { id: 'keepers', x: -230, south: -100.3, north: -106.9, top: 456.7, deep: 5, ground: 'homes' },
] as const;
/** The room in the first house has its door here, m from its south end; the room brings the door itself (indoors.ts) */
export const DOOR = 10.7;
const rail = (id: string, a: readonly [number, number], b: readonly [number, number]): Front => ({ id, kind: 'rail', left: a, right: b, foot: [ROAD, ROAD], top: ROAD, deep: 0, doors: [] });
export const PLAN: StreetPlan = {
  id: 'engine-row-1', seed: 2301, bare: true, yard: 3,
  way: WAY.map(([x, z, free]) => ({ at: [x, ROAD, z], free })),
  fronts: [
    ...HOUSES.map((h): Front => ({ id: h.id, left: [h.x, h.south], right: [h.x, h.north], foot: [SHELF, SHELF], top: h.top, deep: h.deep, doors: h.id === 'row 1' ? [{ id: 'row 1 door', at: DOOR, y: SHELF, wide: 1.24, high: 2.3, open: false, through: true }] : [], ...('sells' in h ? { sells: h.sells } : { ground: h.ground }) })),
    rail('meter stair', ...STRING),
    ...LIP.flatMap((line, i) => line.slice(1).map((b, k) => rail(`lip ${i} ${k}`, line[k]!, b))),
  ],
};
