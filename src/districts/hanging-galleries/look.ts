// The Hanging Galleries as the city calls them when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts; here is the furniture out of the art catalogue.
import { openMoving } from '../../look/catalogue/moving';
import { Green } from '../../look/green/green';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { FURNITURE, deck, on } from './plan';
import { PLAN } from './shapes';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ...drawn }, props] = await Promise.all([shapesOf(card.id, { phone }), openMoving()]), g = new Green(); for (const [name, k, n, x, z, turn] of FURNITURE) { const d = deck(k, n); g.at(on(d, x, z), d.turn + turn, () => props.put(g, name)); }
  return { ...drawn, things: [...streetThings(PLAN, prints), props.mesh(g)], zone };
};
