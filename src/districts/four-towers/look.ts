// The Four Towers as the city calls them when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { tableLamp } from '../../life/table-look';
import { card } from './card';
import { dances } from './evening';
import { Ball } from './guests';
import { Lift } from './lift';
import { things } from './things';
import { BEADS, zone } from './zone';

export const load = async ({ phone }: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => { const [{ prints: _, ...drawn }, put] = await Promise.all([shapesOf(card.id, { phone }), things()]), ball = new Ball(phone), lift = new Lift();
  return { ...drawn, look: { ...drawn.look, movers: [...ball.trays, lift.shutter] }, things: put, lamps: [...drawn.lamps, tableLamp(BEADS.spot)], zone,
    shows: (name) => lift.shows(name),
    begin: (game) => { const guests = dances(game, ball, phone), all = [guests, lift.begin(game, guests.there)]; return { tick(dt) { for (const x of all) x.tick?.(dt); }, draw(dt) { for (const x of all) x.draw?.(dt); }, sleeps(yes) { for (const x of all) x.sleeps?.(yes); }, stop() { for (const x of all) x.stop(); } }; } };
};
