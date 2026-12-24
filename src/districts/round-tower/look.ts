// What the round tower's upper galleries look like: what stands still out of the worker, and the plumb line that swings through all of them.
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { hangs, line } from './plumb';
import { edge } from './shapes';
import { zone } from './zone';

const stands = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> { const made = await stands(o); return { ...made, look: { ...made.look!, movers: [{ shape: line(), at: hangs }] } }; }
