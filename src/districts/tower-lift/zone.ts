// What there is on the way up: the view down into the round hall from the stair's head, and two things somebody hid on the rim inside the tower's foot. No gang: whoever has climbed 300 steps gets his breath.
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { BRIDGE, RAD } from './where';

const S = card.spots;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], rares: [], camps: [], spots: S, jobs: [],
  finds: {
    views: [{ id: 'down', name: 'Down into the round hall', on: S.head!, from: (BRIDGE.deg + 180) * RAD - .6, to: (BRIDGE.deg + 180) * RAD + .6, shows: 60, down: .5 }],
    hidden: [{ id: 'rim', look: 'satchel', on: S['find 1']!, holds: { pockets: 14 } }, { id: 'wall', look: 'bundle', paint: 'grey', on: S['find 2']!, holds: { pockets: 9 } }],
  },
};
