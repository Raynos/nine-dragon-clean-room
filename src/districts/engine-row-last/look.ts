// The last street as the city calls it when he comes near (src/zone/city/district.ts): what stands is in shapes.ts, how its lamps burn in flicker.ts, what one hears in homes.ts.
import { PAGE } from '../../sound/page';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { lampAt } from './dressing';
import { light } from './flicker';
import { homes } from './homes';
import { PLAN } from './plan';
import { PAIRS } from './where';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints, ...drawn } = await shapesOf(card.id, { phone }), { lamps } = drawn; let t = 0;
  // (each lamp's place in the list: the kit puts others between them)
  const doors = PAIRS.flatMap(([w, e]) => [lampAt(true, w), lampAt(false, e)]).map((p) => lamps.findIndex((l) => Math.hypot(l.at[0] - p[0], l.at[1] - p[1], l.at[2] - p[2]) < .05));
  return { ...drawn, things: streetThings(PLAN, prints), zone, draw(dt) { t += dt; }, carries(hands) { doors.forEach((l, i) => { if (l >= 0) hands.level(l, light(i, t)); }); }, begin: (game) => homes(game, () => PAGE.audio ?? undefined) };
}
