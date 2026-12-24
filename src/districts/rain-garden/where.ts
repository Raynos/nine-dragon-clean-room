// The rain garden under the Tea Terraces, in city metres: what its card, its plan, its people, its drops and its walk all need. (The card is loaded by every player at the start: nothing heavy here.)
/** One word opens it. It stays shut until it is walked by keys (tools/walks/rain-garden.mjs) */ export const STANDS: boolean = false;
/** bare earth and plots of lawn, a hand up or down; the terraces hang 9 to 26 m over it */ export const Y = 395.05;
type XZ = readonly [x: number, z: number];
/** the way: along the houses in the north, through the gate of canes and in among the jars */
export const WAY: readonly XZ[] = [[224.5, -73], [226.6, -58], [228.6, -44.5], [230.7, -36], [232.2, -30], [233.6, -23], [233.4, -16], [234.7, -9.2], [235.6, -3.6], [238.6, -1.2], [239.8, 2.6], [239.6, 6.4]];
/** Seven jars, one on each plot of lawn that lies under the terraces: how high and how wide, its note (Hz), and every how many seconds a drop falls into it. No two keep the same time, so the tune never comes twice */
export interface Jar { readonly x: number; readonly z: number; readonly high: number; readonly r: number; readonly note: number; readonly every: number }
export const JARS: readonly Jar[] = [
  { x: 242.9, z: -1.5, high: 1.35, r: .64, note: 196, every: 6.1 }, { x: 233.9, z: -1.9, high: .8, r: .41, note: 392, every: 3.7 }, { x: 237.8, z: -5.4, high: 1.1, r: .54, note: 261.6, every: 4.9 }, { x: 241.7, z: -8.8, high: .95, r: .47, note: 329.6, every: 4.3 },
  { x: 236.6, z: -12.5, high: 1.2, r: .58, note: 220, every: 5.3 }, { x: 243.9, z: 5.9, high: 1, r: .5, note: 293.7, every: 6.7 }, { x: 235.1, z: 5.4, high: .7, r: .37, note: 440, every: 3.1 },
];
/** the raked sand: rings as on water, round three stones */ export const SAND = { x: 244.6, z: -22, r: 2.8 } as const;
/** two canes and a rope: from here on nobody talks */ export const GATE = { x: 231.7, z: -27.8, turn: 14, half: 1.9 } as const;
/** benches: x, z, and the way one looks from them */ export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[246.4, -5.2, -90], [246.7, 1.7, -95], [240.6, -20.6, 110], [232, -36.8, -92]];
/** lanterns, as high as his knee */ export const LANTERNS: readonly XZ[] = [[229.6, -46.6], [231.2, -39.6], [233.8, -30.4], [235.4, -19.4], [232, -12.4], [239.6, -9.4], [240.6, -4], [237, 1.4], [241.6, 3.4], [246, -12.6]];
