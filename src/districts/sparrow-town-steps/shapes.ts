// The stairwell for the worker (src/zone/city/shapes.ts). Its walls, homes, flights, rails and lamps are drawn by the Drowned Market (climb.ts there), whose
// box holds it: whoever is here has that market's look too. So nothing is drawn here, or it would stand in his twice.
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';

export const shapes: Shapes = () => { const walls = new Shape(); return { look: { shapes: { walls } }, lamps: [], prints: [], solids: [], ground: { solids: [] } }; };
