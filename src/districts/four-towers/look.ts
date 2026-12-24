// The Four Towers as the city calls them when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { tableLamp } from '../../life/table-look';
import { card } from './card';
import { dances } from './evening';
import { Ball, TONIGHT } from './guests';
import { hoist } from '../mill-roofs/hoist';
import { lifts } from './lift';
import { things } from './things';
import { BEADS, zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => { const [{ prints: _, ...drawn }, put] = await Promise.all([shapesOf(card.id, { phone }), things()]), ball = (TONIGHT.ball = new Ball(phone)), { goods, house } = lifts(), up = hoist();
  return { ...drawn, look: { ...drawn.look, movers: [...ball.trays, ...goods.doors, ...house.doors] }, things: put, lamps: [...drawn.lamps, tableLamp(BEADS.spot)], zone,
    shows: (name) => goods.shows(name) || house.shows(name) || up.shows(name),
    begin: (game) => { const guests = dances(game, ball, phone), all = [guests, goods.begin(game, guests.there), house.begin(game), up.begin(game)]; return { tick(dt) { for (const x of all) x.tick?.(dt); }, draw(dt) { for (const x of all) x.draw?.(dt); }, sleeps(yes) { for (const x of all) x.sleeps?.(yes); }, stop() { for (const x of all) x.stop(); } }; } };
};
