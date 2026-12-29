import type { Asked, Looks } from '../../zone/city/district';
import { streetLook } from '../../zone/rooms/street/look';
import { levers } from './potters-shade-balance';
import { Balance, hourAt, pivot, potter } from './potters-shade-hours';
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
          const p = hero.pos;
          if (Math.abs(p.x - potter.x) > 14 || Math.abs(p.z - potter.z) > 14 || Math.abs(p.y - potter.y) > 9) {
            if (close) scale.reset();
            close = false;
            return;
          }
          const hour = hourAt(hero);
          if (hour === undefined) {
            if (close) scale.reset();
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
