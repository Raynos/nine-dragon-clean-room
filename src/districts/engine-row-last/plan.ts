// The last street as the street kit takes it (src/look/street/plan.ts): twelve house fronts, each with one door that is shut, and the rail where no house stands.
import type { Front, StreetPlan } from '../../look/street/plan';
import { lastStair } from '../last-stair/open';
import { BEHIND, EDGE, FRONTS, HOUSES, NORTH, RETURNS, ROAD, SOUTH, WAY, WEST as WESTS, edgeAt, faceAt, frontAt, type House, type V2 } from './where';

// (a house's doors and signs follow from the plan's seed and its own name. These are chosen so that no door is walled up or nailed shut, for people live behind
// all twelve, and so that no market's neon hangs in a street where nothing is sold: hence `5a`)
const NAMES = ['1', '2', '3', '4', '5a', '6'] as const;
const door = (id: string, h: House, from: number) => [{ id: `${id} door`, at: Math.abs(h.door - from), y: ROAD, wide: 1.2, high: 2.3, open: false }], rail = (id: string, a: V2, b: V2): Front => ({ id, kind: 'rail', left: a, right: b, foot: [ROAD, ROAD], top: ROAD, deep: 0, doors: [] });
/** Behind the last house the way up to Engine Row comes in over the rail and goes on over the rock (../last-stair), once it is open: no rail at its landing, and none behind the house */
const WAY_IN = lastStair(), LANDS = -163.98;
export const WEST = WAY_IN ? WESTS.slice(0, 1) : WESTS;
/** the edge over the gorge where one can walk up to it, from north to south */
export const RAILS: readonly (readonly [V2, V2])[] = [[EDGE[0]!, EDGE[1]!], [EDGE[1]!, [edgeAt(FRONTS[0]!.north), FRONTS[0]!.north]], WAY_IN ? [[edgeAt(LANDS), LANDS], EDGE[6]!] : [[edgeAt(FRONTS[5]!.south), FRONTS[5]!.south], EDGE[6]!]];
export const PLAN: StreetPlan = {
  id: 'engine-row-last', seed: 4302, bare: true,
  way: WAY.map(([x, z]) => ({ at: [x, ROAD, z], free: 3.6 })),
  fronts: [
    ...HOUSES.map((h, i): Front => ({ id: `west ${NAMES[i]}`, left: [faceAt(h.south), h.south], right: [faceAt(h.north), h.north], foot: [ROAD, ROAD], top: h.top, deep: 7, ground: 'homes', corner: true, open: true, doors: door(`west ${NAMES[i]}`, h, h.south) })),
    ...FRONTS.map((h, i): Front => ({ id: `east ${i + 1}`, left: [frontAt(h.north), h.north], right: [frontAt(h.south), h.south], foot: [ROAD, ROAD], top: h.top, deep: 1, ground: 'homes', sides: false, doors: door(`east ${i + 1}`, h, h.north) })),
    ...RAILS.map(([a, b], i) => ({ ...rail(`gorge ${i + 1}`, a, b), ends: b === EDGE[6] })), ...WEST.map(([a, b], i) => rail(`west edge ${i + 1}`, b, a)), { ...rail('south', SOUTH[1], SOUTH[0]), ends: true },
    ...RETURNS.map(([a, b], i) => ({ ...rail(`south turn ${i + 1}`, a, b), ends: true })),
    rail('north', NORTH[0], NORTH[1]), rail('behind', BEHIND[0], BEHIND[1]),
  ],
};
