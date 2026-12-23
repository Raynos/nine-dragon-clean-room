// Nothing is to be done in the hat street but its story, which brings its own people (src/one/stories/hatless-street).
import type { Ground } from '../../zone/grounds';
import { card } from './card';

export const zone: Ground = { id: card.id, name: card.name, levels: [18, 19], spots: card.spots, camps: [], rares: [], jobs: [] };
