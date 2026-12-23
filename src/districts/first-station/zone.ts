// What there is to do in the First Station: soup at the head of the tables, a counter in the east wall, three things to find and a place to look from.
// Its camp stands beyond the wheels and comes with the nave: until then this is a place of peace.
import type { Finds } from '../../zone/finds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';

const { spots } = card, PI = Math.PI;
export const finds: Finds = {
  // from the front door's threshold down the whole hall, from its east wall round to the bunks
  views: [{ id: 'front-door', name: 'The long table', on: spots.view!, from: PI * 0.86, to: PI * 1.1, shows: 40 }],
  hidden: [
    // between the cable and its pier; behind the rice; and in the corner of the threshold, where nobody goes
    { id: 'cable', look: 'satchel', on: spots['find 1']!, holds: { pockets: 6 } },
    { id: 'rice', look: 'bundle', on: spots['find 2']!, holds: { pockets: 5 } },
    { id: 'threshold', look: 'keepsake-box', on: spots['find 3']!, holds: { pockets: 9 } },
  ],
};
export const zone: Ground = { id: card.id, name: card.name, levels: [10, 12], camps: [], jobs: [], rares: [], spots, finds };
