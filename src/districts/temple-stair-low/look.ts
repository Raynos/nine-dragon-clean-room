// What the lower half of the western stair adds to the stair that ../temple-stair draws: shapes.ts, and its cats.
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { CatsLook } from './cats-look';
import { PLAN } from './shapes';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => { const { prints, ground, ...drawn } = await shapesOf(card.id, { phone }); const cats = new CatsLook(phone); return { ...drawn, things: [...streetThings(PLAN, prints), cats.mesh], zone, ground, draw: (dt) => { cats.draw(dt); }, begin: (game) => cats.begin(game), end: () => { cats.end(); } }; };
