// Engine Row as the city calls it when he comes near (src/zone/city/district.ts). What stands still is in shapes.ts, what turns in moving.ts.
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { BRAKES, card } from './card';
import { keepers } from './keepers';
import { moving } from './moving';
import { PLAN } from './plan';
import { zone } from './zone';

export async function load({ phone, done }: Pick<Asked, 'phone' | 'done'>): Promise<Looks> {
  const [{ prints, ...drawn }, kept] = await Promise.all([shapesOf(card.id, { phone }), keepers()]), late = done?.(BRAKES.until) ?? false, works = moving(late), { levers: _, ...unbraked } = zone;
  return { ...drawn, look: { ...drawn.look, movers: works.movers }, things: [...streetThings(PLAN, prints), kept, ...works.things], zone: late ? unbraked : zone, draw: (dt) => works.draw(dt), begin: (game) => works.begin(game), end: () => works.end(),
    // engine five's brake; whoever pulls its lever asks for it by this name
    shows: (name, how) => name === 'engine-row.brake' && !late && works.brakes(how === 'on') };
}
