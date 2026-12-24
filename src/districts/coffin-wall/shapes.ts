// The shapes of the coffin makers' street, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with the hall, the steps and the lookout of hall.ts.
import type { Solid } from '../../core/place';
import type { Shapes } from '../../zone/city/shapes';
import { quarter } from '../quarter';
import { aloft, steps } from './hall';
import { QUARTER } from './plan';
import { lidSolids, TO_MAKERS } from './shaft';

const made = quarter(QUARTER);
export const { edge, stood } = made;
export const ground = (): Solid[] => [...made.ground(), ...steps(), ...aloft(), ...TO_MAKERS(), ...lidSolids()];
export const shapes: Shapes = (o) => { const all = made.shapes(o); return { ...all, ground: { ...all.ground, solids: [...all.ground.solids, ...steps(), ...aloft(), ...TO_MAKERS(), ...lidSolids()] } }; };
