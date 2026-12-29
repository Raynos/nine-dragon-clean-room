import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { fan, gauge, needle, spool } from './bench';
import { card } from './card';
import { bench, install, Shaft } from './where';
import { zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const { prints: _, ...drawing } = await shapesOf(card.id, { phone });
  const shaft = new Shaft(), { x, y, z } = bench;
  return {
    ...drawing, zone,
    look: { ...drawing.look, movers: [
      { shape: spool(phone), at(_, m) { m.makeRotationX(shaft.turns * Math.PI * 2).setPosition(x, y + 1.17, z); } },
      { shape: needle(), at(_, m) { m.makeRotationX(shaft.turns * Math.PI * 2).setPosition(x + gauge[0], y + gauge[1], z + gauge[2]); } },
      { shape: fan(), at(_, m) { m.makeRotationX(shaft.fan * Math.PI * 2).setPosition(x + .12, y + 1.283, z - .431); } },
    ] },
    begin(game) { return { stop: install(game.hero, shaft) }; },
    draw(dt, eye) {
      if (Math.abs(eye.y - y) < 20 && Math.abs(eye.x - x) < 24 && Math.abs(eye.z - z) < 24) shaft.show(dt);
    },
  };
};
