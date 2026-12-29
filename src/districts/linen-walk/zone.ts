import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { houses } from './rooms';

export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], fixed: true, spots: card.spots, people,
  inside: houses().flatMap(q => q.inside ? [q.inside] : []),
  camps: [], rares: [], jobs: [],
};
