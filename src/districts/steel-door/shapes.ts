// The ledge as it stands still, for a worker (src/zone/city/shapes.ts): drawn in its own metres and laid into the city a quarter of a turn round; and the whole cable, as at its other end on the kite ridge: whoever stands at one of them sees no end of it in the air.
import type { Solid } from '../../core/place';
import { Set4 } from '../../look/hall/build';
import { Shape, type V3 } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { still } from './still';
import { AT, boxIn, onCable, solidIn, TURN } from './where';

/** the company's cable from end to end. A shape of its own, for it is 370 m long */
export function cable(): Shape { const s = new Shape(); s.tube(Array.from({ length: 49 }, (_, i): V3 => { const p = onCable(i / 48); return [p.x, p.y, p.z]; }), 0.16, { scan: 'plain', tint: [0.035, 0.035, 0.04], wet: 0.05, grime: 0.3 }, 8); return s; }
const all = (): Set4 => { const s = new Set4(); s.shape.at([AT.x, AT.y, AT.z], TURN, () => { still(s); }); return s; };
export const ledgeSolids = (): Solid[] => all().solids.map(solidIn);
export const shapes: Shapes = () => { const s = all(); return { look: { shapes: { ledge: s.shape, cable: cable() } }, lamps: s.shape.lamps, solids: s.light.map(boxIn), prints: [], ground: { solids: s.solids.map(solidIn) } }; };
