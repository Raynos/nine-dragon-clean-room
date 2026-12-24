// What the chess yard looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and over the board the game itself (play.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { Play, clacks } from './play';
import { edge } from './shapes';
import { zone } from './zone';

const yard = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const l = await yard(o), play = new Play();
  return { ...l, ...(l.look && { look: { ...l.look, movers: [...l.look.movers ?? [], ...play.movers] } }), begin: (game) => clacks(game, play), draw(dt, eye) { l.draw?.(dt, eye); play.puts(dt); } };
}
