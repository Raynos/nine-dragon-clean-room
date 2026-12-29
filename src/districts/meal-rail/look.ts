import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const { prints: _, ...drawing } = await shapesOf(card.id, { phone });
  return { ...drawing, zone };
};
