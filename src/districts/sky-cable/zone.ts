// What there is on the sky cable: the ride, and nobody who wants anything of him.
import type { Ground } from '../../zone/grounds';
import { card } from './card';

export const zone: Ground = { id: card.id, name: card.name, levels: [17, 19], rares: [], camps: [], spots: card.spots, jobs: [], finds: { views: [], hidden: [] } };
