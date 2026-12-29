// What the kite makers' street looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and in one draw more all that is of paper, cane and string.
import { openKiteRoofs } from '../../look/catalogue/kite-roofs';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { THINGS } from './hall';
import { QUARTER, Y } from './plan';
import { FlyingGround } from './sail-court-flight';
import { edge } from './shapes';
import { zone } from './zone';

const street = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> {
  const [made, kites] = await Promise.all([street(o), openKiteRoofs()]), g = new Green();
  for (const [name, x, z, turn, up = 0] of THINGS) g.at([x, Y + .012 + up, z], turn, () => kites.put(g, name));
  const flight = new FlyingGround(o.phone);
  return {
    ...made,
    things: [...made.things ?? [], kites.mesh(g), flight.shade.mesh],
    look: { ...made.look!, movers: [...made.look?.movers ?? [], ...flight.movers] },
    begin: game => flight.begin(game),
    draw(dt, eye) { made.draw?.(dt, eye); flight.draw(eye); },
  };
}
