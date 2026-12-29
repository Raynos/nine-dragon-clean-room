import type { Ground } from '../../zone/grounds';
import { activities } from '../../zone/rooms/street/actions';
import { card } from './card';
import { people } from './people';
import { houses } from './rooms';
import { book } from './tasks';

export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], fixed: true, spots: card.spots, people,
  inside: activities(houses(), book),
  camps: [], rares: [], jobs: [],
};
