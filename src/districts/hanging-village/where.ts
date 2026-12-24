// Where everything on the Hanging Village's first street stands, in the city's metres: the plank path from the end of Gold Street to the first row of
// houses, and the two rows over it. Measured on the city's own pieces (its houses are pieces of the city and stay solid; here they get their look).
export type V2 = readonly [number, number];
/** the end of Gold Street, the first row's planks, and from one row to the next */
export const GOLD = 325.6, ROW = 333.45, RISE = 6.25;
/** A house: the middle of its floor, how wide along the cliff, which way it looks (degrees, 90 is east), which row, and `foot`: how far below its floor its legs stand on the rock.
 *  All are 5.5 m deep. The front wall stands 1.21 m before the middle, the floor goes on to 2.75 m: that strip is the way along the row */
export interface House { id: string; x: number; z: number; wide: number; turn: number; row: number; foot: number; /** two storeys */ tall?: true; /** the top of its floor, if it is in none of the three rows */ y?: number; /** how far its floor goes out before its middle, if not 2.75 m */ edge?: number }
export const HOUSES: readonly House[] = [
  { id: 'v63', x: -176.07, z: -115.13, wide: 4.6, turn: 89.55, row: 0, foot: 5.4 }, { id: 'v59', x: -176.39, z: -109.36, wide: 6.2, turn: 89.25, row: 0, foot: 5.4 },
  { id: 'v64', x: -176.86, z: -103.83, wide: 4.6, turn: 88.95, row: 0, foot: 5.4 }, { id: 'v32', x: -177.6, z: -97.52, wide: 6.2, turn: 88.54, row: 0, foot: 5.4 },
  { id: 'v61', x: -176.42, z: -115.95, wide: 7, turn: 89.59, row: 1, foot: 1.55 }, { id: 'v56', x: -176.97, z: -106.65, wide: 7, turn: 89.12, row: 1, foot: 1.55 },
  { id: 'v30', x: -177.6, z: -100.47, wide: 5.4, turn: 88.74, row: 1, foot: 1.55 }, { id: 'v17', x: -179.77, z: -91.67, wide: 6.2, turn: 87.69, row: 1, foot: 1.55 },
  { id: 'v51', x: -176.82, z: -115.14, wide: 7, turn: 89.55, row: 2, foot: 1.55 }, { id: 'v54', x: -177.15, z: -109.27, wide: 4.6, turn: 89.25, row: 2, foot: 1.55 },
  { id: 'v33', x: -177.61, z: -103.83, wide: 5.4, turn: 88.95, row: 2, foot: 1.55, tall: true }, { id: 'v15', x: -179.14, z: -93.75, wide: 5.4, turn: 88.24, row: 2, foot: 1.55 },
];
/** the floor of a row */ export const floorOf = (row: number): number => ROW + RISE * row;
/** the floor of a house */ export const topOf = (h: House): number => h.y ?? floorOf(h.row);
/** the plate of planks from house to house: from z, to z, the front edge, how deep, which row */
export const PLATES: readonly { from: number; to: number; front: number; deep: number; row: number }[] = [
  { from: -133.1, to: -124.5, front: -173.3, deep: 4.2, row: 0 }, { from: -124.5, to: -117.3, front: -173.35, deep: 4.25, row: 0 }, { from: -113.5, to: -111.7, front: -173.5, deep: 4.3, row: 0 }, { from: -107.1, to: -105.3, front: -174.05, deep: 4.2, row: 0 },
  { from: -101.9, to: -100.1, front: -174.55, deep: 4.3, row: 0 }, { from: -95, to: -92.6, front: -175.6, deep: 4.3, row: 0 }, { from: -92.6, to: -89.6, front: -176.2, deep: 4.4, row: 0 },
  { from: -123.4, to: -119, front: -173.65, deep: 4.3, row: 1 }, { from: -112.9, to: -109.7, front: -174.05, deep: 4.3, row: 1 }, { from: -104.1, to: -102.3, front: -174.7, deep: 4.2, row: 1 }, { from: -98.3, to: -93.6, front: -175.65, deep: 4.4, row: 1 },
  { from: -123.4, to: -118.2, front: -174.05, deep: 4.3, row: 2 }, { from: -112.6, to: -110.7, front: -174.4, deep: 4.3, row: 2 }, { from: -107.6, to: -105.8, front: -174.75, deep: 4.3, row: 2 }, { from: -101.6, to: -95.9, front: -175.6, deep: 4.4, row: 2 },
  // at the head of the stair, before the city's own last house up there
  { from: -123.4, to: -117.3, front: -174.8, deep: 4.3, row: 4 },
];
/** the path's steps: the first and the last one's middle, their number, wide across the way, and the rise of one */
export const PATH = { x: [-175.77, -175.98], z: [-148.69, -133.15], n: 44, wide: 2.8, rise: .1777, first: 325.78 } as const;
/** two of the four great ropes: where each passes at the height of the first row and at the cliff's lip, and its lower end */
export const ROPES: readonly { z: readonly [number, number]; x: readonly [number, number] }[] = [{ x: [-172.75, -176.45], z: [-110.6, -110.6] }, { x: [-174.25, -178], z: [-95.9, -96] }];
export const LIP = 398.6, LOW = 327.4;
/** a rope's middle at that height */
export const ropeAt = (i: number, y: number): readonly [number, number, number] => { const { x, z } = ROPES[i]!, t = (y - 338.6) / (LIP - 338.6), a = x[0] - .15; return [a + (x[1] - a) * Math.max(0, t), y, z[0] + (z[1] - z[0]) * Math.max(0, t)]; };
/** the village's stair, flight after flight: its middle line's x, and the floor it starts from. It goes up north and comes back south by turns, between these two z */
export const FLIGHTS: readonly { x: number; y: number }[] = [-174.04, -175.29, -174.04, -175.61, -174.36, -175.99, -174.74, -176.36, -175.11].map((x, i) => ({ x, y: ROW - .02 + 3.125 * i }));
export const TURNS = { south: -124.46, north: -129.29, wide: 1.15, rise: 3.11, steps: 17 } as const;
/** its landings: the middle, 1.5 m along the cliff, and how deep */
export const LANDINGS: readonly { x: number; z: number; y: number; deep: number }[] = [-175.56, -175.66, -175.76, -175.99, -176.09, -176.36, -176.46, -176.74, -176.84].map((x, i) => ({ x, z: i % 2 ? -123.83 : -129.92, y: 336.52 + 3.125 * i, deep: i === 0 ? 4.3 : i === 1 ? 4.5 : 4.7 }));
/** its floor: the middle, half of it, and its height (the terrace's own) */
export const DECK = { x: -169.86, z: -137.4, half: 4.2, y: 362.5 } as const;
