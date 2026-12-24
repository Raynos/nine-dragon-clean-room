// What there is to do on the floating market.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { DECK, FLATS, Y, onFlat } from './where';

const S = card.spots, who = (id: string) => people.stands.find((p) => p.id === id)!.at, on = (x: number, z: number, y = DECK) => ({ x, y: y + .05, z });
/** a step before the wares of that boat, where he can stand */ const boat = (id: string) => { const f = FLATS.find((q) => q[0] === id)!; return on(...onFlat(f, .3, -f[7] * (f[3] / 2 - 1.3))); };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], camps: [], spots: S, people, board: on(-22.6, -76.2, Y),
  talkers: [{ id: 'ferryman', at: who('ferryman'), word: 'Talk to the ferryman', says: ['Stand on it and it goes. Wait here and it comes back.', 'The crossing is free. So is falling in, and more people choose that.', 'Nineteen years on this rope. I have been to the other end and back.'] }],
  jobs: [
    workOf('floating-market.eels', 'Before they get out', 'Carry a basket of eels to the kitchen boat', { kind: 'bring', take: { at: boat('way-1'), word: 'Take the eels' }, give: { at: who('cook'), word: 'Hand over the eels' }, to: 'Over the planks to the kitchen boat', secs: 40 }),
    workOf('floating-market.pole', 'Somebody has the pole', 'Ask on the boats for the ferryman\'s pole', { kind: 'find', at: ['canal-3', 'east', 'hall-2', 'tower-2'].map(boat), word: 'Ask about the pole', no: 'I have my own. Look at it, does it look borrowed?' }),
    workOf('floating-market.planks', 'Dry feet', 'Run over the planks from quay to quay', { kind: 'run', word: 'Start running', secs: 14, through: [on(-7.8, -78.2, Y), on(-7.8, -86), on(-7.8, -94.1), on(-14.3, -94.1), on(-14.3, -101), on(-14.3, -106.4, Y)] }),
  ],
  finds: {
    views: [{ id: 'door', name: 'Down the canal', on: S.door!, from: Math.PI / 2 - .6, to: Math.PI / 2 + .6, shows: 60, down: .1 }],
    hidden: [{ id: 'corner', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'nets', look: 'bundle', on: S['find 2']!, holds: { pockets: 9 } }],
  },
};
