import type { Asked, Looks } from '../../zone/city/district';
import { streetLook } from '../../zone/rooms/street/look';
import { levers } from './potters-shade-balance';
import { afterHours, Balance, hourAt, pivot, potter } from './potters-shade-hours';
import { watch } from './potters-shade-watch';
import { houses } from './shapes';
import { zone } from './zone';

const shops = streetLook(zone, houses);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const street = await shops(o), scale = new Balance();
  return { ...street,
    look: { ...street.look!, movers: [...street.look?.movers ?? [], ...levers(scale)] },
    begin(game) {
      let close = false, retired = false;
      const child = watch(game);
      const { hero } = game;
      return {
        tick(dt) {
          if (retired) return;
          const p = hero.pos, hour = hourAt(hero);
          if (hour === undefined || Math.abs(p.x - potter.x) > 14 || Math.abs(p.z - potter.z) > 14 || Math.abs(p.y - potter.y) > 9) {
            // Visible from the high ramp before the spring is in reach.
            const closed = hour !== undefined && afterHours(hour);
            if (close || scale.shut !== +closed) scale.reset(closed);
            close = false;
            return;
          }
          close = true;
          if (scale.step(dt, p, hero.grounded && !hero.dead, hour)) {
            child.answer();
            game.sound('lever', pivot);
          }
        },
        stop() { retired = true; scale.reset(); child.stop(); },
      };
    },
  };
}
