// What stands in the sign menders' yard. The ground, the towers and Lampless Lane's tin wall are the city's own; ours is made out of this list (../quarter.ts), and beside it all that burns (neon.ts).
// The slabs lie 2 cm over the city's ground: a district's lamps light only what the district itself has laid.
import type { Solid } from '../../core/place';
import { at, type Quarter } from '../quarter';
import { neon } from './neon';
import { BENCH, BENCHES, PHOENIX, POSTS, SIGNS, WAY, Y } from './where';

const solid = (x: number, z: number, low: number, high: number, hx: number, hz: number, turn = 0): Solid => { const t = turn * Math.PI / 360; return { tone: 'wall', x, y: Y + (low + high) / 2, z, hx, hy: (high - low) / 2, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
const solids = (): Solid[] => {
  const t = BENCH.turn * Math.PI / 180, rack = [BENCH.x - 1.2 * Math.sin(t), BENCH.z - 1.2 * Math.cos(t)] as const;
  return [solid(PHOENIX.x, PHOENIX.z, 0, 5.4, 4.5, .3, PHOENIX.turn), ...SIGNS.flatMap(([word, x, z, turn, up, size, , upright]) => { const wide = (upright ? 1 : [...word].length) * size + size * .4; return up > 2 ? [-1, 1].map((e) => solid(x + e * (wide / 2 + .1), z, 0, 5, .08, .08)) : [solid(x, z, 0, up + (upright ? [...word].length : 1) * size + size * .4, wide / 2, .2, turn)]; }),
    ...POSTS.map(([x, z]) => solid(x, z, 0, 3.5, .2, .2)), solid(BENCH.x, BENCH.z, 0, .87, 1.5, .42, BENCH.turn), solid(rack[0], rack[1], 0, 2.2, 1.65, .16, BENCH.turn), solid(185.3, 196.6, 0, 1.8, .6, 1.1), solid(168.8, 215.4, 0, 1.8, 1.1, .4), solid(178.6, 239.2, 0, 1.8, .6, 1.1)];
};
export const QUARTER: Quarter = {
  plan: { id: 'sign-yard', seed: 866, bare: true, way: [...WAY].map(([x, z]) => ({ at: [x, Y, z], free: 2 })), yard: 4, fronts: [] }, y: Y + .02,
  ground: [[at(165.7), at(186), 190, 214.6], [at(177.6), at(186), 214.6, 250], [at(164.9), at(167.4), 214.6, 227.2], [at(164.9), at(177.6), 227.2, 235.2]],
  rails: [], ends: [], lamps: [[171.4, 190.8, 0], [178.4, 214.8, 45], [178.3, 232.6, 90]],
  lines: [[165.6, 201.6, 185, 198.4, 5.6], [164.8, 218.4, 167.4, 221.6, 4.6], [177.6, 217, 186, 220.6, 5.4], [166, 232.6, 177.4, 229, 4.8]],
  goods: [['stall', 166.7, 193.4, 90, 23], ['stall', 166.7, 197, 90, 29], ['gas', 166.4, 199.4, 90, 5], ['cart', 173.4, 233.6, 85, 45], ['crates', 182.9, 191.6, 20, 37], ['carton', 184, 199.2, 10, 12], ['carton', 172.2, 195.4, 40, 14], ['basket', 183.6, 211, 0, 9], ['crates', 178.6, 230.6, 90, 41], ['pot', 178.3, 247.6, 0, 47]],
  benches: BENCHES, things: [['tea-counter', 184.9, 193.8, -90], ['rope-coils', 182.4, 209.6, 20], ['hamper', 168.6, 211.4, 15], ['rope-coils', 176.6, 228.4, 70]],
  more: neon, also: solids,
};
