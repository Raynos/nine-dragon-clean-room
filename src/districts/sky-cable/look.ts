// What the sky cable looks like: what stands (made.ts), the cabin that goes (ride.ts) and who rides along (riders.ts).
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { lift } from './ride';
import { PLAN } from './shapes';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const { prints, ...drawn } = await shapesOf(card.id, { phone }), { movers, begin } = lift(); return { ...drawn, look: { ...drawn.look!, movers }, things: streetThings(PLAN, prints), zone, begin };
}
