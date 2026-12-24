// What the lantern makers' yards look like: out of their plan (../quarter.ts, ../quarter-look.ts), and in one draw more the canes and paper that come out of the kite makers' catalogue.
import { openKiteRoofs } from '../../look/catalogue/kite-roofs';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { CANES, QUARTER } from './plan';
import { edge } from './shapes';
import { Y } from './where';
import { zone } from './zone';

const yards = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const [made, kites] = await Promise.all([yards(o), openKiteRoofs()]), g = new Green();
  for (const [name, x, z, turn] of CANES) g.at([x, Y + .012, z], turn, () => kites.put(g, name));
  return { ...made, things: [...made.things ?? [], kites.mesh(g)] };
}
