// The dyers' quay at the foot of their lift: 36 m of paving between the river bank's last fence and the columns under the city, where the cloth of the hall goes on to the boats. Made out of this list
// (../quarter.ts).
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front } from '../../look/street/plan';
import { at, beside, type Quarter } from '../quarter';
import { NICHE, also, more } from './made';
import { QUAY, Y } from './where';

const { z0, z1, east, west, top } = QUAY;
/** the western side, from the south to the north: houses, then the river bank's fence */ const RIM = [[west, z1], [west, 111.6], [-41, 100], [-42.4, z0]] as const;
const door = (id: string, x: number) => ({ id: `door ${id}`, at: x, y: Y, wide: 1.2, high: 2.5, open: false });
/** a house in the east, from the north to the south, or in the west: there its left end lies in the south */
const front = (id: string, x: number, from: number, to: number, sells: readonly Trade[] | null, doorAt: number): Front => ({ id, left: [x, from], right: [x, to], foot: [Y, Y], top, deep: 2, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [door(id, doorAt)] });
const FRONTS: readonly Front[] = [front('east 0', east, z0, 99.2, ['hardware'], 1.2), front('east 1', east, 99.2, NICHE[0], ['noodles'], 1.1), front('east 2', east, NICHE[1], 118.6, ['tailor'], 6.2), front('east 3', east, 118.6, z1, null, 4.6), front('west 0', west, 120.2, 112.4, ['tea'], 6.6), front('west 1', west, z1, 120.2, null, 4)];
/** the noodle counter before its shop: x, z, turned by */ export const COUNTER = [-33.7, 102.2, -90] as const;
export const BENCHES: Quarter['benches'] = [[-40.45, 100.6, 90], [-35.6, 105, 180]];
const way = ([[-37.4, 93.4, 3], [-37.6, 98.6, 3], [-37.9, 104.6, 2.4], [-37.6, 110, 2.2], [-36.2, 116, 3], [-36.2, 122, 3.4], [-36.2, 126, 2]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
export const QUARTER: Quarter = {
  plan: { id: 'gorge-lift', seed: 6421, bare: true, way, yard: 3, fronts: FRONTS }, y: Y, ground: beside(RIM, at(east), z0, z1), rails: [], benches: BENCHES,
  ends: [{ left: [east, z1], right: [west, z1], top, sign: 'dyers' }],
  lamps: [[-41.4, 93.2, 90], [-40.5, 103, 90], [-32.4, 111.9, -90], [-40, 118.2, 90], [-32.3, 125.6, -90]],
  lines: [[-41, 97.4, -31.7, 98, 4.7], [-40.7, 114.4, -31.7, 115.2, 4.8], [-40.7, 121.8, -31.7, 121.2, 4.9]],
  goods: [
    ['stall', -41.75, 95.8, 90, 12], ['stall', -40.7, 109.2, 90, 27], ['stall', -31.75, 95.4, -90, 33], ['crates', -39.9, 116.4, 90, 15], ['cart', -39.2, 125.4, 90, 9], ['carton', -39.8, 113.4, 20, 7], ['crates', -32.4, 117.4, -90, 20], ['carton', -32.5, 123.8, 50, 8], ['gas', -32.1, 105.4, -90, 6],
    ['pot', -32.1, 93, 0, 61], ['pot', -40.3, 111.4, 0, 66], ['basket', -32.6, 99.8, 0, 16],
  ],
  things: [['tea-counter', ...COUNTER], ['platform-scale', -36.4, 112.6, 0], ['jute-sack', -35.2, 112.3, 30], ['jute-sack', -34.5, 112.7, 80], ['loading-basket', -33.4, 112.4, 10], ['rope-coils', -40.2, 122.6, 80], ['sling-stand', -33.2, 127.1, 180]],
  more, also,
};
