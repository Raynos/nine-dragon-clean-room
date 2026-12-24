// The lamp bridge as the city calls it when he comes near (src/zone/city/district.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { AT } from '../ring-foot/where';
import { card } from './card';
import { Moths, MOTHS } from './moths';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> { const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), moths = (MOTHS.is = new Moths(phone)); return { ...drawn, at: AT, zone, things: [moths.mesh], draw: () => { moths.draw(); }, begin: (game) => moths.begin(game), end: () => { moths.end(); } }; }
