// What this piece of the north road looks like: out of its plan (../quarter.ts, ../quarter-look.ts).
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { zone } from './zone';

export const load = lookOf(card.id, QUARTER, edge, zone);
