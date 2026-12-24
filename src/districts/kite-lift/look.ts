// What the washers' lift looks like: its terrace out of the plan (../quarter.ts), and the cage that goes (ride.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { lift } from './ride';
import { edge } from './shapes';
import { zone } from './zone';

const terrace = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> { const made = await terrace(o), { movers, begin } = lift(); return { ...made, look: { ...made.look!, movers }, begin }; }
