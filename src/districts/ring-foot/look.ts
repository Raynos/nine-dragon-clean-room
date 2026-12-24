// The spiral of Hum Street as the city calls it when he comes near (src/zone/city/district.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { AT } from './where';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> { const { prints: _, ...drawn } = await shapesOf(card.id, { phone }); return { ...drawn, at: AT }; }
