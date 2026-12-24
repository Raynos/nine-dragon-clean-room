// What the low road's eastern half looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and its boards.
import { puddles } from '../../look/water';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { LIE, POOLS } from './lane';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { signs } from './signs';
import { zone } from './zone';

const all = lookOf(card.id, QUARTER, edge, zone);
export const load: typeof all = async (o) => { const l = await all(o); return { ...l, things: [...l.things ?? [], ...signs(), puddles(POOLS, [...LIE, ...(l.lamps ?? []).filter((q) => q.at[0] > 84)], { y: QUARTER.y, phone: o?.phone ?? false, big: 3 })] }; };
