// What the way to the freight yard looks like: shapes.ts, and the low houses round it.
import { behind } from '../../look/towers/behind';
import type { Extra } from '../../../pages/one/types';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { FLOWER, IronFlower } from './iron-flower';
import { ColdShift, fittings, onShift } from './shift';
import towers from './towers.bin?url';
import list from './towers.json';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64;
export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [{ prints: _, ...drawn }, homes] = await Promise.all([shapesOf(card.id, { phone }), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]);
  const flower = (FLOWER.is = new IronFlower(phone));
  const shift = new ColdShift();
  let work: Extra | undefined;
  return {
    ...drawn, look: { ...drawn.look, movers: fittings(shift) }, things: [...homes, flower.group], zone,
    draw: (dt) => { flower.draw(dt); },
    begin(game) { work?.stop(); return work = onShift(shift, game, flower.begin(game)); },
    burns: (tint) => { const k = 60 + 420 * flower.light; tint(0, k, k * .55, k * .22); },
    end() { work?.stop(); work = undefined; flower.end(); if (FLOWER.is === flower) FLOWER.is = null; },
  };
};
