// The Four Towers as the city calls them when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { tableLamp } from '../../life/table-look';
import { card } from './card';
import { BEADS, zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => { const { prints: _, ...drawn } = await shapesOf(card.id, { phone }); return { ...drawn, lamps: [...drawn.lamps, tableLamp(BEADS.spot)], zone }; };
