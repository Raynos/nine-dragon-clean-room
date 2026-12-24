// What the street south of Station Road looks like: the same railing at both drops. The street itself is in shapes.ts.
import type { Game } from '../../../pages/one/types';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { pinwheels } from './pinwheels';
import { PLAN } from './plan';
import { east, west } from './shapes';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints, ...drawn }, ...rails] = await Promise.all([shapesOf(card.id, { phone }), west.railing(), east.railing()]);
  const wind = pinwheels(); let him: Game['hero'] | null = null;
  return { ...drawn, things: [...streetThings(PLAN, prints), ...rails.flatMap((r) => r.things), wind.group], zone, draw: (dt, eye) => { for (const r of rails) r.draw(eye); wind.draw(dt, him?.pos ?? eye); }, begin: (game) => { him = game.hero; return { stop: () => { him = null; } }; }, end: wind.end };
};
