// What the village's wheel looks like from near: the planks before it out of the plan (../quarter.ts), and the basket that goes (ride.ts). The wheel itself is in the look that is always there (tall.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { lift } from './ride';
import { edge } from './shapes';
import { zone } from './zone';

const planks = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> { const made = await planks(o), { movers, begin } = lift(); return { ...made, look: { ...made.look!, movers }, begin }; }
