// What there is in the tower's east gate: Mak, once he is there (src/zone/open/mak.ts).
import type { Ground } from '../../zone/grounds';
import { card } from './card';

export const zone: Ground = { id: card.id, name: card.name, levels: [16, 18], spots: card.spots, rares: [], camps: [], jobs: [], quiet: [], finds: { views: [], hidden: [] } };
