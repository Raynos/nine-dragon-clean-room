// What the low bridge looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and the wheels that turn (wheels.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { wheels } from './wheels';
import { zone } from './zone';

const street = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> { const made = await street(o), wind = wheels(); return { ...made, things: [...made.things ?? [], ...wind.things], draw(dt, eye) { made.draw?.(dt, eye); wind.draw(dt); } }; }
