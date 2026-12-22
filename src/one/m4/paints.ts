// The surfaces of the fourth mission's places, all of them the city's own scans.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';

export { Shape, type Paint, type V3 };
export type RGB = readonly [number, number, number];
const p = (scan: string, tint: RGB, wet: number, grime: number): Paint => ({ scan, tint, wet, grime });
export const P = {
  plaster: p('plaster-mossy', [0.95, 0.92, 0.85], 0.1, 0.5), pink: p('plaster-pink', [0.95, 0.86, 0.82], 0.1, 0.5), teal: p('plaster-teal', [0.9, 0.95, 0.92], 0.1, 0.5), cast: p('concrete-cast', [0.8, 0.8, 0.8], 0.1, 0.6),
  roof: p('roof-tin', [0.8, 0.72, 0.66], 0.1, 0.6), tiles: p('roof-tiles', [0.9, 0.85, 0.8], 0.1, 0.5), paving: p('paving-slabs', [0.8, 0.8, 0.8], 0.15, 0.6), wetPaving: p('paving-granite', [0.6, 0.62, 0.64], 1, 0.6),
  stone: p('concrete-stained', [0.62, 0.66, 0.68], 0.8, 0.7), tile: p('tile-worn', [0.7, 0.78, 0.76], 0.7, 0.8), counter: p('tile-white', [0.75, 0.82, 0.8], 0.6, 0.7), iron: p('metal-flaking', [0.4, 0.4, 0.42], 0.6, 0.7), black: p('metal-sheet', [0.12, 0.12, 0.13], 0.5, 0.5),
  wood: p('wood-dark', [0.75, 0.62, 0.5], 0, 0.5), planks: p('wood-planks', [0.6, 0.5, 0.42], 0, 0.6), brick: p('concrete-boards', [0.5, 0.46, 0.44], 0, 0.7), red: p('wood-dark', [2.4, 0.5, 0.4], 0.35, 0.2), brass: { scan: 'plain', tint: [0.62, 0.4, 0.14], metal: 1, wet: 0.7 } as Paint,
  seat: { scan: 'plain', tint: [0.2, 0.02, 0.025], wet: 0.1 } as Paint, cloth: { scan: 'plain', tint: [0.34, 0.27, 0.19], wet: 0 } as Paint, dark: p('concrete-dark', [0.4, 0.4, 0.42], 0.3, 0.7),
} as const satisfies Record<string, Paint>;
