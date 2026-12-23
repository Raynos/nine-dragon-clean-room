// The Four Towers as the city calls them when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { tableLamp } from '../../life/table-look';
import { card } from './card';
import { dances } from './evening';
import { Ball } from './guests';
import { BEADS, zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => { const { prints: _, ...drawn } = await shapesOf(card.id, { phone }), ball = new Ball(phone);
  return { ...drawn, look: { ...drawn.look, movers: ball.trays }, lamps: [...drawn.lamps, tableLamp(BEADS.spot)], zone,
    begin: (game) => dances(game, ball, phone) };
};
