// The shapes of the dam gardens, for the worker (src/zone/city/shapes.ts): out of the list in plan.ts by ../quarter.ts, and with them all that grows there (grown.ts).
import type { Shapes } from '../../zone/city/shapes';
import { bodies, drawn } from '../../zone/city/roof-shapes';
import { quarter } from '../quarter';
import { earth, grow } from './grown';
import { QUARTER, ROWS } from './plan';

const made = quarter({ ...QUARTER, more: ({ walls, leaves }) => { for (const r of ROWS) { bodies(walls, r); drawn(walls, r); } grow(walls, leaves); } });
export const { edge, stood, ground } = made;
export const shapes: Shapes = (o) => { const all = made.shapes(o); earth(all.look.wet!); return all; };
