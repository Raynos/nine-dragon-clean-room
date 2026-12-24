// What the brass yard looks like: out of its plan (../quarter.ts), its boards, and the lift that goes (ride.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { signs } from '../low-road-east/signs';
import { Y as LOW_ROAD } from '../low-road-east/where';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { lift } from './ride';
import { edge } from './shapes';
import { SIGNS, Y } from './where';
import { zone } from './zone';

const yard = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> {
  const made = await yard(o), { movers, begin } = lift(), boards = signs(SIGNS); /* (they are made for the low road's height) */ for (const m of boards) m.position.y = Y - LOW_ROAD;
  return { ...made, look: { ...made.look!, movers }, things: [...made.things ?? [], ...boards], begin };
}
