// Nothing is to be done in the lampless lane but its story, which brings its own people (src/one/stories/lampless-lane).
import type { Ground } from '../../zone/grounds';
import { card } from './card';

export const zone: Ground = { id: card.id, name: card.name, levels: [12, 13], spots: card.spots, camps: [], rares: [], jobs: [] };
