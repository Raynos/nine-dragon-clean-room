// The public stair up the gorge as a place of its own in his save. Nobody fights here: it is a way, with a view.
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const S = card.spots;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [8, 13], camps: [], rares: [], jobs: [], spots: S, people,
  finds: { views: [{ id: 'gorge', name: 'Down the gorge, from the stair over the coffin makers', on: S.view!, from: .6, to: 2.5, shows: 120, down: .15 }], hidden: [{ id: 'crates', look: 'satchel', on: S['find 1']!, holds: { pockets: 8 } }] },
};
