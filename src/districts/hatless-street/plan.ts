// The stair street as the street kit takes it (src/look/street/plan.ts): homes on both sides, whose roofs one can walk. Its lamps and windows know two states: lit, and out (`dead`) on the city's last day.
import type { Front, StreetPlan, WayPoint } from '../../look/street/plan';
import { DECK, DOORS, END, FIRST, FLIGHT, HALF, DEEP, LEVEL, N, RISE, ROOMS, STEPS, TERRACE, levelOf, roofOf, spot } from './where';

const at = (s: number, t: number): readonly [number, number] => { const [x, , z] = spot(s, t); return [x, z]; }, FREE = 3.8;
/** a front on one side from s0 to s1; its left end is the upper one at the rock, and the lower one at the gorge */
const front = (id: string, side: 1 | -1, s0: number, s1: number, y0: number, y1: number, top: number, more: Partial<Front> = {}): Front => ({ id, left: at(side > 0 ? s1 : s0, side * HALF), right: at(side > 0 ? s0 : s1, side * HALF), foot: side > 0 ? [DECK + y1, DECK + y0] : [DECK + y0, DECK + y1], top: DECK + top, deep: DEEP, walked: true, doors: [], ground: 'blank', ...more });
const way: WayPoint[] = [{ at: spot(.9, 0), free: FREE }], fronts: Front[] = [];
for (let k = 0; k < N; k++) {
  const s = FIRST + k * TERRACE, y = levelOf(k); way.push({ at: spot(s, 0, k * RISE), free: FREE, steps: STEPS }, { at: spot(s + FLIGHT, 0, y), free: FREE });
  for (const side of [1, -1] as const) {
    const n = DOORS.findIndex((d) => d.k === k && d.side === side), d = DOORS[n]!, from = s + FLIGHT, room = n === 9;
    // (a room's door stands in a bare end of the wall: the home keeps the rest)
    const bare = ROOMS.find((q) => q.k === k && q.side === side), a = bare && side < 0 ? bare.to : from, b = bare && side > 0 ? bare.from : from + LEVEL; if (bare) fronts.push(front(`room ${k}`, side, bare.from, bare.to, y, y, roofOf(k)));
    fronts.push(front(`flight ${k} ${side}`, side, s, from, k * RISE, y, roofOf(k)), front(`home ${n + 1}`, side, a, b, y, y, roofOf(k), {
      ground: 'homes', ...(room && { lid: false as const, deep: .3 }), doors: [{ id: `door ${n + 1}`, at: side > 0 ? b - d.s : d.s - a, y: DECK + y, wide: 1.1, high: 2.1, open: false, ...(room && { through: true }) }],
    }));
  }
}
way.push({ at: spot(END - 1.95, 0, levelOf(N - 1)), free: FREE });
fronts.push({ id: 'end', left: at(END, -HALF), right: at(END, HALF), foot: [DECK + levelOf(N - 1), DECK + levelOf(N - 1)], top: DECK + levelOf(N - 1) + 7.4, deep: 4, doors: [], ground: 'blank', tidy: true });
export const PLAN: StreetPlan = { id: 'hatless-street', seed: 1927, bare: true, way, fronts };
/** as it is on the last day */ export const OUT: StreetPlan = { ...PLAN, dead: true };
