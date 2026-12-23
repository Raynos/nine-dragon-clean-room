// The wheels' hall as it stands still, for a worker (src/zone/city/shapes.ts): drawn in its own metres and laid into the city half a turn round.
import type { Solid } from '../../core/place';
import { Set4 } from '../../look/hall/build';
import type { Shapes } from '../../zone/city/shapes';
import { still } from './nave';
import { AT, boxIn, solidIn, TURN } from './where';

const all = (): Set4 => { const s = new Set4(); s.shape.at([AT.x, AT.y, AT.z], TURN, () => { still(s); }); return s; };
export const naveSolids = (): Solid[] => all().solids.map(solidIn);
export const shapes: Shapes = () => { const s = all(); return { look: { shapes: { nave: s.shape } }, lamps: s.shape.lamps, solids: s.light.map(boxIn), prints: [], ground: { solids: s.solids.map(solidIn) } }; };
