// Where everything stands on the east of Goodnight Bridge: the same steel deck, from the hall's last frame at x 34 to the road down at x 176. Measured on
// the city's own pieces (878defec, 19472 to 19503 and 19513 to 19521). x and `q` as in ../goodnight-bridge/where.ts. This is its first half, up to `TO`.
import type { Home, Rail } from '../goodnight-bridge/where';

export const FROM = 34.4, TO = 104;
/** the plain house over the street */
export const OVER = { x: 66, half: 4.8, from: 3.35, to: 9.45, ceiling: 344.25, over: 345.05, roof: 354.05 } as const;
const home = (id: string, x0: number, x1: number, side: 1 | -1, top: number): Home => ({ id, x0, x1, side, from: 3.25, to: 9.55, top });
export const EASTERN: readonly Home[] = [
  home('east s1', 34.68, 43.02, 1, 347.25), home('east s2', 44.55, 51.69, 1, 347.25), home('east s3', 51.94, 57.3, 1, 344.25),
  home('east s4', 71.55, 81.3, 1, 350.25), home('east s5', 83.24, 91.59, 1, 347.25), home('east s6', 92.83, 101.18, 1, 344.25),
  home('east n1', 34.12, 39.47, -1, 344.25), home('east n2', 41.26, 47.4, -1, 344.25), home('east n3', 47.66, 53, -1, 347.25), home('east n4', 55.03, 61.15, -1, 350.25),
  home('east n5', 70.85, 78.12, -1, 347.25), home('east n6', 78.38, 88.12, -1, 347.25), home('east n7', 94.06, 103.8, -1, 347.25),
];
/** between the third home in the south and the house over the street nothing stands: one looks along the edge, back at the giant screen, which ends at x 55 */
export const SLOT = { x0: 57.3, x1: 61.2 } as const;
/** and on the side of the White Wards between the sixth and the seventh */
export const NOOK = { x0: 88.12, x1: 94.06 } as const;
/** a railing wherever no house reaches the edge */
export const RAILS: readonly Rail[] = [
  { side: 1, x0: 33.9, x1: 34.68 }, { side: 1, x0: 43.02, x1: 44.55 }, { side: 1, x0: 51.69, x1: 51.94 }, { side: 1, x0: SLOT.x0, x1: SLOT.x1 }, { side: 1, x0: 70.8, x1: 71.55 }, { side: 1, x0: 81.3, x1: 83.24 }, { side: 1, x0: 91.59, x1: 92.83 }, { side: 1, x0: 101.18, x1: TO },
  { side: -1, x0: 39.47, x1: 41.26 }, { side: -1, x0: 47.4, x1: 47.66 }, { side: -1, x0: 53, x1: 55.03 }, { side: -1, x0: 78.12, x1: 78.38 }, { side: -1, x0: NOOK.x0, x1: NOOK.x1 }, { side: -1, x0: 103.8, x1: TO },
];
