// What the bell makers' round looks like: out of its plan (../quarter.ts, ../quarter-look.ts). The bells are drawn in bells.ts.
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { zone } from './zone';

export const load = lookOf(card.id, QUARTER, edge, zone);
