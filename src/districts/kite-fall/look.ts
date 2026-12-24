// What the yard looks like where the cut kites come down: out of its plan (../quarter.ts, ../quarter-look.ts), in one draw more all that is of paper, cane and string, and the kites in the air (sky.ts).
import { openKiteRoofs } from '../../look/catalogue/kite-roofs';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { sky } from './sky';
import { THINGS } from './strung';
import { zone } from './zone';

const yard = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> {
  const [made, kites] = await Promise.all([yard(o), openKiteRoofs()]), g = new Green(), air = sky(); for (const [name, x, y, z, turn] of THINGS) g.at([x, y + .012, z], turn, () => kites.put(g, name));
  return { ...made, things: [...made.things ?? [], kites.mesh(g), air.group], begin: air.begin, draw(dt, eye) { made.draw?.(dt, eye); air.draw(dt); }, end() { made.end?.(); air.end(); } };
}
