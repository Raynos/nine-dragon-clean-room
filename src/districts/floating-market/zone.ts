// What there is to do on the floating market.
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const S = card.spots;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], camps: [], jobs: [], spots: S, people,
  finds: {
    views: [{ id: 'door', name: 'Down the canal', on: S.door!, from: Math.PI / 2 - .6, to: Math.PI / 2 + .6, shows: 60, down: .1 }],
    hidden: [{ id: 'corner', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'nets', look: 'bundle', on: S['find 2']!, holds: { pockets: 9 } }],
  },
};
