// What there is to find in the Drowned Market, and where three cards are played. The places are the spots of card.ts (`find 1` and so on).
import type { Gambling } from '../../life/table-look';
import type { Finds } from '../../zone/finds';
import { card } from './card';
import { facing, round, toCity } from './where';

export const finds: Finds = {
  views: [],
  // under the foot of the stair, in the water, where one comes down and has it behind him
  hidden: [{ id: 'stair', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 6 } }],
};
/** in the blind yard across the ring from the bridge, dry under its net: the open side, its +x, is to the street */
const YARD = -95.6, [x, z] = round(YARD, 35.2);
export const CARDS: Gambling = { spot: { id: 'yard cards', at: toCity(x, 38.83, z), turn: facing(YARD + 180) - Math.PI / 2, hangs: 3.3 }, game: 'cards', name: 'Three cards', word: 'Sit down and play cards', hat: 'opera-hat' };
