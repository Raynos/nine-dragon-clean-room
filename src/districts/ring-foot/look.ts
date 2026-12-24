// The spiral of Hum Street as the city calls it when he comes near (src/zone/city/district.ts). What stands still is in shapes.ts; here is what the sets give and who dances.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { dances } from './dancers';
import { things } from './props';
import { AT } from './where';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> { const [{ prints: _, ...drawn }, put] = await Promise.all([shapesOf(card.id, { phone }), things()]); return { ...drawn, at: AT, things: put, zone, begin: (game) => dances(game, phone) }; }
