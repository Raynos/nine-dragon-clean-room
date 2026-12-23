// The ledge as it stands still, for a worker (src/zone/city/shapes.ts): drawn in its own metres and laid into the city a quarter of a turn round; and the near half of the cable.
import type { Solid } from '../../core/place';
import { Set4 } from '../../look/hall/build';
import type { V3 } from '../../look/hall/paints';
import type { Shapes } from '../../zone/city/shapes';
import { still } from './still';
import { AT, boxIn, onCable, solidIn, TURN } from './where';

/** the cable from there to there of its way (0 to 1); one half of it lies here, the other with the ridge it comes from */
export const cable = (from: number, to: number): V3[] => Array.from({ length: 25 }, (_, i): V3 => { const p = onCable(from + (to - from) * i / 24); return [p.x, p.y, p.z]; });
const all = (): Set4 => { const s = new Set4(); s.shape.at([AT.x, AT.y, AT.z], TURN, () => { still(s); }); return s; };
export const ledgeSolids = (): Solid[] => all().solids.map(solidIn);
export const shapes: Shapes = () => { const s = all(); s.shape.tube(cable(0.5, 1), 0.2, { scan: 'plain', tint: [0.06, 0.06, 0.065], wet: 0.3 }, 10); return { look: { shapes: { ledge: s.shape } }, lamps: s.shape.lamps, solids: s.light.map(boxIn), prints: [], ground: { solids: s.solids.map(solidIn) } }; };
