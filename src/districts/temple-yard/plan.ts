// What stands in the brass yard. The ground, the houses, the sheds and their plain stalls are the city's own; what is ours is made out of this list (../quarter.ts): lamps, a rail at every rim, boards over
// the crack, four stalls that sell bells, handles, soup and lamp oil. The lift and its gallows are in made.ts.
import type { V3 } from '../../look/parts/shape';
import type { Quarter } from '../quarter';
import { also, more } from './made';
import { RIMS, WAY, Y } from './where';

export const STALLS = { bells: [-145.3, 52.6, -36], handles: [-141.4, 55.5, -36], soup: [-157.7, 84.1, -127], oil: [-160.6, 88.3, -127] } as const;
export const BENCHES: Quarter['benches'] = [[-162.6, 91, -127], [-170.6, 68.4, 147]];
export const QUARTER: Quarter = {
  plan: { id: 'temple-yard', seed: 611, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z] as V3, free: 1.4 })), yard: 5, fronts: [] }, y: Y, ground: [], rails: RIMS, ends: [], benches: BENCHES,
  lamps: [[-154.4, 49.2, 54], [-158.9, 56.4, 54], [-162.8, 62.6, 54], [-173, 68.9, 54], [-176.6, 75.6, 54], [-180, 82.6, 54], [-183.2, 89.8, 54], [-140.4, 62.2, -127], [-147.6, 71.2, -127], [-153.8, 79.4, -127], [-159, 86.6, -127], [-165.2, 95.6, -150], [-172.8, 91.6, 180]],
  lines: [[-154.4, 49.2, -148.4, 50.6, 4.6], [-158.9, 56.4, -153.2, 58, 5], [-176.6, 75.6, -167.4, 74.4, 4.6], [-180, 82.6, -173.4, 84.4, 4.6], [-159, 86.6, -165.2, 95.6, 3.6]],
  goods: [
    ...Object.values(STALLS).map(([x, z, turn], i) => ['stall', x, z, turn, 211 + i * 13] as const), ['crates', -143.2, 54.4, -30, 61], ['carton', -147.4, 51.4, 20, 5], ['basket', -139.4, 57.4, 0, 8], ['gas', -156.4, 82.6, 0, 3], ['crates', -159.4, 86.2, 50, 67], ['pot', -163.4, 93.4, 0, 47], ['pot', -164.2, 94.4, 0, 51],
    ['crates', -152.6, 74.4, 40, 71], ['crates', -153.4, 73.4, 70, 73], ['cart', -157.8, 80.4, -30, 45], ['basket', -172.7, 90.4, 0, 12], ['basket', -176.7, 88.4, 0, 14], ['pot', -183.9, 92.2, 0, 55],
  ],
  things: [['jute-sack', -152.2, 76, 20], ['loading-basket', -171.8, 90.6, 0], ['hamper', -158.8, 79.2, 15], ['rice-tub', -157, 85.6, 0]], also, more,
};
