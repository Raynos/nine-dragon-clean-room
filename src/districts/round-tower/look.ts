// What the round tower's upper galleries look like: what stands still out of the worker, the plumb line that swings through all of them,
// and the light that falls down its middle.
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { light } from './light';
import { QUARTER } from './plan';
import { hangs, line } from './plumb';
import { edge } from './shapes';
import { zone } from './zone';

const stands = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> { const made = await stands(o); return { ...made, look: { ...made.look!, movers: [{ shape: line(), at: hangs }] }, things: [...made.things ?? [], ...(typeof document === 'undefined' ? [] : [light()])] }; }
