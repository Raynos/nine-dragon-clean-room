// The meadow behind the western end of the dam (D3, Kitchen Line), as a list out of which ../quarter.ts makes its rail, its three lamps and its bench. The grass, the stones in it, the boat's
// beams, the pine and the bamboo are grown.ts's.
import type { Solid } from '../../core/place';
import { KINDS, thing, type RoofRow } from '../../zone/city/roofs';
import { planOf } from '../north-road/road';
import { beside, lineOf, type Piece, type Quarter } from '../quarter';
import { BENCH, BOAT, DROP, EAST, NORTH, SOUTH, STEPS, WEST, Y } from './where';

const RAD = Math.PI / 180, west = lineOf(WEST), east = lineOf(EAST);
export const GRASS: readonly Piece[] = [...beside(EAST, west, -237.2, SOUTH, 'east'), ...beside(EAST, west, NORTH, -237.2, 'east')];
export const inside = (x: number, z: number, more = 0): boolean => z > NORTH + more && z < SOUTH - more && x > west(z) + more && x < east(z) - more;
/** the pine beside the bench, the bamboo in the corner over the water, and that which shuts the two gaps beside the block in the south */
export const PINE = [-106.2, -236.4] as const, GROVE = { x0: -138.2, x1: -130.2, z0: -247.4, z1: -241.6 } as const, HEDGES = [{ x0: -121.3, x1: -115.9, z0: -204.3, z1: -203.7 }, { x0: -106.2, x1: -104.5, z0: -204.2, z1: -203.7 }] as const;
/** two washing lines before the houses, out of the plain roofs' own kinds: kind, x, z, turn, number */
export const ROWS: readonly RoofRow[] = ([['washing', -118.6, -231.8, 8, 4], ['washing', -119.2, -216.6, -4, 9]] as const).map(([kind, x, z, turn, no]) => [KINDS.findIndex((k) => k.name === kind), x, Y, z, turn, no] as unknown as RoofRow);
/** a place beside the boat: along it towards its bow, and to its left (m) */
export const byBoat = (along: number, side: number): readonly [x: number, z: number] => { const a = BOAT[2] * RAD; return [BOAT[0] + Math.sin(a) * along + Math.cos(a) * side, BOAT[1] + Math.cos(a) * along - Math.sin(a) * side]; };
/** the net on its poles, turned */ export const NET = [-113.4, -244.2, 30] as const;

const box = (x: number, z: number, hx: number, hz: number, high: number, turn = 0): Solid => ({ tone: 'wall', x, y: Y + high / 2, z, hx, hy: high / 2, hz, ...(turn && { rot: { x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) } }) });
const solids = (): Solid[] => [box(BOAT[0], BOAT[1], .58, 2.4, .85, BOAT[2]), box(NET[0], NET[1], 1, .1, 1.4, NET[2]), box(PINE[0], PINE[1], .28, .28, 4), ...HEDGES.map((h) => box((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2, (h.x1 - h.x0) / 2, .3, 3)), ...ROWS.flatMap((r) => thing(r, () => 0)).map(({ paint: _, of: __, ...q }) => q as Solid)];
export const QUARTER: Quarter = {
  plan: planOf('dam-meadow', 3320, STEPS[0]!, 1.2), y: Y, ground: [], bare: GRASS, ends: [], rails: DROP.slice(1).map((b, i) => [...DROP[i]!, ...b] as const),
  lamps: [[-111.4, -210.6, 0], [-119.8, -224.6, 90], [-111.6, -238.2, 180]], lines: [], goods: [['pot', -120.6, -221.2, 0, 14], ['pot', -120.8, -226.4, 0, 23], ['basket', -117.2, -230.2, 20, 6]], benches: [BENCH], things: [['back-basket', -120.2, -219.4, 80]], also: solids,
};
