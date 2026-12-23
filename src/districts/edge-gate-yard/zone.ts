// Nothing is to be done in the freight yard but its story, which brings its own people (src/one/stories/edge-gate-yard).
import type { Ground } from '../../zone/grounds';
import { card } from './card';

export const zone: Ground = { id: card.id, name: card.name, levels: [15, 17], spots: card.spots, camps: [], rares: [], jobs: [] };
