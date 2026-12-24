// The shapes of the low bridge, for a worker (src/zone/city/shapes.ts): made out of the list in plan.ts, with the decks and steps of deck.ts.
import { quarter } from '../quarter';
import { QUARTER } from './plan';

export const { edge, stood, ground, shapes } = quarter(QUARTER);
