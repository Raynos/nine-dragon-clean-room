// What the street south of Station Road looks like: the same railing at both drops. The street itself is in shapes.ts.
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { PLAN } from './plan';
import { east, west } from './shapes';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ...drawn }, ...rails] = await Promise.all([shapesOf(card.id, { phone }), west.railing(), east.railing()]);
  return { ...drawn, things: [...streetThings(PLAN, prints), ...rails.flatMap((r) => r.things)], zone, draw: (_, eye) => { for (const r of rails) r.draw(eye); } };
};
