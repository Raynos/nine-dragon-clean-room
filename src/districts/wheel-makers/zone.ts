// What there is to do in the wheel makers' street. (Not written yet: the gangs are to stand in the count house and on the square, the best find on the topmost drying floor.)
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

export const zone: Ground = { id: card.id, name: card.name, levels: [18, 20], camps: [], rares: [], jobs: [], spots: card.spots, people };
