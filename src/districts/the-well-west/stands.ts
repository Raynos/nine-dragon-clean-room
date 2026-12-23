// What waits along the Long Line for its turn on the wire: always at a railing, never in the lane. Out of West Market's catalogue.
import type { WestMarketName } from '../../look/catalogue/west-market';
import type { V3 } from '../../look/parts/shape';
import { BEND } from './where';

/** metres along the deck, metres to the right of whoever walks west, turned by (degrees), height */
export type Stood = readonly [name: WestMarketName, m: number, by: number, turn: number, y?: number];
/** half its width, its height, half its depth: the big ones only */
export const HARD: Partial<Record<string, V3>> = { 'crate-sling': [0.5, 1, 0.45], hoist: [0.62, 1.3, 0.24], 'loading-basket': [0.5, 0.75, 0.38], 'platform-scale': [0.3, 0.95, 0.22], 'sling-stand': [0.72, 1.2, 0.28], 'tea-counter': [1.03, 1.05, 0.37], 'rice-tub': [0.35, 0.5, 0.35] };
export const STOOD: readonly Stood[] = [
  // at the yard's end the baskets are taken off: a scale, what has come, what goes back
  ['platform-scale', 5.4, 3, 90], ['loading-basket', 3.2, -3, 95], ['loading-basket', 4.8, -3.05, 80], ['hamper', 6.3, -3.1, 90], ['hamper', 6.3, -3.1, 100, 0.42], ['porters-board', 11, 3.2, 90], ['greens-basket', 12.8, -3.1, 20], ['greens-basket', 13.5, -3.2, 70],
  ['crate-sling', 19.6, 3, 84], ['jute-sack', 21, 3.1, 20], ['jute-sack', 21.6, 3.2, 80], ['jute-sack', 21.3, 3.1, 50, 0.4], ['market-bench', 27.4, -3.2, 90], ['back-basket', 29, -3.2, 100], ['rope-coils', 33.5, 3.3, 70], ['rope-coils', 33.6, 3.3, 20, 0.2],
  // the bend: who tends the wheels has his tea here
  ['tea-counter', BEND - 4.4, -2.9, 90], ['citrus-crate', BEND - 6.4, -3.1, 90], ['rice-jar', BEND - 7.2, -3.2, 0], ['hoist', BEND + 5, 3, 90],
  ['crate-sling', BEND + 11.6, -3, 96], ['citrus-crate', BEND + 13.2, -3.1, 90], ['citrus-crate', BEND + 13.2, -3.1, 84, 0.17], ['sling-stand', BEND + 19.4, 3, 90], ['loading-basket', BEND + 26.6, 3, 80], ['hamper', BEND + 28, 3.1, 90], ['market-bench', BEND + 34, -3.2, 90],
  // the far end: what the thieves have taken off the wire
  ['crate-sling', BEND + 44.8, -3, 70], ['hamper', BEND + 46.3, -3.1, 60], ['greens-basket', BEND + 46.9, -2.9, 10], ['loading-basket', BEND + 56.4, 3, 95], ['rice-tub', BEND + 58.2, 3.1, 0], ['hamper', BEND + 59.3, 3, 80], ['hamper', BEND + 59.3, 3, 95, 0.42], ['jute-sack', BEND + 59, -1.4, 30], ['jute-sack', BEND + 59.1, -0.7, 80],
];
