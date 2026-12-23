// What stands about in the east. The nook on the side of the White Wards belongs to the show: a flat is being mended there, the lion airs, and somebody goes
// through his part on a step, under a pine of wood and cloth.
import type { Hand } from '../goodnight-bridge/hands';
import { NOOK, OVER } from './where';

const N = 180, E = 90, W = -90;
/** the step in the nook: its middle, and how high one stands on it */
export const STEP = { x: NOOK.x0 + 2.55, q: -8.15, up: .4 } as const;
export const PUT: readonly Hand[] = [
  ['stage-floor', STEP.x, STEP.q, 0], ['stage-pine', STEP.x - .8, STEP.q - .25, 0, STEP.up - .01], ['spotlight', NOOK.x1 - .62, -8.85, -70],
  ['hill-flat', NOOK.x0 + .16, -5, E], ['joiner-trestles', NOOK.x0 + 1.35, -4.9, 82], ['paint-pots', NOOK.x0 + 2.35, -4.2, 20],
  ['lion-costume', NOOK.x1 - .72, -6.35, W], ['weapon-rack', NOOK.x1 - .36, -4.15, W],
  // bills on the foot of the house over the street, clothes on the way back from the show
  ['masks-wall', OVER.x - OVER.half - .06, 6.3, W, 1.1], ['costume-chest', 64.2, 2.96, N], ['red-stool', 65.1, 3, 20], ['costume-chest', 40.3, 2.94, N],
  // at people's doors
  ['kumquat-pot', 52.6, 2.92, 0], ['camellia-pot', 48.2, -2.92, 0], ['cane-chair', 72.6, -2.86, 8], ['bicycle', 78.6, 2.95, 0], ['carry-basket', 86.6, -2.9, 0], ['camellia-pot', 99.8, 2.92, 0],
];
