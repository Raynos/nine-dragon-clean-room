// The shapes of the stone cutters' street, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with the ledge of yard.ts.
import type { Solid } from '../../core/place';
import type { Shapes } from '../../zone/city/shapes';
import { TO_CUTTERS } from '../coffin-wall/shaft';
import { quarter } from '../quarter';
import { QUARTER } from './plan';
import { aloft } from './yard';

const made = quarter(QUARTER);
export const { edge, stood } = made;
export const ground = (): Solid[] => [...made.ground(), ...aloft(), ...TO_CUTTERS()];
export const shapes: Shapes = (o) => { const all = made.shapes(o); return { ...all, ground: { ...all.ground, solids: [...all.ground.solids, ...aloft(), ...TO_CUTTERS()] } }; };
