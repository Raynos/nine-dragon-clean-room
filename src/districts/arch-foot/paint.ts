// What the medicine yard is painted with: worn iron and tin, stone, old wood, and the two lights.
import type { Paint, V3 } from '../../look/parts/shape';

export const BLACK: Paint = { scan: 'plain', tint: [.012, .012, .014], wet: .3 }, BULB: Paint = { scan: 'plain', tint: [1, .74, .42], glow: .75 }, CREAM: Paint = { scan: 'wood-planks', tint: [1.45, 1.3, 1], grime: .5, wet: .1 };
export const DARKWOOD: Paint = { scan: 'wood-dark', tint: [1.1, .8, .62], grime: .7, wet: .15 }, GREEN: Paint = { scan: 'metal-green', tint: [.55, .85, .7], grime: .55, wet: .15 }, IRON: Paint = { scan: 'metal-flaking', tint: [.55, .52, .5], grime: .7, wet: .15 };
export const RUST: Paint = { scan: 'metal-flaking', tint: [1.05, .6, .42], grime: .8, wet: .15 }, SLAB: Paint = { scan: 'paving-slabs', tint: [.86, .84, .8], grime: .6, wet: .35 }, STEEL: Paint = { scan: 'plain', tint: [.32, .31, .3], metal: 1, wet: .55, grime: .5 };
export const STONE: Paint = { scan: 'concrete-stained', tint: [.92, .86, .78], grime: .75, wet: .2 }, TIN: Paint = { scan: 'roof-tin', tint: [.72, .78, .74], grime: .7, wet: .2, turn: true }, TINRED: Paint = { scan: 'roof-tin', tint: [1.05, .5, .38], grime: .7, wet: .2, turn: true };
export const WHITE: Paint = { scan: 'plain', tint: [.6, .58, .5], grime: .7 }, WOOD: Paint = { scan: 'wood-planks', tint: [.86, .66, .48], grime: .6, wet: .15 };
export const COLD: V3 = [.62, .86, 1], WARM: V3 = [1, .66, .34];
