// What stands in the yard where the cut kites come down. The rock, the houses, huts, garden beds and shrines are the city's own; ours is made out of this list (../quarter.ts), with what is strung (strung.ts).
import { lineOf, type Quarter } from '../quarter';
import { also, more } from './strung';
import { RIM, WALLS, WAY, Y } from './where';

const west = lineOf(RIM), east = lineOf(WALLS);
export const BENCHES: Quarter['benches'] = [[197.6, -44.8, 120], [204.2, -8.4, -80], [212.6, 12.4, -70]];
export const QUARTER: Quarter = {
  plan: { id: 'kite-fall', seed: 1809, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 1.3 })), yard: 5, fronts: [] }, y: Y,
  ground: [[west, east, -70, -60], [west, east, -60, -50], [west, east, -50, -41], [west, east, -41, -30], [west, east, -30, -20], [west, east, -20, -12], [west, east, -12, -4], [west, east, -4, 6], [west, east, 6, 15], [west, east, 15, 26], [west, east, 26, 31], [west, east, 31, 36], [west, east, 36, 40]],
  rails: [], ends: [], lamps: [[186.8, -56, 60], [199.9, -47.6, 0], [196.2, -32.4, 90], [208.8, -29.6, 0], [204.6, -10.6, 90], [211.2, 6.8, 90], [216.6, 25.2, 90], [229.8, 30.8, -90]],
  lines: [[186, -61.4, 191, -53, 3.6], [201, -51.4, 209.4, -47.4, 4], [217, 16.4, 223, 15, 4.2]],
  goods: [['basket', 199.9, -41.3, 0, 12], ['basket', 199.8, -32.6, 40, 17], ['carton', 217.6, -32.4, 15, 21], ['crates', 217.4, -23.2, 0, 33], ['pot', 186.2, -62.4, 0, 41], ['pot', 215.2, -4.4, 0, 44], ['pot', 222.4, 5, 0, 52], ['basket', 205.8, -5.8, 0, 58], ['cart', 229.4, 35.4, 100, 63]],
  benches: BENCHES, things: [['rope-coils', 194.6, -46.4, 20], ['rope-coils', 221.6, 38.4, 70], ['hamper', 220.2, -23.4, -90], ['tea-counter', 212.4, -2.2, -60]],
  more, also,
};
