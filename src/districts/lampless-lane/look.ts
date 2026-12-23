// The lampless lane as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts; its people are the story's.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> { const { prints: _, ...drawn } = await shapesOf(card.id, { phone }); return { ...drawn, zone }; }
