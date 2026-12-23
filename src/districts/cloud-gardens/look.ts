// The first garden as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts.
import { Sounds } from '../../kit/sounds';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { bed, type Bed } from './sound';
import { things } from './things';
import { turf } from './turf';
import { LAWNS, Y } from './where';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), put = await things();
  return { ...drawn, things: [...(typeof document === 'undefined' ? [] : [turf(LAWNS, Y + .012)]), ...put], zone,
    // (there is no sound before his first tap or key, so it is asked for again until there is)
    begin(game) { let on: Bed | null = null; return { draw(dt) { if (!on) { const to = Sounds.now?.audio.into('ambience'); if (!to) return; on = bed(to.ctx, to.to); } on.tick(dt, game.hero.pos, game.cam.eye, game.cam.look.yaw); }, stop() { on?.stop(); on = null; } }; },
  };
}
