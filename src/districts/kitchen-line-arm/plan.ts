// The walk of the long tables, for the street kit: two houses of its own toward the square, the open terrace on the other side.
import type { Front, StreetPlan } from '../../look/street/plan';
import { beside, FOOT, WALK } from './card';

/** houses along the cliff: from, to (metres along the walk), how high, and what they sell. South of them West Market begins */
const HOUSES: readonly (readonly [from: number, to: number, high: number, sells?: Front['sells']])[] = [
  [1, 9, 7.2, ['noodles', 'tea']], [9.3, 16, 10.4, ['roast']],
];
const BACK = -5.3;
export const FRONTS: readonly Front[] = HOUSES.map(([from, to, high, sells], i) => { const l = beside(to, BACK), r = beside(from, BACK); return { id: `cliff ${i + 1}`, left: [l.x, l.z], right: [r.x, r.z], foot: [FOOT, FOOT], top: FOOT + high, deep: 3, doors: [], ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}) } satisfies Front; });
/** the open notch between the terrace and the square: the terrace's side of it */
export const NOTCH: Front = { id: 'notch', kind: 'rail', left: [-179.4, 24.3], right: [-169.9, 28.5], foot: [FOOT, FOOT], top: FOOT, deep: 0, doors: [] };
export const PLAN: StreetPlan = { id: 'kitchen-line-arm', seed: 4111, way: WALK.slice(0, 3).map(([x, z]) => ({ at: [x, FOOT, z], free: 7.4 })), fronts: [...FRONTS, NOTCH] };
