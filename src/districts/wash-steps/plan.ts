// The river's other bank north of the quay: where the valley washes. From the covered bridge along the pumps' ring, with a landing stage and stalls against its wall, under the third bridge to a
// yard of coppers and sheets, stone steps into the river, and a drying tower under the dam. The houses are the city's own; the shops, the paving, the rail and what stands about are ours. City metres.
import type { V3 } from '../../look/parts/shape';
import type { Trade } from '../../look/doors/fronts';
import type { Front, StreetPlan } from '../../look/street/plan';
import { lineOf, type End, type Piece, type Quarter } from '../quarter';
import { STREET } from '../riverside/where';
import { also, drawn } from './wash';
import { STAGE, STEPS, Y } from './where';

/** from the covered bridge to the dam's foot */ export const SOUTH = -116.6, NORTH = -206.6;
/** the paving's edge at the river, half a metre inside the bank */ export const BANK: readonly (readonly [x: number, z: number])[] = [[-38.5, SOUTH], [-37.5, -176], [-37.5, NORTH]];
export const bank = lineOf(BANK);
/** and in the east, along the ring of the pumps and behind the houses */ export const BACK: readonly (readonly [x: number, z: number])[] = [[-27.4, SOUTH], [-29.6, -127], [-32.6, -135], [-32.8, -146], [-31.6, -152], [-27, -157], [-25.4, -163], [-25.4, NORTH]];

/** the two houses, which stand 4 degrees askew: the middle, the half of the width and depth, the roof */ export const HOUSES = [[-30.32, -167.93, 3.54, 3.77, 81], [-25.72, -184.22, 4.26, 4.65, 79]] as const;
type XZ = readonly [number, number];
const corner = ([cx, cz]: readonly [number, number, ...number[]], u: number, v: number): XZ => { const t = 4 * Math.PI / 180; return [cx + u * Math.cos(t) + v * Math.sin(t), cz - u * Math.sin(t) + v * Math.cos(t)]; };
const OUT = .03, foot = [STREET, STREET] as const, TRADES: readonly (readonly Trade[])[] = [['noodles', 'herbs'], ['tailor', 'hardware']];
export const FRONTS: readonly Front[] = HOUSES.map((h, i) => ({ id: `river ${i}`, left: corner(h, -h[2] - OUT, -h[3]), right: corner(h, -h[2] - OUT, h[3]), foot, top: h[4], deep: h[2] * 2, ground: 'shops', sells: TRADES[i]!, doors: [{ id: `wash-steps river ${i}`, at: 1.2, y: Y, wide: 1.2, high: 2.5, open: false }] }));
const ENDS: readonly End[] = HOUSES.flatMap((h, i): End[] => [{ left: corner(h, -h[2], h[3] + .03), right: corner(h, h[2], h[3] + .03), top: h[4], sign: i ? 'laundry' : 'inn' }, { left: corner(h, h[2], -h[3] - .03), right: corner(h, -h[2], -h[3] - .03), top: h[4], sign: i ? 'store' : 'laundry' }]);
const way = ([[-36.4, -118, 1.5], [-36, -134, 1.5], [-35.6, -146, 1.5], [-35.6, -156, 1.5], [-36, -170, 1], [-34.6, -175, 2], [-34.4, -189, 2], [-34.4, -204, 2]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'wash-steps', seed: 6211, bare: true, way, yard: 3, fronts: FRONTS };

const LAMPS: Quarter['lamps'] = [...[-119.6, -136.4, -148, -170.6, -191.4, -204].map((z) => [bank(z) + .45, z, 90] as const), [-26.4, -189.6, 0]];
const LINES: Quarter['lines'] = [[bank(-119.6) + .45, -119.6, -28, -121.4, 3.05], [bank(-136.4) + .45, -136.4, -33, -138.4, 3.05], [bank(-148) + .45, -148, -32.8, -146.4, 3.05], [bank(-170.6) + .45, -170.6, -34, -169.6, 3.05], [bank(-191.4) + .45, -191.4, -30, -188.6, 3.3]];
const GOODS: Quarter['goods'] = [
  // against the ring's wall
  ['stall', -29.2, -118.6, -90, 71], ['stall', -29.8, -122.4, -80, 76], ['basket', -30, -124.8, 0, 6], ['crates', -30.6, -125.8, -75, 5], ['stall', -27.2, -162.9, -90, 83] /* (beside the bridge's steps: it stood at their foot, and nobody came past) */, ['pot', -33.6, -133.4, 0, 14], ['gas', -33.8, -144.8, 0, 3], ['crates', -33.4, -149.2, -90, 8],
  // in the yard, and by the houses
  ['basket', -32.6, -179.2, 0, 11], ['basket', -32.2, -180, 0, 16], ['pot', -34.6, -163.4, 0, 18], ['pot', -26.2, -197.4, 0, 23] /* (in the corner: the sheet thieves stood behind it) */, ['crates', -26.6, -193.6, -90, 4], ['carton', -26.4, -194.6, 30, 2], ['gas', -29.95, -175.6, 0, 7] /* (behind the coppers: past them in the south one comes to the sailmakers) */,
];
export const BENCHES: Quarter['benches'] = [[bank(-123) + .75, -123, -90], [bank(-141) + .75, -141, -90], [bank(-165) + .75, -165, -90], [bank(-195) + .75, -195, -90]];
/** the tea counter against the ring's wall, half way to the third bridge */ export const TEA = [-32.7, -140.4, -90] as const;
const THINGS: Quarter['things'] = [['tea-counter', TEA[0], TEA[1], TEA[2]], ['hamper', -30.4, -180, 0], ['hamper', -29.9, -174.4, 90], ['loading-basket', -36.4, -188.8, 20], ['loading-basket', -35.6, -188.9, 70], ['hamper', -32.8, -189.4, 10], ['rice-jar', -29.8, -161.8, 0], ['back-basket', -37.2, -131, -90], ['jute-sack', -37.6, -124.9, 0], ['loading-basket', -27.2, -200.2, 0]];

/** both edges bend: cut wherever one of them does */
const GROUND: readonly Piece[] = (() => { const cuts = [...new Set([...BANK, ...BACK].map(([, z]) => z))].sort((a, b) => a - b), back = lineOf(BACK); return cuts.slice(1).map((z, i): Piece => [bank, back, cuts[i]!, z]); })();
/** a run of the river's rail from south to north: left to right as one sees it */
const river = (z0: number, z1: number): Quarter['rails'][number][] => { const cuts = [z0, ...BANK.map(([, z]) => z).filter((z) => z < z0 - .01 && z > z1 + .01), z1]; return cuts.slice(1).map((z, i) => [bank(cuts[i]!), cuts[i]!, bank(z), z] as const); };
export const QUARTER: Quarter = {
  plan: PLAN, y: Y, ground: GROUND, ends: ENDS, lamps: LAMPS, lines: LINES, goods: GOODS, benches: BENCHES, things: THINGS, more: drawn, also,
  // (open at the stage, where the third bridge comes down, and at the steps)
  rails: [...river(SOUTH, STAGE.z1), ...river(STAGE.z0, -157.7), ...river(-162.3, STEPS.z1 + .44), ...river(STEPS.z0 - .44, -205)],
};
