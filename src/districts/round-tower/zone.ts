// What there is to do on the round tower's upper galleries: oil for the lamplighter, from the first of them up to the last; two views along the plumb line; three finds.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const S = card.spots, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots: S, people, rares: [], camps: [], quiet: [S.rise!.at],
  finds: {
    views: [{ id: 'line', name: 'A hundred metres straight down', on: S.line!, from: 1.6, to: 3.1, shows: 60, down: .2 }, { id: 'down', name: 'The fire at the bottom', on: S.down!, from: 1.3, to: 2.9, shows: 60, down: .6 }],
    hidden: [{ id: 'wire', look: 'satchel', on: S['find 1']!, holds: { pockets: 12 } }, { id: 'bunk', look: 'bundle', on: S['find 2']!, holds: { pockets: 14 } }, { id: 'top', look: 'iron-chest', on: S['find 3']!, holds: { pockets: 22 } }],
  },
  jobs: [workOf('round-tower.oil', 'Always a ring too high', 'Bring the lamplighter his oil', { kind: 'bring', take: { at: by('oil'), word: 'Take the oil' }, give: { at: by('lamplighter'), word: 'Give him the oil' }, to: 'Up the stair to the last gallery' })],
};
