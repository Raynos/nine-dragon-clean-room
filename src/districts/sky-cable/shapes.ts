// What stands of the sky cable, for the shapes' worker (src/zone/city/shapes.ts). The cabin that goes is in ride.ts.
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import type { Shapes } from '../../zone/city/shapes';
import { ground, more } from './made';
import { ROW, TEA } from './where';

export { ground };
export const PLAN: StreetPlan = { id: 'sky-cable', seed: 2077, bare: true, way: [ROW, TEA].map((d) => ({ at: [d.x, d.y, d.z] as [number, number, number], free: 2 })), yard: 3, fronts: [] };
export const shapes: Shapes = () => { const { look, solids: _, lamps, prints } = streetShapes(PLAN, more); return { look, prints, solids: [], lamps, ground: { solids: ground() } }; };
