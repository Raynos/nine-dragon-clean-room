// What the gold street looks like: out of its plan (../quarter.ts, ../quarter-look.ts), with the homes beside the public stair.
import { behind } from '../../look/towers/behind';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { QUARTER } from './plan';
import { edge } from './shapes';
import towers from './towers.bin?url';
import list from './towers.json';
import { zone } from './zone';

/** the city's hour (src/zone/city/open.ts) */ const CLOCK = 18.64, street = lookOf(card.id, QUARTER, edge, zone);
export const load = async (o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> => {
  const [all, homes] = await Promise.all([street(o), behind(towers, list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, CLOCK, 1.6)]);
  return { ...all, things: [...(all.things ?? []), ...homes] };
};
