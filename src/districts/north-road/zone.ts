// What there is to do on the north road's first piece: soup to be carried before it is cold, a bowl to be brought back, a question for those who carry; a view, three finds. Nobody fights here: the gang waits on the dam.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { put, Y } from './road';
import { M, SOUP } from './where';

const by = (id: string) => people.stands.find((p) => p.id === id)!.at, at = (along: number, across: number) => { const [x, z] = put(M, along, across); return { x, y: Y + .05, z }; };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], camps: [], rares: [], spots: card.spots, people, keepers: ['noodles'], quiet: [card.spots.noodles!.at],
  finds: {
    views: [{ id: 'gorge', name: 'The gorge from the north road', on: card.spots.view!, from: card.spots.view!.facing - .9, to: card.spots.view!.facing + .9, shows: 90, down: .15 }],
    hidden: [{ id: 'by-the-wall', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 4 } }, { id: 'by-the-rail', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 4 } }, { id: 'before-the-dam', look: 'suitcase', on: card.spots['find 3']!, holds: { pockets: 6 } }],
  },
  jobs: [
    workOf('north-road.hot', 'Before it is warm', 'Run from the soup to the dam', { kind: 'run', word: 'Start running', secs: 36, through: [at(SOUP + 5, 0), at(60, 0), at(84, .5), at(106, 0), at(128, 0), at(150, 0)] }),
    workOf('north-road.bowl', 'The bowl comes back', 'Bring Auntie Bik her empty bowl', { kind: 'bring', take: { at: by('waits-bowl'), word: 'Take the bowl' }, give: { at: by('counts'), word: 'Give her the bowl' }, to: 'She counts them by Kitchen Line' }),
    workOf('north-road.spilt', 'Somebody spilt it', 'Ask who slipped on the soup', { kind: 'find', at: ['rail-1', 'rests', 'bench-2'].map(by), word: 'Ask about the soup', no: 'Not I. I walk round it.' }),
  ],
};
