// The stair to the New Tower as the city calls it when he comes near: all of it is drawn in shapes.ts.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => { const { prints: _, ...drawn } = await shapesOf(card.id, { phone }); return { ...drawn, zone }; };
