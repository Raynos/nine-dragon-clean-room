// Her street as a place of its own in his save. Nobody fights here: her people don't, as long as one plays.
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { people } from './people';

export const zone: Ground = { id: card.id, name: card.name, levels: [7, 9], camps: [], rares: [], jobs: [], finds, people, spots: { ...card.spots } };
