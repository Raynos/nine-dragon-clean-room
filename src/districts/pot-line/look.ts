// What the pot line looks like: what stands still out of the worker, and the train with the light over its pots (train.ts).
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { train } from './train';
import { zone } from './zone';

const stands = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Asked = { phone: false }): Promise<Looks> {
  const made = await stands(o), { lamp, movers, begin } = train(), lamps = made.lamps ?? [];
  return { ...made, look: { ...made.look!, movers: [...made.look?.movers ?? [], ...movers] }, lamps: [...lamps, lamp], carries(hands) { made.carries?.(hands); hands.carry(lamps.length, ...lamp.at); }, begin: async (game) => begin(game) };
}
