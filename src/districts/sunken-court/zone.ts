// What there is in the sunken court: what somebody left under the last bench. Its story is src/one/stories/new-tower/the-other-uncle.ts.
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { LOW } from './plan';

export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], spots: card.spots, rares: [], camps: [], jobs: [], quiet: [card.spots.foot!.at],
  finds: { views: [], hidden: [{ id: 'under-the-last-bench', look: 'bundle', on: { at: { x: 54.9, y: LOW + .05, z: 156.4 }, facing: 1.2 }, holds: { pockets: 14 } }] },
};
