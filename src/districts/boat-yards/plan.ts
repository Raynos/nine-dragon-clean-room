// North of Riverside's quay, up to the foot of the dam: the boat builders' bank. A way along the river, a yard with a boat in frame and a slip into the water, a lane behind the houses at the
// edge of the gorge, and under the dam a square where fish is sold round a crane. The houses are the city's own; the shops, the paving, the rails and all that stands about are ours. City metres.
import type { V3 } from '../../look/parts/shape';
import type { Trade } from '../../look/doors/fronts';
import type { Front, StreetPlan } from '../../look/street/plan';
import { at, beside, lineOf, type End, type Piece, type Quarter } from '../quarter';
import { STREET } from '../riverside/where';
import { also, drawn } from './yard';
import { BRIDGE, SLIP, Y } from './where';

/** where our paving begins, at the end of the quay's, and where it ends under the dam */ export const SOUTH = -128.1, NORTH = -207.6;
/** the paving's edge at the river, half a metre inside the bank */ export const BANK: readonly (readonly [x: number, z: number])[] = [[-55.35, SOUTH], [-55, -146], [-54.5, -176], [-54.5, NORTH]];
export const bank = lineOf(BANK);
/** and in the west, over the gorge */ export const EDGE = -81.4;

const OUT = .03, foot = [STREET, STREET] as const;
/** the two houses that are drawn anew: x0, x1, z0, z1 and the roof */ export const HOUSES = [[-68.85, -60.75, -143.55, -135.25, 81], [-66.6, -56.8, -175.45, -166.15, 79]] as const;
const front = (id: string, left: readonly [number, number], right: readonly [number, number], top: number, deep: number, sells: readonly Trade[] | null, doorAt: number): Front => ({ id, left, right, foot, top, deep, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [{ id: `boat-yards ${id}`, at: doorAt, y: Y, wide: 1.2, high: 2.5, open: false }] });
const TRADES: readonly (readonly [river: readonly Trade[], lane: readonly Trade[] | null])[] = [[['hardware', 'noodles'], null], [['fish', 'tea'], ['hardware', 'smith']]];
export const FRONTS: readonly Front[] = HOUSES.flatMap(([x0, x1, z0, z1, top], i) => [front(`river ${i}`, [x1 + OUT, z1], [x1 + OUT, z0], top, x1 - x0, TRADES[i]![0], 1.2), front(`lane ${i}`, [x0 - OUT, z0], [x0 - OUT, z1], top, x1 - x0, TRADES[i]![1], z1 - z0 - 1.3)]);
/** the slim house further north, which stands askew: its walls stay the city's, ours hang before them */
const askew = (u: number, v: number): readonly [number, number] => { const t = 9 * Math.PI / 180; return [-61.9 + u * Math.cos(t) + v * Math.sin(t), -180.5 - u * Math.sin(t) + v * Math.cos(t)]; };
const ENDS: readonly End[] = [
  { left: [-68.85, -135.22], right: [-60.75, -135.22], top: 81, sign: 'store' }, { left: [-60.75, -143.58], right: [-68.85, -143.58], top: 81, sign: 'canteen' },
  { left: [-66.6, -166.12], right: [-56.8, -166.12], top: 79, sign: 'seafood' }, { left: [-56.8, -175.48], right: [-66.6, -175.48], top: 79, sign: 'inn' },
  { left: askew(3.45, 3.9), right: askew(3.45, -3.9), top: 78.8, sign: 'congee' }, { left: askew(-3.45, -3.9), right: askew(-3.45, 3.9), top: 78.8, sign: 'laundry' }, { left: askew(3.25, -4.1), right: askew(-3.25, -4.1), top: 78.8, sign: 'tea' },
];
const way = ([[-57.9, -130, 3], [-57.9, -143, 3], [-60, -146.6, 3], [-75, -146.6, 3], [-75, -135, 3], [-75, -146.6, 3], [-70.4, -148, 2], [-70, -156.5, 4], [-72.4, -168, 4], [-70.6, -178, 3], [-70.6, -194, 3], [-68, -200, 4], [-65, -194, 2], [-55.9, -192, 1], [-55.9, -167, 1]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'boat-yards', seed: 6107, bare: true, way, yard: 3, fronts: FRONTS };

const LAMPS: Quarter['lamps'] = [...[-133, -145.6, -166.5, -180, -193].map((z) => [bank(z) - .45, z, -90] as const), [-69.6, -146.4, 180], [-80.9, -157, 90], [-80.9, -168.5, 90], [-72.8, -195.4, 0], [-80.9, -195, 90]];
/** cords of paper lanterns: from the first house to the pier, over the lane, and across the fish square */
const LINES: Quarter['lines'] = [[-69, -140, -80.8, -146.5, 4.6], [-60.6, -136, bank(-133) - .45, -133, 3.05], [-66.8, -168, -78.2, -172.4, 5], [-66.8, -174, -77.9, -178, 4.8], [-72.8, -195.4, -80.9, -195, 3.05], [-72.8, -195.4, -63.2, -200.6, 4.2]];
const GOODS: Quarter['goods'] = [
  // the fish square: ice and baskets along the dam and the gorge
  ['stallIce', -78.4, -206.4, 0, 3], ['stallIce', -74.6, -206.4, 0, 8], ['stall', -70.8, -206.4, 0, 15], ['stallIce', -67, -206.4, 0, 12], ['basket', -76.5, -206.2, 0, 6], ['basket', -72.8, -206.3, 0, 11], ['crates', -65, -206.6, 0, 4], ['crates', -80.6, -204.6, 90, 9],
  // before the houses and in the lane
  ['stall', -68, -128.7, 0, 21], ['crates', -61.8, -144.1, 0, 6], ['gas', -69.3, -134.6, 0, 3], ['pot', -60, -134.6, 0, 14], ['carton', -67.2, -165.5, 20, 2], ['crates', -67.2, -176.2, 90, 12], ['basket', -57.4, -176.4, 0, 16], ['pot', -56.2, -165.4, 0, 18],
  ['cart', -79.2, -138, 8, 6], ['crates', -80.6, -142.6, 90, 7], ['stall', -80.9, -163.4, 90, 27], ['gas', -80.8, -160.8, 0, 5],
];
export const BENCHES: Quarter['benches'] = [[bank(-139) - .75, -139, 90], [bank(-171) - .75, -171, 90], [bank(-187) - .75, -187, 90], [-80.7, -153.4, -90]];
/** the tea counter at the first house's northern end */ export const TEA = [-64.8, -145.3, 180] as const;
const THINGS: Quarter['things'] = [
  ['tea-counter', TEA[0], TEA[1], TEA[2]], ['loading-basket', -57.2, -129.6, 20], ['jute-sack', -67.4, -155.6, 0], ['jute-sack', -67.2, -154.9, 60], ['hamper', -63.6, -206.4, 0], ['loading-basket', -76.6, -199.4, 40], ['loading-basket', -75.7, -199.9, 75], ['hanging-balance', -72.7, -206.5, 0],
  ['rice-jar', -67.6, -181.4, 0], ['rice-jar', -67.7, -182.2, 30], ['back-basket', -57.2, -192.4, 90], ['hamper', -80.6, -155.2, 90], ['loading-basket', -56.4, -158, 10],
];

const edge = at(EDGE), east = (z0: number, z1: number, west = edge): Piece[] => beside(BANK, west, z0, z1, 'east');
const GROUND: readonly Piece[] = [...east(-133.2, SOUTH, at(-72)), ...east(-178.4, -133.2), ...east(-193.8, -178.4, at(-73.4)), ...east(NORTH, -193.8)];
/** a run of the river's rail from north to south, and one over the gorge from south to north: left to right as one sees them */
const river = (z0: number, z1: number): Quarter['rails'][number][] => { const cuts = [z0, ...BANK.map(([, z]) => z).filter((z) => z > z0 + .01 && z < z1 - .01).sort((a, b) => a - b), z1]; return cuts.slice(1).map((z, i) => [bank(cuts[i]!), cuts[i]!, bank(z), z] as const); };
const gorge = (z0: number, z1: number): Quarter['rails'][number] => [EDGE, z0, EDGE, z1];
export const QUARTER: Quarter = {
  plan: PLAN, y: Y, ground: GROUND, ends: ENDS, lamps: LAMPS, lines: LINES, goods: GOODS, benches: BENCHES, things: THINGS, more: drawn, also,
  // (open at the slip, and where the bridge's steps stand)
  rails: [...river(-205, BRIDGE.z - 2.3), ...river(BRIDGE.z + 2.3, SLIP.z - SLIP.half), ...river(SLIP.z + SLIP.half, SOUTH), gorge(-133.2, -148.1), gorge(-151.1, -171.1), gorge(-174.1, -178.2), gorge(-194, -205)],
};
