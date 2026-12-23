// Engine Row as the city calls it when he comes near (src/zone/city/district.ts). What stands still is in shapes.ts, what turns in moving.ts.
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { moving } from './moving';
import { PLAN } from './plan';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints, ...drawn } = await shapesOf(card.id, { phone }), works = moving();
  return { ...drawn, look: { ...drawn.look, movers: works.movers }, things: [...streetThings(PLAN, prints), ...works.things], draw: (dt) => works.draw(dt), begin: (game) => works.begin(game), end: () => works.end(),
    // the brake of engine five (src/zone/open/brakes.ts)
    shows: (name, how) => name === 'brake' && works.brakes(how === 'on') };
}
