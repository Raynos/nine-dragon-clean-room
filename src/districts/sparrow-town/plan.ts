// Sparrow Town's first street as the street kit takes it (src/look/street/plan.ts): the homes at the cliff's side, the backs of the six bays, and the rail
// at the drop. Only the lamps and windows know two states: lit as long as the city sends power, and dark (`dead`) once the riverside has closed.
import type { Front, StreetPlan } from '../../look/street/plan';
import { OPEN } from './way-down';
import { BACK, BAYS, CEILING, CLOSE, FLOOR, HALF, LONG, spot } from './where';

const at = (s: number, q: number): readonly [number, number] => { const [x, , z] = spot(s, q); return [x, z]; };
const home = (id: string, from: number, to: number, q: number, more: Partial<Front> = {}): Front => ({ id, left: at(from, q), right: at(to, q), foot: [FLOOR, FLOOR], top: CEILING - .1, lid: false, corner: true, deep: 4, doors: [], ground: 'homes', ...more });
const door = (id: string, m: number) => ({ id, at: m, y: FLOOR, wide: 1.2, high: 2.4, open: false });
/** The rail at the drop, open only where the steel stair goes down (way-down.ts). Its pieces, 6 m each at most */
const rails: Front[] = [[.2, OPEN.from] as const, [OPEN.to, 6.05] as const, ...Array.from({ length: 9 }, (_, i) => [6.05 + i * 5.85, 11.9 + i * 5.85] as const)].map(([a, b], i) => { return { id: `rail ${i}`, kind: 'rail' as const, left: at(b, HALF - .1), right: at(a, HALF - .1), foot: [FLOOR, FLOOR] as const, top: FLOOR, deep: 0, doors: [], ...(a === OPEN.to ? { ends: true } : {}) }; });
/** From the rail's northern end over to the cheek of the steps: through the gap one came to stand outside of it, with nothing but the drop before him */
const STEPS_RAIL: Front = { id: 'rail, by the steps', kind: 'rail', left: at(.2, HALF - .1), right: at(-.74, 2.83), foot: [FLOOR, FLOOR], top: FLOOR, deep: 0, doors: [] };
export const PLAN: StreetPlan = {
  id: 'sparrow-town-1', seed: 1714, bare: true, yard: 5.4,
  way: [.3, 8, 16, 25, 34, 42, 50, LONG - .6].map((s) => ({ at: spot(s, 0), free: 4, over: CEILING - FLOOR })),
  fronts: [
    home('home 1', .1, 8, CLOSE, { doors: [door('home 1 a', 2), door('home 1 b', 6.1)] }),
    ...BAYS.map((b, i) => home(`bay ${i}`, b.from, b.to, BACK, { ground: 'blank', tidy: true })),
    home('home 2', 34, 41.7, CLOSE, { doors: [door('home 2 a', 1.8), door('home 2 b', 5.9)] }), home('home 3', 41.9, 50.1, CLOSE, { doors: [door('home 3 a', 6.3)], ground: 'shops', sells: ['hardware', 'tea'], tidy: true }), home('home 4', 50.3, 58.4, CLOSE, { doors: [door('home 4 a', 2.1), door('home 4 b', 6)] }),
    ...rails, STEPS_RAIL,
  ],
};
/** as it is once the lamps are out */
export const DARK: StreetPlan = { ...PLAN, dead: true };
