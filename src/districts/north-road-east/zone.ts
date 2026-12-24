// What there is to do on the north road behind the dam: a sack for who gives away the soup; a view, two finds. Nobody fights here.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], camps: [], rares: [], spots: card.spots, people,
  finds: {
    views: [{ id: 'gorge', name: 'The gorge from its eastern side', on: card.spots.view!, from: card.spots.view!.facing - .9, to: card.spots.view!.facing + .9, shows: 90, down: .15 }],
    hidden: [{ id: 'behind-the-dam', look: 'kitbag', on: card.spots['find 1']!, holds: { pockets: 5 } }, { id: 'by-the-rail', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 4 } }],
  },
  jobs: [workOf('north-road-east.onions', 'It needs onions', 'Bring Auntie Sam the onions', { kind: 'bring', take: { at: by('porter'), word: 'Take the onions' }, give: { at: by('gives'), word: 'Give her the onions' }, to: 'She gives away what the others leave' })],
};
