// The way to the freight yard as a place of its own in his save. Nobody fights here: it is a way, and in the yard under the iron stair a founder flings melted iron over everybody's heads (iron-flower.ts).
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { FLOWER } from './iron-flower';
import { GROUND, POT } from './where';
import { PANS, people } from './yard';

const S = card.spots; let had = 0;
export const zone: Ground = {
  id: 'yard-stair', name: 'The Foundry', levels: [9, 11], camps: [], rares: [], spots: S, people,
  finds: { views: [], hidden: [{ id: 'boxes', look: 'bundle', on: S['find 1']!, holds: { pockets: 9 } }, { id: 'buffer', look: 'satchel', on: S['find 2']!, holds: { pockets: 9 } }] },
  jobs: [workOf('yard-stair.pans', 'Old pans, new flowers', 'Bring the founder the old pans', {
    kind: 'bring', take: { at: { x: PANS[0] - .9, y: PANS[1] + .05, z: PANS[2] + .3 }, word: 'Take the old pans' }, give: { at: { x: POT.x + .2, y: GROUND + .05, z: POT.z + 1.2 }, word: 'Throw them in the pot' }, to: 'Down to the yard under the iron stair',
    // (he throws for whoever brought them, and not for a save in which that was long ago)
    tells: (have) => { if (have === 2 && had === 1) FLOWER.is?.clock.feast(); had = have; } })],
};
