// What the noodle makers' yard looks like: out of its plan (../quarter.ts, ../quarter-look.ts), the curtains that sway in the middle, and the rope of dough between the two who pull it (make.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { curtains, rope } from './make';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { zone } from './zone';

const yard = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const made = await yard(o); return { ...made, ...(made.look && { look: { ...made.look, movers: [...made.look.movers ?? [], ...curtains(), rope()] } }) };
}
