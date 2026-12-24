// What there is to do in the meadow: white paint for the boat's name, and the question where its second oar is. Two places to sit, one view and two finds. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { byBoat } from './plan';
import { BENCH, BOAT, Y } from './where';

const by = (id: string) => people.stands.find((p) => p.id === id)!.at, { lights } = card.spots, RAD = Math.PI / 180, [bx, bz] = byBoat(.9, 0);
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], camps: [], rares: [], spots: card.spots, people,
  finds: {
    views: [{ id: 'lights', name: 'The lights of the dam', on: lights!, from: lights!.facing - .9, to: lights!.facing + .9, shows: 120, down: .1 }],
    hidden: [{ id: 'bamboo', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 6 } }, { id: 'hedge', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 5 } }],
  },
  // (the bench, and the boat itself: it has been waiting for somebody to get in for eleven years)
  seats: [{ id: 'meadow bench', at: { x: BENCH[0], y: Y + .02, z: BENCH[1] }, facing: BENCH[2] * RAD, up: .46, word: 'Sit down' }, { id: 'meadow boat', at: { x: bx, y: Y + .27, z: bz }, facing: BOAT[2] * RAD, up: .3, word: 'Sit in the boat' }],
  jobs: [
    workOf('dam-meadow.paint', 'A name for the boat', 'Bring Old Kwan the white paint', { kind: 'bring', take: { at: by('paint'), word: 'Take the paint' }, give: { at: by('boat'), word: 'Give him the paint' }, to: 'Old Kwan is at his boat, over the water' }),
    workOf('dam-meadow.oar', 'The second oar', 'Ask who has the second oar', { kind: 'find', at: ['hangs', 'rail-1', 'north'].map(by), word: 'Ask for the oar', no: 'An oar? Up here? Ask further on.' }),
  ],
};
