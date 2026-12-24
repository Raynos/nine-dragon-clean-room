// What stands about in the ropemakers' street, out of the art sets. `UNDER` for what stands on the ledge at the stair's foot.
import type { Hand } from '../goodnight-bridge/hands';
import { DECK } from '../goodnight-bridge/where';
import { BENCH, LEDGE, STAIR } from './where';

const E = 90, W = -90; export const UNDER = LEDGE - DECK + .02, HALF = STAIR.half - DECK + .01;
export const PUT: readonly Hand[] = [
  // the yard: bench, wheel, bales, and two chairs that look down
  ['joiner-trestles', BENCH.x, BENCH.q, 0], ['pulley-block', BENCH.x + .35, BENCH.q + .02, 70, .82], ['rope-bench', -143.6, 7.2, 90], ['hemp-bale', -147.9, 6.9, 20], ['hemp-bale', -147.9, 6.2, 74], ['hemp-bale', -147.85, 6.6, 40, .51], ['cane-chair', -144.6, 8.9, 8], ['cane-chair', -143.7, 8.95, -12], ['rope-coil', -139.6, 6.4, 0], ['rope-coil', -139.6, 5.5, 30], ['rope-pegs', -138.95, 7.2, W, 1.1], ['rope-hank-tall', -148.58, 5.6, E, 1.2],
  // along the houses
  ['rope-coils', -114.2, 2.9, 0], ['bamboo-bundle', -126, 2.92, 0], ['hemp-bale', -130.1, 2.86, 0], ['rope-coil', -133.4, -2.75, 0], ['rope-coil', -134.5, -2.78, 40], ['bicycle', -118.9, -2.95, 0], ['camellia-pot', -122.9, -2.9, 0], ['kumquat-pot', -136.6, 2.9, 0], ['buckets', -151.2, -2.8, 0], ['buckets', -152, -2.78, 20], ['buckets', -160.4, 2.8, 50], ['cane-chair', -157.3, -2.8, 0], ['carry-basket', -164.4, -2.8, 0], ['camellia-pot', -166.6, 2.88, 0], ['wheelbarrow', -167.2, -2.6, 8],
  // the open end
  ['rope-coils', -169.8, 6.8, 40], ['weighed-tarp', -172.6, 8.7, 6], ['hemp-bale', -171.5, -7.1, 60], ['market-bench', -174.2, 9.1, 0],
  // the middle landing, and what has come down
  ['rope-coil', -190.4, -8.2, 0, HALF], ['carry-basket', -190.6, -1.1, 30, HALF], ['hemp-bale', -179.7, 3.9, 30, UNDER], ['rope-coil', -181.1, 3.4, 0, UNDER],
];
