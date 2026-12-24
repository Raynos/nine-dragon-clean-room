// What it looks like under the last roof: the rooms out of the worker, and the machines that go (moving.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { moving } from './moving';
import { QUARTER, edge } from './shapes';
import { zone } from './zone';

const rooms = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> { const made = await rooms(o), { movers, begin } = moving(); return { ...made, look: { ...made.look!, movers }, begin }; }
