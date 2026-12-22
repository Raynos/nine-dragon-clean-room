// The first street of Station Road, under the railway: 119 m from the station's south side to the great arch (z 60 to -48). Way, rails and house fronts are
// the city's own, from the join's list of its streets (docs/research/v2-for-real/big/tools/join/plans.py, 03.s188); what stands there is chosen here.
import type { Front, StreetPlan } from '../../look/street/plan';

/** has the city the hole for the boxing hall and its stair (54a98849)? Since 54ab8281 its file has it; for an older one this must be false */
export const CUT = true;
/** the paving, in the city's metres */
export const Y = 250.12;
/** a shop floor and two of homes: above that the towers' kit goes on */
export const EAVES = Y + 9.4;
/** where the paving ends over the drop: from its left to its right end, as seen from the road */
export const RAILS = [[191.44, 58.98, 188.88, 50.32], [188.81, 50.09, 185.92, 41.55], [185.83, 41.31, 182.43, 33.04], [182.33, 32.79, 179.18, 24.53], [178.84, 24.38, 175.46, 16.26], [175.35, 16.02, 171.42, 8.09], [171.43, 7.53, 167.89, 1.04], [167.91, 0.46, 165.4, -5.46], [165.48, -5.89, 162.81, -11.38], [162.41, -11.67, 159.88, -16.32], [159.8, -16.49, 157.8, -21.23], [157.92, -21.55, 155.85, -25.48], [155.82, -25.53, 152.95, -30.03], [152.93, -30.06, 149.54, -34.49], [149.56, -34.47, 145.89, -38.75], [145.95, -38.69, 141.47, -42.11], [141.4, -42.2, 138.5, -45.12]] as const;
export const HOUSES: readonly { id: string; left: readonly [number, number]; right: readonly [number, number]; deep: number; ground: 'shops' | 'homes'; door?: number }[] = [
  { id: 'h84', left: [182.88, -22.51], right: [183.66, -19.48], deep: 7.8, ground: 'homes' },
  { id: 'h2348', left: [202.53, 21.28], right: [200.24, 23.31], deep: 12.8, ground: 'shops' },
  { id: 'h1692', left: [193.94, 28.92], right: [200.75, 36.59], deep: 11.5, ground: 'shops', door: 6.4 },
  { id: 'h2358', left: [200.24, 23.31], right: [193.94, 28.92], deep: 12.8, ground: 'shops' },
  { id: 'h1699', left: [174.26, -36.31], right: [179.72, -28.78], deep: 11.5, ground: 'shops' },
  { id: 'h1979', left: [199.8, 47.01], right: [204.91, 53.06], deep: 12.5, ground: 'shops' },
  { id: 'h1982', left: [202.86, 44.43], right: [199.8, 47.01], deep: 7.9, ground: 'shops' },
  { id: 'h2052', left: [197.94, 39.03], right: [202.83, 44.68], deep: 12.5, ground: 'shops', door: 3.74 },
];
/** the bare side of h2052 beside the shops of h1692: its middle and which way it looks (degrees) */
export const BARE = { x: 199.35, z: 37.81, turn: -139.1 } as const;
export const PLAN: StreetPlan = {
  id: 'station-road-1', seed: 88899, /* (the paving is things.ts's: the kit's would go on past the railing, over the drop) */ bare: true, way: [
  { at: [195.33, Y, 58.04], free: 7.4 },
  { at: [192.66, Y, 49], free: 7.4 },
  { at: [189.64, Y, 40.08], free: 7.4 },
  { at: [186.33, Y, 31.35], free: 7.4 },
  { at: [182.8, Y, 22.82], free: 7.4 },
  { at: [179.02, Y, 14.43], free: 7.4 },
  { at: [174.92, Y, 6.14], free: 7.4 },
  { at: [171.67, Y, -0.92], free: 7.4, over: 21.9 },
  { at: [169, Y, -7.21], free: 7.4 },
  { at: [166.4, Y, -13.16], free: 7.4 },
  { at: [164.17, Y, -18.37], free: 7.4 },
  { at: [161.77, Y, -23.36], free: 7.4 },
  { at: [159.51, Y, -27.64], free: 7.4 },
  { at: [156.43, Y, -32.48], free: 7.4 },
  { at: [152.8, Y, -37.23], free: 7.4 },
  { at: [148.67, Y, -41.63], free: 7.4 },
  { at: [144.04, Y, -45.5], free: 7.4 },
  { at: [141.33, Y, -48.17], free: 7.4 },
  ],
  fronts: [
    ...HOUSES.map(({ door, ...f }): Front => ({ ...f, foot: [Y, Y], top: EAVES, doors: door === undefined ? [] : [{ id: `${f.id} door`, at: door, y: Y, wide: 1.2, high: 2.5, open: false }] })),
  ],
};
/** a turn about y in degrees, as solid boxes want it */
export const turned = (deg: number): { x: number; y: number; z: number; w: number } => ({ x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) });
