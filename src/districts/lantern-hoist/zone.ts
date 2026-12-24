// What there is on the bridge and at the hoist: a place of peace, with two views and one find.
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const S = card.spots;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots: S, people, rares: [], camps: [], jobs: [], quiet: [S.rise!.at, S.lift!.at],
  finds: { views: [{ id: 'gorge', name: 'Between the tower and the rock', on: S.look!, from: -1.2, to: .5, shows: 90, down: .3 }, { id: 'boards', name: 'From the lanterns to the fire', on: S.sill!, from: -2.3, to: -.8, shows: 90, down: .5 }], hidden: [{ id: 'platform', look: 'suitcase', on: S['find 1']!, holds: { pockets: 16 } }] },
};
