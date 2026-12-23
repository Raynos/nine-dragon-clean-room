// The east of Goodnight Bridge as the street kit takes it: thirteen homes and the feet of the house over the street.
import type { Front, StreetPlan, WayPoint } from '../../look/street/plan';
import { DECK, MID } from '../goodnight-bridge/where';
import { EASTERN, FROM, OVER, TO } from './where';

type V2 = readonly [number, number];
/** a front on one side of the way, seen from the middle of it: on the side of the square (1) x runs from right to left */
const ends = (side: 1 | -1, x0: number, x1: number, q: number): { left: V2; right: V2 } => (side > 0 ? { left: [x1, MID + q], right: [x0, MID + q] } : { left: [x0, MID - q], right: [x1, MID - q] });
/** who trades here; all others are front rooms */
const SELLS: Readonly<Record<string, NonNullable<Front['sells']>>> = { 'east s1': ['noodles'], 'east n2': ['tailor'], 'east n4': ['electric'], 'east s5': ['herbs'], 'east n6': ['hardware'] };
const way = (x: number, free: number, over?: number): WayPoint => ({ at: [x, DECK, MID], free, ...(over ? { over } : {}) });
const floor = [DECK, DECK] as const;
export const PLAN: StreetPlan = {
  id: 'goodnight-bridge-east', seed: 2287, bare: true, yard: 6,
  way: [way(FROM, 6), way(48, 6), way(OVER.x - OVER.half, 6, 6.4), way(OVER.x + OVER.half, 6, 6.4), way(86, 6), way(TO, 6)],
  fronts: [
    ...EASTERN.map((h): Front => ({ id: h.id, ...ends(h.side, h.x0, h.x1, h.from), foot: floor, top: h.top, deep: h.to - h.from, doors: [], ground: SELLS[h.id] ? 'shops' : 'homes', ...(SELLS[h.id] && { sells: SELLS[h.id]! }) })),
    ...([1, -1] as const).map((side): Front => ({ id: `over the street ${side}`, ...ends(side, OVER.x - OVER.half, OVER.x + OVER.half, OVER.from), foot: floor, top: OVER.ceiling, deep: 6, doors: [], lid: false, ground: 'homes' })),
  ],
};
