// What of the props (props.ts) is solid, and the light they give. Apart from them, for a worker draws the shapes and needs none of the set's pictures.
import type { Solid } from '../../core/place';
import type { Shape, V3 } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';
import { card } from './card';
import { toHollow } from './where';

/** in the hollow: q, height, s */
export const RACK: V3 = [-7.55, 0.03, 11.15], ASH_BOX: V3 = [-7.6, 0.03, 18.75];
/** the light of the candles on their rack */
export const candles = (s: Shape): void => { const { at: hook } = card.spots['coil-hook']!, { q, s: z } = toHollow(hook); s.tube([[q, 0.02, z], [q, 0.06, z]], 0.16, P.iron, 10, true); s.tube([[q, 0.05, z], [q, 1.18, z]], 0.018, P.iron, 7); s.tube([[q, 1.18, z], [q, 1.2, z]], 0.075, P.brass, 10, true); s.tube([[q, 1.2, z], [q, 1.305, z]], 0.033, { scan: 'plain', tint: [0.42, 0.03, 0.02], wet: 0.2 }, 9, true); s.tube([[q, 1.31, z], [q, 1.33, z], [q, 1.375, z]], 0.01, { scan: 'plain', tint: [1, 0.62, 0.22], glow: 1, wet: 0 }, 6, true); s.tube([[q, 3.75, z], [q, 20, z]], 0.007, P.black, 3); s.lamp({ at: [-8.4, 0.75, 31.2], colour: [1, 0.36, 0.1], power: 8, reach: 5, kind: 'lamp' }); s.lamp({ at: [2.5, 1.1, 22.9], colour: [1, 0.36, 0.1], power: 8, reach: 5, kind: 'lamp' }); s.lamp({ at: [RACK[0] + 0.6, 1.7, RACK[2]], colour: [1, 0.58, 0.24], power: 11, reach: 6, kind: 'lamp' }); };
export const STANDS: readonly Solid[] = ([[RACK[0], RACK[2], 0.32, 0.7], [ASH_BOX[0], ASH_BOX[2], 0.32, 0.7], [-8.6, 31.2, 0.5, 0.5], [-7.3, 28.75, 0.34, 0.54], [-9.7, 35.95, 0.4, 0.84], [-7.9, 45.05, 1.05, 0.38], [-7.6, 20.86, 0.78, 0.25], [2.5, 22.9, 0.42, 0.34],
  /* the second set: paste table, trays, cart, candle bench with the crate, shelf, bell */ [-5.2, -1.2, 0.9, 0.35], [-6.2, -3.6, 0.8, 0.32], [-3.6, 0.05, 0.4, 0.82], [-0.95, -24.2, 0.3, 1.15], [-4.95, -26.35, 0.2, 0.63], [6.02, 9.3, 0.28, 0.6]] as const).map(([x, z, hx, hz]) => ({ x, y: 0.5, z, hx, hy: 0.5, hz, tone: 'wall' as const }));
