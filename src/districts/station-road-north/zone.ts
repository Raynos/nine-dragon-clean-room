// The street north of Station Road as a place of its own in his save. Nobody fights here: it is a way, with a view, a goods yard and the stair to Tower Road.
import type { Ground } from '../../zone/grounds';
import { Y } from './plan';

export const zone: Ground = {
  id: 'station-road-north', name: 'Station Road', levels: [1, 3], camps: [], rares: [], jobs: [], spots: {},
  finds: { views: [], hidden: [{ id: 'dock', look: 'satchel', on: { at: { x: 143.5, y: Y + .15, z: -52.6 }, facing: -1.2 }, holds: { pockets: 5 } }] },
};
