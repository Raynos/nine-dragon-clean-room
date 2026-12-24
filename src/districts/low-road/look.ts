// What the low road's western half looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and the same boards as on its eastern half.
import { signs } from '../low-road-east/signs';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { SIGNS } from './where';
import { zone } from './zone';

const all = lookOf(card.id, QUARTER, edge, zone);
export const load: typeof all = async (o) => { const l = await all(o); return { ...l, things: [...l.things ?? [], ...signs(SIGNS)] }; };
