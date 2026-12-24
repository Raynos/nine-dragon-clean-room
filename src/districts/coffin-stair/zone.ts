// The stair between Kitchen Line, The Well and Coffin Row as a place of its own in his save. Nobody fights here: it is a way, and people live on it. The kitchens' supper goes down to the night crews in a
// basket, and whoever wants to can be there before it.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { HOIST, LOW, on, people, TOP } from './homes';
import type { V3 } from '../../look/parts/shape';

const at = ([x, y, z]: V3) => ({ x, y, z }), S = card.spots;
export const zone: Ground = {
  id: 'coffin-stair', name: 'Coffin Row', levels: [7, 9], camps: [], rares: [], spots: S, people,
  finds: { views: [], hidden: [{ id: 'crates', look: 'bundle', on: S['find 1']!, holds: { pockets: 7 } }, { id: 'pots', look: 'satchel', on: S['find 2']!, holds: { pockets: 8 } }] },
  jobs: [workOf('coffin-stair.basket', 'Down before the basket', 'Be at the foot of the stairs before the supper basket', { kind: 'run', word: 'Race the basket down', secs: 45, through: [at(on(TOP, HOIST.a, 1.9, .05)), at(on(LOW, HOIST.a, 1.3, .05))] })],
};
