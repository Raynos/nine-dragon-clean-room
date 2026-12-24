// The lamp bridge as the city calls it when he comes near (src/zone/city/district.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { AT } from '../ring-foot/where';
import { card } from './card';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> { const { prints: _, ...drawn } = await shapesOf(card.id, { phone }); return { ...drawn, at: AT, zone }; }
