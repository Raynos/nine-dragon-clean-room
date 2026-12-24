// What the bridge and the hoist look like: what stands still out of the worker, and the cage that goes (ride.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { lift } from './ride';
import { edge } from './shapes';
import { zone } from './zone';

const stands = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> { const made = await stands(o), { movers, begin } = lift(); return { ...made, look: { ...made.look!, movers }, begin }; }
