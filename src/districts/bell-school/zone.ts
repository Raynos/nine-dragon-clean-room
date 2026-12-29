import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

export const zone: Ground = {
  id: card.id, name: card.name, levels: [4, 6], fixed: true, spots: card.spots, people,
  camps: [], rares: [], jobs: [],
};
