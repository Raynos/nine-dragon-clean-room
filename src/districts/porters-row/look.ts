// Porters' Row as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts.
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { above } from '../west-market/above';
import { candlesOn } from '../west-market/candles';
import { hands } from '../west-market/hands';
import { shine } from '../west-market/shine';
import { card } from './card';
import { HANDS, STALLS } from './dressing';
import { PLAN, TOWERS } from './plan';
import { zone } from './zone';

export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints, ...drawn } = await shapesOf(card.id, { phone }), high = await above(18.6, TOWERS, "Porters' Row"), put = await hands(HANDS);
  return { ...drawn, look: { ...drawn.look, damp: shine(drawn.lamps ?? [], phone) }, things: [...streetThings(PLAN, prints), ...high, ...put], candles: candlesOn(STALLS, phone), zone };
}
