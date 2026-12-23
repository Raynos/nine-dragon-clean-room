// The White Wards' surfaces: long white tiles over a band of pale jade, white paint where the tiles end, chrome, and a little of three trades' colours.
import type { Paint } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';

export type RGB = readonly [number, number, number];
export const W = {
  tile: { scan: 'tile-white', tint: [1.62, 1.68, 1.6], wet: 0.45, grime: 0.18 }, jade: { scan: 'tile-white', tint: [0.74, 1.32, 1.1], wet: 0.5, grime: 0.2 }, line: { scan: 'plain', tint: [0.05, 0.2, 0.16], wet: 0.6 },
  wall: { scan: 'concrete-plain', tint: [2, 2, 1.96], wet: 0.1, grime: 0.22 }, high: { scan: 'concrete-cast', tint: [1.9, 2, 2], wet: 0.1, grime: 0.35 }, under: { scan: 'concrete-plain', tint: [1.7, 2, 1.94], grime: 0.25 },
  /* (no paler: a third of the walk was plain white in the noon sun) */ walk: { scan: 'tile-mosaic', tint: [1.4, 1.45, 1.36], wet: 0.4, grime: 0.22 }, floor: { scan: 'tile-mosaic', tint: [1.3, 1.72, 1.52], wet: 0.45, grime: 0.08 }, step: { scan: 'tile-mosaic', tint: [1.5, 1.52, 1.46], wet: 0.4, grime: 0.1 },
  frame: { scan: 'plain', tint: [0.55, 0.64, 0.6], wet: 0.45, grime: 0.3 }, enamel: { scan: 'plain', tint: [0.74, 0.78, 0.75], wet: 0.6 }, cream: { scan: 'plain', tint: [0.66, 0.6, 0.45], wet: 0.45 }, chrome: { scan: 'plain', tint: [0.66, 0.68, 0.7], metal: 1, wet: 0.8 },
  rubber: { scan: 'plain', tint: [0.025, 0.03, 0.03], wet: 0.3 }, sheet: { scan: 'plain', tint: [0.72, 0.76, 0.76] }, blanket: { scan: 'plain', tint: [0.2, 0.44, 0.38] }, leather: { scan: 'plain', tint: [0.09, 0.26, 0.22], wet: 0.4 },
  wood: { ...P.wood, tint: [1.15, 0.8, 0.55], wet: 0.25 }, iron: P.iron, black: P.black, red: { scan: 'metal-green', tint: [2, 0.4, 0.3], wet: 0.4, grime: 0.4 },
} as const satisfies Record<string, Paint>;
/** cold and slowly breathing; the lamp of somebody's home; and what the three trades light their signs with */
export const L = { cold: [0.8, 0.94, 1], home: [1, 0.62, 0.33], tooth: [1, 0.36, 0.42], eye: [0.25, 0.66, 1], foot: [0.3, 1, 0.55] } as const satisfies Record<string, RGB>;
/** the cloth over a door: rose for teeth, blue for eyes, green for feet, white for the sick */
export const CLOTH = { rose: [0.8, 0.27, 0.27], blue: [0.16, 0.42, 0.74], green: [0.16, 0.56, 0.32], white: [0.8, 0.84, 0.8], straw: [0.8, 0.56, 0.2] } as const satisfies Record<string, RGB>;
