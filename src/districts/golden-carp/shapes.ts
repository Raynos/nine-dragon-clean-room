// The Golden Carp as it stands still, for a worker (src/zone/city/shapes.ts): drawn in its own metres and laid into the city; 
import type { Solid } from '../../core/place';
import { Set4 } from '../../look/hall/build';
import type { Shapes } from '../../zone/city/shapes';
import { house } from './house';
import { O } from './where';

const all = (): Set4 => { const s = new Set4(); s.shape.at([O.x, O.y, O.z], 0, () => { house(s); }); return s; };
const laid = <T extends { x: number; y: number; z: number }>(q: T): T => ({ ...q, x: q.x + O.x, y: q.y + O.y, z: q.z + O.z });
export const solids = (): Solid[] => all().solids.map(laid);
export const shapes: Shapes = () => { const s = all(); return { look: { shapes: { carp: s.shape } }, lamps: s.shape.lamps, solids: s.light.map(laid), prints: [], ground: { solids: s.solids.map(laid) } }; };
