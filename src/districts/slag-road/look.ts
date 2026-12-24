// What the slag road looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and its boards.
import { signs } from '../low-road-east/signs';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { SIGNS, UPPER } from './where';
import { zone } from './zone';

const all = lookOf(card.id, QUARTER, edge, zone);
export const load: typeof all = async (o) => { const l = await all(o), upper = signs(UPPER); for (const m of upper) m.position.y += 1.03; return { ...l, things: [...l.things ?? [], ...signs(SIGNS), ...upper] }; };
