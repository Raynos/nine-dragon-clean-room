// How the letter walk looks: what is built is in shapes.ts, and here the art catalogue's things are set in: furniture wrapped for the move, the post trolley,
// and where the letter writer sits. (plan.ts has their places, and what is solid of them.)
import { Green } from '../../look/green/green';
import { openMoving } from '../../look/catalogue/moving';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { THINGS, frame, on } from './plan';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints: _, ...drawn }, props] = await Promise.all([shapesOf(card.id, { phone }), openMoving()]), g = new Green();
  for (const [name, n, x, z, turn] of THINGS) g.at(on(n, x, z), frame(n).turn + turn, () => props.put(g, name));
  return { ...drawn, things: [props.mesh(g)], zone };
};
