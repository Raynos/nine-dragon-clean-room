// What the carousel yard looks like: out of its plan (../quarter.ts, ../quarter-look.ts), the carousel that turns in its middle (round.ts), and the wall of pinwheels (make.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { pinwheels } from './make';
import { QUARTER } from './plan';
import { carousel } from './round';
import { edge } from './shapes';
import { zone } from './zone';

const yard = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const made = await yard(o), { movers, begin } = carousel();
  return { ...made, ...(made.look && { look: { ...made.look, movers: [...made.look.movers ?? [], ...movers, ...pinwheels(o.phone)] } }), begin };
}
