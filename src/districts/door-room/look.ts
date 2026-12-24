// What stands about in the east gate's passage: Mak's bench, his tools on it, and the doors he hasn't hung yet. The round room itself belongs to the tower (../new-tower/shapes.ts, ../new-tower/look.ts).
import { openNewTower } from '../../look/catalogue/new-tower';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { Y } from '../new-tower/plan';
import { card } from './card';
import { THINGS } from './shapes';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints: _, ...drawn }, props] = await Promise.all([shapesOf(card.id, { phone }), openNewTower()]), g = new Green(); for (const [name, x, z, turn, up = .012] of THINGS) g.at([x, Y + up, z], turn, () => { props.put(g, name); });
  return { ...drawn, things: [props.mesh(g)], zone: { ...zone, id: card.id } };
};
