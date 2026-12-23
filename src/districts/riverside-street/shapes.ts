// The street's shapes: all of it stands still, so that a worker can draw it (src/zone/city/shapes.ts).
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { floors, solidsOf } from './floors';
import { byHand, paving } from './houses';
import { PLAN } from './plan';

export const shapes: Shapes = () => { const { look, lamps, prints, solids } = streetShapes(PLAN, byHand), own = solidsOf(); paving(look.wet); return { look, lamps, prints, solids: [...solids, ...own.filter((q) => q.hy > 0.5)], ground: { solids: [/* (the houses' fronts as well: he walked in through the lit windows, and past the last one off the terrace) */ ...solids.map((q) => ({ ...q, tone: 'wall' as const })), ...floors()] } }; };
