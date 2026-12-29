import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

export const zone: Ground = {
  id: card.id, name: card.name, levels: [19, 20], spots: card.spots,
  camps: [], rares: [], jobs: [], people,
};
