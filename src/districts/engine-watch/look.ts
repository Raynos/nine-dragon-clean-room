import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { zone } from './zone';

// Candle feet rest on the bench, tea table and return shelf. All three share the watch circuit.
export const candles = [[-195.58, 490.867, -129.78], [-204.02, 490.78, -124.83], [-185.62, 480.928, -125.28]] as const;

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const { prints: _, ...drawing } = await shapesOf(card.id, { phone });
  return { ...drawing, zone, candles };
};
