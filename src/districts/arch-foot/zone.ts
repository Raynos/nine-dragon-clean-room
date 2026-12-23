// Nothing is to be done in the medicine yard but its story, which brings its own people (src/one/stories/arch-foot).
import type { Ground } from '../../zone/grounds';
import { card } from './card';

export const zone: Ground = { id: card.id, name: card.name, levels: [7, 9], spots: card.spots, camps: [], rares: [], jobs: [] };
