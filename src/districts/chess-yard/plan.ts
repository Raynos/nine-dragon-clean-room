// What stands in the chess yard. The ground, the houses and the viaduct over them are the city's own; ours is made out of this list (../quarter.ts), and beside it the board and what belongs to it (make.ts).
import { at, type Quarter } from '../quarter';
import { also, made } from './make';
import { Y } from './where';

export const QUARTER: Quarter = {
  plan: { id: 'chess-yard', seed: 907, bare: true, way: ([[86.6, -.8, 1.4], [86.2, -5, 2], [86, -11, 2], [84.6, -15.4, 2], [78, -14.6, 2], [71.5, -15.4, 2], [62.6, -17, 2], [62.6, -24.6, 2], [62.8, -30, 2], [64.2, -36.4, 2], [64.4, -44, 2], [58.4, -46.6, 1.6], [54.8, -46.3, 1.4]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as [number, number, number], free })), yard: 4, fronts: [] }, y: Y + .02,
  // the lane from the carousel's fence, with the piece where the wire men sit, the square with the tables, and round the board
  ground: [[at(55), at(67), -50, -44.2], [at(67), at(74), -47, -35.4], [at(61.6), at(67), -44.4, -36.4], [at(59.6), at(67), -36.4, -35.4], [at(59.6), at(75.4), -35.4, -28.2], [at(59.6), at(74), -28.2, -27], [at(59.6), at(67.4), -27, -25.2], [at(51.4), at(58.8), -25.2, -24.4], [at(58.8), at(67.4), -25.2, -24.4], [at(51.4), at(67.4), -24.4, -19.4], [at(53.4), at(80.8), -19.4, -18.6], [at(53.4), at(95.4), -18.6, -13.6], [at(53.4), at(89.9), -13.6, -11.2], [at(62.8), at(67), -11.2, -10.6], [at(73.1), at(89.9), -11.2, -3], [at(73.1), at(95.4), -3, -.6]],
  rails: [], ends: [], lamps: [[60.2, -49.4, 30], [67.6, -37.4, -60], [71.6, -46.4, 150], [66.8, -28.8, 60], [74.8, -33.8, -120], [60, -29.4, 90], [66, -20.4, -110], [52.6, -12, 40], [94.4, -2, -110]],
  lines: [[53, -24.8, 66.2, -20.8, 5.2], [53, -14, 62.6, -11.2, 5], [59, -32.4, 66.6, -27.4, 4.8], [70.8, -27.6, 75.8, -36.6, 4.4]],
  goods: [['stall', 53.4, -24.7, 0, 71], ['stall', 56.8, -24.7, 0, 77], ['stall', 64.6, -11.6, 180, 83], ['stall', 73.6, -29.4, 180, 91], ['gas', 55.1, -24.8, 0, 5], ['crates', 72.6, -13.6, 90, 41], ['basket', 66.6, -11.8, 0, 9], ['carton', 93.8, -12.9, 20, 12], ['cart', 72.4, -39.2, 80, 42], ['crates', 72.8, -44.6, 90, 36], ['pot', 60.3, -25.9, 0, 47], ['pot', 80.4, -18.9, 0, 51], ['basket', 57, -45.2, 0, 15]],
  benches: [[74, -5.6, 90], [74, -13.4, 90], [92.8, -1.6, -90], [60.3, -33, 90]], things: [['tea-counter', 62, -11.8, 180], ['hamper', 70.9, -12, 15], ['rope-coils', 91.2, -13, 20], ['jute-sack', 58.4, -25.1, 30], ['rice-jar', 52.4, -22.6, 0], ['loading-basket', 71.4, -46.2, 0]],
  more: made, also,
};
