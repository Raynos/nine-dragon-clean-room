// What the stone cutters' street looks like: out of its plan (../quarter.ts), with the makers' doors, urns and flowers in one more draw.
import { openMourning } from '../../look/catalogue/mourning';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { MADE, Y } from './where';
import { crow } from './yard';
import { zone } from './zone';

const street = lookOf(card.id, QUARTER, edge, zone);
export const load = async (o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [all, made, high] = await Promise.all([street(o), openMourning(), crow.railing()]), g = new Green(); for (const [name, x, z, turn, up = 0] of MADE) g.at([x, Y + up + .012, z], turn, () => made.put(g, name));
  return { ...all, things: [...all.things!, ...high.things, made.mesh(g)], draw: (dt, eye) => { all.draw?.(dt, eye); high.draw(eye); } };
};
