// The first garden as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { things } from './things';
import { turf } from './turf';
import { LAWNS, Y } from './where';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), put = await things();
  return { ...drawn, things: [...(typeof document === 'undefined' ? [] : [turf(LAWNS, Y + .012)]), ...put], zone };
}
