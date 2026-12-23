// What the lower half of the western stair adds to the stair that ../temple-stair draws: shapes.ts.
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { PLAN } from './shapes';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => { const { prints, ground, ...drawn } = await shapesOf(card.id, { phone }); return { ...drawn, things: streetThings(PLAN, prints), zone, ground }; };
