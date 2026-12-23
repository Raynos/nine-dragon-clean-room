// The eastern end of Goodnight Bridge as a place of its own in his save. Nobody fights here: it is a way, and a view.
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

export const zone: Ground = { id: card.id, name: card.name, levels: [19, 20], camps: [], rares: [], jobs: [], people, spots: { ...card.spots } };
