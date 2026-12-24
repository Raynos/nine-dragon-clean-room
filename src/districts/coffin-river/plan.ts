// The stone cutters' street: the lowest plank road under Coffin Row, 114 m up, widened to a paved street of 6.4 m, with a square on either side of the bridges' pier and a gallery round its outer end.
// A list, out of which ../quarter.ts makes everything; yard.ts is what only this street has.
import type { V3 } from '../../look/parts/shape';
import type { Trade } from '../../look/doors/fronts';
import type { Front, StreetPlan } from '../../look/street/plan';
import { at, type Piece, type Quarter } from '../quarter';
import { yard, posts } from './yard';
import { FACE, HALF, HEAD, MOUTHS, NORTH, OUT, PIER, RIM, SOUTH, Y, face, rim } from './where';

const door = (id: string, along: number) => ({ id: `cutters ${id}`, at: along, y: Y + .03, wide: 1.2, high: 2.5, open: false });
/** along the rock: from z to z, its roof (the next plank road hangs at 122.6), what is sold there, and a door (m from its south end). Between them the ways to the stairs */
const ROWS: readonly (readonly [south: number, north: number, top: number, sells: readonly Trade[] | null, door: number | null])[] = [
  [-77.4, -84, 119.8, null, 3.2], [-84.2, -91.4, 121.4, ['tea', 'cakes'], null], [-91.6, -99.4, 120.2, ['smith'], 7], [-99.6, -107.4, 121.6, ['hardware', 'smith'], null], [-107.6, -114.6, 119.9, ['herbs'], 6.2], [-114.8, -121.75, 121.5, ['electric', 'coats'], null],
  [-123.85, -129.2, 121.2, ['noodles'], null], [-132.05, -139.4, 121.5, ['hardware', 'fruit'], null], [-139.6, -148.8, 120.4, ['smith', 'tailor'], 8.4], [-150.95, -157.5, 121.6, ['tea', 'cakes'], null], [-159.6, -165.9, 120.3, null, 5.2],
];
export const FRONTS: readonly Front[] = ROWS.map(([a, b, top, sells, d], i) => ({ id: `rock ${i}`, left: [face(a), a], right: [face(b), b], foot: [Y, Y], top, deep: 2.4, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: d === null ? [] : [door(`rock ${i}`, d)] }));
const way = ([[-84.35, -79, 4], [-82.45, -94, 4], [-81.7, -106, 4], [-81.5, -120, 4], [-79, -126.9, 4], [-70.7, -128, 2.6], [-70.7, -134, 2.6], [-79, -134.4, 4], [-81.5, -138, 4], [-81.3, -149, 5], [-81.3, -164, 4]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'coffin-river', seed: 8114, bare: true, way, yard: 3, fronts: FRONTS };

const LAMPS: Quarter['lamps'] = [...[-82, -95.4, -110, -121.6, -141, -156, -163.4].map((z) => [rim(z) - .45, z, -90] as const), [-69.45, -125, 180], [-69.45, -136.2, 0], [-76.4, -146.65, 180]];
const LINES: Quarter['lines'] = [...[[-90.6, -89.4], [-104.2, -105.4], [-116.6, -115.2], [-144.6, -145.6], [-161, -162.2]].map(([a, b]) => [face(a!) + .1, a!, rim(b!) - .3, b!, 4.7] as const), [face(-127) + .1, -127, -78, -128.9, 5], [face(-134) + .1, -133.6, -78.4, -136.2, 4.8]];
const GOODS: Quarter['goods'] = [
  ['stall', rim(-86.4) - .45, -86.4, -90, 12], ['stall', rim(-114) - .45, -114, -90, 27], ['stall', -78.55, -160, -90, 33], ['cart', -79.7, -107.6, 4, 7], ['crates', -84.65, -99.9, 90, 3], ['carton', -84.35, -113.7, 20, 4], ['gas', -84.45, -124.3, 0, 3],
  ['pot', -86.25, -84.1, 0, 14], ['pot', -85.05, -91.5, 0, 18], ['pot', -84.35, -121.4, 0, 23], ['pot', -84.35, -139.5, 0, 31], ['pot', -84.35, -148.6, 0, 37], ['pot', -78.55, -145.7, 0, 41], ['basket', -84.25, -133, 0, 6], ['crates', -84.25, -128.3, 90, 9],
];
/** benches: he who sits looks along +z of it */
export const BENCHES: Quarter['benches'] = [[rim(-91.2) - .65, -91.2, 84], [-78.75, -118.2, 90], [-78.75, -143, 90], [-78.4, -152.65, 180], [-69.65, -130.6, 90]];
/** the noodle counter on the southern square and the cutters' own counter by the bridge's head: x, z, turned by */ export const NOODLES = [-81.9, -128.5, 0] as const, CHISELS = [-83.95, -146.4, 90] as const;
const THINGS: Quarter['things'] = [['tea-counter', ...NOODLES], ['tea-counter', ...CHISELS], ['rice-jar', -80.1, -128.85, 0], ['jute-sack', -79.4, -128.9, 30], ['rope-coils', -72.9, -135.6, 0], ['sling-stand', -77.4, -136, 180], ['platform-scale', -75, -136.1, 180], ['hanging-balance', -84.45, -108.2, 90], ['loading-basket', -79.1, -102.4, 30]];

const CUTS = [...new Set([...FACE, ...RIM].map(([, z]) => z).concat(HEAD.z0, HEAD.z1, NORTH.z0, SOUTH.z1))].sort((p, q) => p - q);
const edge = (z: number): number => (z > SOUTH.z1 || z < HEAD.z0 || (z > HEAD.z1 && z < NORTH.z0) ? rim(z) : z >= HEAD.z0 && z <= HEAD.z1 ? HEAD.x1 : OUT);
const GROUND: readonly Piece[] = [
  ...CUTS.slice(1).flatMap((z, i): Piece[] => { const a = CUTS[i]!, m = (a + z) / 2; return a < PIER.z1 && z > PIER.z0 ? [] : [[face, edge(m) === rim(m) ? rim : at(edge(m)), a, z]]; }),
  [face, at(OUT), NORTH.z0, NORTH.z1], [face, at(OUT), SOUTH.z0, SOUTH.z1], [at(PIER.x1 + .02), at(OUT), PIER.z0, PIER.z1], ...MOUTHS.map((z): Piece => [at(-86.6), face, z - HALF + .22, z + HALF - .22]),
];
export const QUARTER: Quarter = {
  plan: PLAN, y: Y, alone: true, ground: GROUND, ends: [], lamps: LAMPS, lines: LINES, goods: GOODS, benches: BENCHES, things: THINGS, more: yard, also: posts,
  // from the northern end round the bridge's head, both squares and the gallery to the southern end
  rails: [[face(-166), -166, -78.1, -166], [-78.1, -166, -78.1, HEAD.z0], [-78.1, HEAD.z0, HEAD.x1, HEAD.z0], [HEAD.x1, HEAD.z0, HEAD.x1, -152.2], [HEAD.x1, -147, HEAD.x1, HEAD.z1], [HEAD.x1, HEAD.z1, -78.1, HEAD.z1], [-78.1, HEAD.z1, -78.1, NORTH.z0], [-78.1, NORTH.z0, OUT, NORTH.z0], [OUT, NORTH.z0, OUT, SOUTH.z1], [OUT, SOUTH.z1, -78.1, SOUTH.z1],
    [-78.1, SOUTH.z1, -78.1, -121.4], ...[...RIM].reverse().slice(2).map(([x, z], i) => { const [ax, az] = RIM[RIM.length - 2 - i]!; return [ax, az, x, z] as const; }), [rim(-77.2), -77.2, face(-77.2), -77.2]],
};
