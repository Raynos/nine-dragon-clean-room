// The Foundry as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts, the pour's clock in beat.ts.
import { Sounds } from '../../kit/sounds';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { scars } from './after';
import { colour, heat, light, passes, tap } from './beat';
import { scorches } from './burn';
import { WHOLE, card } from './card';
import { gear } from './gear';
import { Melt } from './melt';
import { bed, type Bed } from './sound';
import { GLOWS } from './where';
import { zone } from './zone';

export async function load({ phone, done }: Asked): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), put = typeof document === 'undefined' ? null : await gear(), melt = new Melt(phone ? 24 : 60), after = done?.(WHOLE.until) ? scars() : null;
  return {
    ...drawn, zone, things: [melt.group, ...(put?.things ?? []), ...(after ? [after.group] : [])], draw(dt) { passes(dt); melt.draw(dt); put?.draw(); },
    shows(name, how) { if (name !== 'foundry.tap') return false; tap(how === 'on'); return true; },
    // (the melt's lamps are the first of its list)
    burns(tint) { GLOWS.forEach((g, i) => { const h = heat(g.u), k = g.power * light(h), [r, y, b] = colour(h); tint(i, r * k, y * k, b * k); }); const f = 14 + 34 * light(heat(0)); /* (and the furnace's mouth, right after them) */ tint(GLOWS.length, f, f * .42, f * .13); },
    begin(game) {
      const burnt = scorches(game); let on: Bed | null = null;
      return { tick: burnt.tick, draw(dt) { if (!on) { const to = Sounds.now?.audio.into('ambience'); if (!to) return; on = bed(to.ctx, to.to); } on.tick(dt, game.cam.eye, game.cam.look.yaw); }, stop() { on?.stop(); on = null; } };
    },
    end: () => { melt.end(); after?.end(); },
  };
}
