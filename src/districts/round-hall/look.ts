// What the round hall looks like: out of its plan (../quarter.ts, ../quarter-look.ts), with the old booking hall's own things and the stopped clock's four faces.
import { openFirstStation } from '../../look/catalogue/first-station';
import { openStation } from '../../look/catalogue/station';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { DIALS, THINGS } from './hall';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { Y, on } from './where';
import { zone } from './zone';

const hall = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'>): Promise<Looks> {
  const [made, station, power] = await Promise.all([hall(o), openStation(), openFirstStation()]), g = new Green(), h = new Green();
  for (const [name, deg, r, turn] of THINGS) { const [x, z] = on(deg, r); g.at([x, Y + .012, z], deg + turn, () => station.put(g, name)); } for (const [name, at, turn] of DIALS) h.at(at, turn, () => power.put(h, name));
  return { ...made, things: [...made.things ?? [], station.mesh(g), power.mesh(h)] };
}
