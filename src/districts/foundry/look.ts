// The Foundry as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts, the pour's clock in beat.ts.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { colour, heat, light, passes } from './beat';
import { scorches } from './burn';
import { card } from './card';
import { Melt } from './melt';
import { GLOWS } from './where';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), melt = new Melt(phone ? 24 : 60);
  return {
    ...drawn, zone, things: [melt.group], draw(dt) { passes(dt); melt.draw(dt); },
    // (the melt's lamps are the first of its list)
    burns(tint) { GLOWS.forEach((g, i) => { const h = heat(g.u), k = g.power * light(h), [r, y, b] = colour(h); tint(i, r * k, y * k, b * k); }); },
    begin: scorches, end: () => { melt.end(); },
  };
}
