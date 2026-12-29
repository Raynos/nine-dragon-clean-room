// The flying ground overlooks the cliff. Keep it separate from the far
// hall so a turn towards the open edge can leave the hall's props out.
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
export function catalogueLots(kites: Awaited<ReturnType<typeof openKiteRoofs>>) {
  const flying = new Green(), hall = new Green();
  for (const [name, x, z, turn, up = 0] of THINGS) {
    const lot = z < -222 ? flying : hall;
    lot.at([x, Y + .012 + up, z], turn, () => kites.put(lot, name));
  }
  return [kites.mesh(flying), kites.mesh(hall)] as const;
}
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> {
  const [made, kites] = await Promise.all([street(o), openKiteRoofs()]);
  const flight = new FlyingGround(o.phone);
  return {
    ...made,
    things: [...made.things ?? [], ...catalogueLots(kites), flight.shade.mesh],
    look: { ...made.look!, movers: [...made.look?.movers ?? [], ...flight.movers] },
    begin: game => flight.begin(game),
    draw(dt, eye) { made.draw?.(dt, eye); flight.draw(eye); },
  };
}
