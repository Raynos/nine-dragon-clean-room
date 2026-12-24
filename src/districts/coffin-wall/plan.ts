// The street of the coffin makers, high on Coffin Row's cliff, at 206 m: 93 m of it before the rock, open over the gorge, and at its north end the square with the makers' hall in the rock and the
// head of the tower's bridge. The hall, the slabs and the stair in the rock are the city's own; the plank road was 2 m wide and is 7 m now. City metres.
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front, StreetPlan } from '../../look/street/plan';
import { at, type Piece, type Quarter } from '../quarter';
import { hall, posts } from './hall';
import { lids } from './shaft';
import { FACE, HALL, MOUTH, NORTH, RIM, SQUARE, Y, face, rim } from './where';

const door = (id: string, along: number) => ({ id: `makers ${id}`, at: along, y: Y + .03, wide: 1.2, high: 2.5, open: false });
const house = (id: string, left: readonly [number, number], right: readonly [number, number], top: number, sells: readonly Trade[] | null, o: Partial<Front> = {}): Front => ({ id, left, right, foot: [Y, Y], top, deep: 2.4, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [], ...o });
/** along the cliff: from z to z, its roof, what is sold there, and a door (m from its south end). Between the fifth and the sixth is the way to the stair */
const ROWS: readonly (readonly [south: number, north: number, top: number, sells: readonly Trade[] | null, door: number | null])[] = [
  [-83.6, -91.6, 213.2, ['tea', 'cakes'], 7.2], [-91.9, -97.6, 211.6, ['hardware'], null], [-97.8, -105.9, 214.3, ['smith', 'hardware'], 7.3], [-106.2, -114, 212.4, ['electric', 'tailor'], 7], [-114.2, -121.6, 214.3, ['coats', 'tailor'], .9],
  [-124.05, -131.8, 213.4, ['tea', 'noodles'], 6.9], [-132, -139.7, 211.8, null, 3.8], [-139.9, -150.6, 214.2, ['smith', 'herbs'], 9.7],
];
export const FRONTS: readonly Front[] = [
  ...ROWS.map(([a, b, top, sells, d], i) => house(`cliff ${i}`, [face(a), a], [face(b), b], top, sells, d === null ? {} : { doors: [door(`cliff ${i}`, d)] })),
  // the square, on both sides of the gate; the street north of it
  house('square south', [SQUARE.x, -151.0], [SQUARE.x, -156.4], 214.2, ['smith']), house('square north', [SQUARE.x, -161.8], [SQUARE.x, -168.9], 214.2, ['herbs', 'smith']),
  house('corner', [-91.7, -169.1], [-91.7, -176], 213.6, ['cakes'], { doors: [door('corner', 5.6)] }), house('north 0', [NORTH.x0 + .1, NORTH.z0 + .02], [-86.2, NORTH.z0 + .02], 214.2, ['tea', 'tea']), /* (beside it, before the lift tower, the way goes on: ../gorge-stairs) */ house('north 1', [-86, NORTH.z0 + .02], [-83.1, NORTH.z0 + .02], 212.2, ['fruit']),
];
const way = ([[-91.1, -86, 4], [-90, -95, 4], [-88.9, -106, 4], [-88.4, -116, 4], [-88.2, -128, 4], [-88.1, -150, 4], [-88, -166, 4], [-86, -172.6, 5], [-79, -172.6, 5]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'coffin-wall', seed: 8206, bare: true, way, yard: 3, fronts: FRONTS };

/** lamps on posts at the rail: x, z, and where the arm points (degrees, 0 to +z) */
const LAMPS: Quarter['lamps'] = [...[-90, -111, -131, -146.5].map((z) => [rim(z) - .45, z, -90] as const), [-79.2, -169.7, 180], [-91.2, -169.6, 90]];
const LINES: Quarter['lines'] = [[SQUARE.x + .1, -152, rim(-152) - .3, -153.4, 5.4], [SQUARE.x + .1, -167.6, rim(-166) - .3, -166, 5.4], [-91, NORTH.z0 + .2, -88.6, NORTH.z1 + .4, 5], [-83.3, NORTH.z0 + .2, -80.6, NORTH.z1 + .3, 5.2]];
/** out of the kit: part, x, z, turned by, seed. A stall stands with its back at the place */
const GOODS: Quarter['goods'] = [
  ['stall', -85.35, -128, -90, 13], ['stall', -86.35, -101.4, -90, 29], ['stall', -85.45, -139.6, -90, 34], ['crates', -92.6, -98.3, 90, 3], ['carton', -91.4, -113.9, 20, 4], ['pot', -91.5, -132, 0, 14], ['pot', -91.5, -139.8, 0, 18], ['pot', -85.6, -134, 0, 23], ['pot', -87.5, -88.2, 0, 31], ['gas', -91.7, -138.7, 0, 3],
  ['cart', -86.3, -118, 4, 7], ['basket', -86.4, -100, 0, 6], ['pot', -90.6, -168.7, 0, 37], ['stall', -89.6, NORTH.z0 + .35, 0, 41],
];
/** benches at the rail: he who sits looks along +z of it */
export const BENCHES: Quarter['benches'] = [[-87.75, -85, 90], [-86.1, -108.4, 90], [-85.55, -136.6, 90], [-85.55, -152.4, 90], [-91.05, -172.4, 90]];
/** the mourners' tea counter: x, z, turned by */ export const TEA = [-88.4, -175.2, 0] as const;
const THINGS: Quarter['things'] = [['tea-counter', ...TEA], ['rice-jar', -91.6, -133.4, 0], ['jute-sack', -92.4, -97.5, 0], ['hanging-balance', -91.2, -122, 90], ['rope-coils', -85.8, -120.2, 0], ['loading-basket', -86, -115.6, 30]];

/** the paving's western side: the houses, and at the stair in the rock the end of its steps */
const west = (z: number): number => (Math.abs(z - MOUTH.z) < MOUTH.half ? MOUTH.x1 : face(z)), CUTS = [...new Set([...FACE, ...RIM].map(([, z]) => z).concat(MOUTH.z - MOUTH.half, MOUTH.z + MOUTH.half))].filter((z) => z >= SQUARE.z1).sort((p, q) => p - q);
const GROUND: readonly Piece[] = [
  ...CUTS.slice(1).map((z, i): Piece => [west, rim, CUTS[i]!, z]), [at(SQUARE.x), rim, SQUARE.z0, SQUARE.z1], [at(NORTH.x0), at(NORTH.x1), NORTH.z0, NORTH.z1],
  [at(HALL.x0), at(SQUARE.x), HALL.gate[0], HALL.gate[1]], [at(HALL.x0), at(HALL.x1), HALL.gate[1], HALL.z1], [at(HALL.x0), at(HALL.x1), HALL.z0, HALL.gate[0]],
];
export const QUARTER: Quarter = {
  plan: PLAN, y: Y, alone: true, ground: GROUND, ends: [], lamps: LAMPS, lines: LINES, goods: GOODS, benches: BENCHES, things: THINGS, more(b) { hall(b); lids(b); }, also: posts,
  // from the bridge's head round the north street, and down the gorge to the south end
  rails: [[NORTH.x1, NORTH.z0, NORTH.x1, -175.3], [NORTH.x1, -169.9, NORTH.x1, NORTH.z1], [NORTH.x1, NORTH.z1, -84.9, NORTH.z1], ...[...RIM].reverse().slice(1).map(([x, z], i) => { const [ax, az] = RIM[RIM.length - 1 - i]!; return [ax, az, x, z] as const; }), [-87.7, -83.4, -94.95, -83.4]],
};
