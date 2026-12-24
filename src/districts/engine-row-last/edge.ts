// Nobody falls off the last street by a jump: over its rails and over the narrow fronts stands an unseen edge that holds him on foot, and him alone, as on the row.
import type { Solid } from '../../core/place';
import { over } from '../engine-row/edge';
import { RAILS, WEST } from './plan';
import { BEHIND, FRONTS, NORTH, ROAD, SOUTH, edgeAt } from './where';

const TOP = ROAD + 12;
export const guards = (): Solid[] => [
  ...RAILS.map(([a, b]) => over(a, b, ROAD + 1.1, -1, TOP)), ...WEST.map(([a, b]) => over(a, b, ROAD + 1.1, 1, TOP)), over(SOUTH[0], SOUTH[1], ROAD + 1.1, 1, TOP), over(NORTH[0], NORTH[1], ROAD + 1.1, -1, TOP), over(BEHIND[0], BEHIND[1], ROAD + 1.1, -1, TOP),
  ...FRONTS.map((h) => over([edgeAt(h.north), h.north], [edgeAt(h.south), h.south], h.top, -1, TOP)),
];
