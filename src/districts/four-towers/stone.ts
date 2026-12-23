// What the rich side is made of: pale stone rubbed smooth, dark green stone, bronze, and lamps nobody sees. And what the other side is made of.
import type { Paint } from '../../look/parts/shape';

export const PALE: Paint = { scan: 'paving-granite', tint: [1.35, 1.3, 1.2], wet: .85, grime: .04 }, BAND: Paint = { scan: 'plain', tint: [.035, .06, .052], wet: 1, grime: .04 }, WALL: Paint = { scan: 'concrete-plain', tint: [1.8, 1.72, 1.56], wet: .35, grime: .04 };
export const JADE: Paint = { scan: 'plain', tint: [.02, .052, .043], wet: 1, grime: .05 }, BRONZE: Paint = { scan: 'plain', tint: [.42, .29, .14], metal: .9, wet: .65, grime: .12 }, GOLD: Paint = { scan: 'plain', tint: [.72, .5, .2], metal: .95, wet: .7, grime: .06 };
export const COVE: Paint = { scan: 'plain', tint: [1, .72, .42], glow: .2 }, ALABASTER: Paint = { scan: 'plain', tint: [1, .7, .42], glow: .05 }, CRYSTAL: Paint = { scan: 'plain', tint: [1, .84, .6], glow: .34 };
export const GLASS: Paint = { scan: 'plain', tint: [.035, .05, .06], wet: 1, metal: .35, grime: .03 };
/** the servants' side */
export const YARD: Paint = { scan: 'concrete-stained', tint: [.62, .58, .52], wet: .6, grime: .8 }, TILES: Paint = { scan: 'tile-white', tint: [.86, .84, .76], wet: .35, grime: .75 }, PLASTER: Paint = { scan: 'plaster-mossy', tint: [.9, .84, .74], wet: .25, grime: .7 }, DOORGREEN: Paint = { scan: 'metal-green', tint: [.55, .62, .5], wet: .3, grime: .5 };
export const WARM = [1, .7, .4] as const, BULB = [1, .62, .3] as const;
