// The Drains as the city calls them when he comes near (src/zone/city/district.ts). What is drawn and solid: shapes.ts; the water, the gates and the gangs' lamps: here, and only while he is down there.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { CARRIED, carries, movers, under } from './under';
import { DRAINS } from './where';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => { const { look, ...drawn } = await shapesOf(card.id, { phone }); const first = drawn.lamps.length, lamps = [...drawn.lamps, ...CARRIED.map((c) => ({ ...c, at: [DRAINS.at.x, DRAINS.at.y + 2, DRAINS.at.z] as const, kind: 'lamp' as const }))] as unknown as typeof drawn.lamps; return { ...drawn, lamps, carries: (hands) => { carries(hands, first); }, look: { ...look, movers: movers() }, zone, begin: (game) => under(game) }; };
