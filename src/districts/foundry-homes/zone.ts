// What there is to do where the Foundry's workers live: no gang, for whoever comes off the shift wants to sleep. A bowl for the man at the gate, a shirt nobody owns, a round of the yard before the soup is cold.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

const S = card.spots, by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (x: number, z: number) => ({ x, y: Y + .05, z });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], rares: [], camps: [], spots: S, people, keepers: ['tea'], quiet: [S.rise!.at, S.tea!.at], board: at(-162.6, 145.6),
  finds: { views: [{ id: 'up', name: 'The sky over the canteen', on: S.view!, from: 2.5, to: 3.6, shows: 60, down: -.3 }], hidden: [{ id: 'lines', look: 'bundle', on: S['find 1']!, holds: { pockets: 10 } }, { id: 'gate', look: 'satchel', on: S['find 2']!, holds: { pockets: 12 } }, { id: 'lane', look: 'suitcase', on: S['find 3']!, holds: { pockets: 9 } }] },
  jobs: [
    workOf('foundry-homes.bowl', 'He can smell it from there', 'Bring the gateman his soup', { kind: 'bring', /* (from the cook: at the counter one eats) */ take: { at: by('cooks'), word: 'Take the bowl' }, give: { at: by('guards'), word: 'Give him the bowl' }, to: 'Down the lane and over the square, to the man at the iron gate' }),
    workOf('foundry-homes.shirt', 'Nobody\'s shirt', 'Ask whose shirt is on the line', { kind: 'find', at: ['washes', 'eats-2', 'warms-1', 'cards-1'].map(by), word: 'Ask about the shirt', no: 'Not mine. Mine has more holes.' }),
    workOf('foundry-homes.round', 'Before the soup is cold', 'Run from the gate to the tables', { kind: 'run', word: 'Start running', secs: 24, through: [at(-130.6, 165), at(-130.8, 161), at(-138, 158.4), at(-146, 156.9), at(-157, 157.2), at(-169.6, 156.8), at(-170, 148), at(-165, 141.6), at(-164.6, 132)] }),
  ],
};
