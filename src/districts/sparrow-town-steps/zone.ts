// The stairwell in his save: a way, and nothing else.
import type { Ground } from '../../zone/grounds';
import { card } from './card';

export const zone: Ground = { id: card.id, name: card.name, levels: [13, 15], camps: [], rares: [], jobs: [], spots: {} };
