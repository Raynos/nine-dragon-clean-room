// What there is to do in The Well's first street, until somebody fights here: two things to find, a place to look from, a bowl at the counter.
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { RAD } from './where';

const on = (name: string) => ({ on: card.spots[name]! });
export const zone: Ground = {
  id: 'the-well', name: 'The Well', levels: [4, 6], spots: card.spots, keepers: ['noodles'], camps: [], jobs: [], rares: [],
  finds: {
    views: [{ id: 'rail', name: 'Over the edge', ...on('view'), from: (-28 + 110) * RAD, to: (-28 + 250) * RAD, shows: 60, down: 0.35 }],
    // behind the chandler's house, where nobody but he goes; and what a basket has brought up to the terrace
    hidden: [{ id: 'behind-chandler', look: 'kitbag', paint: 'olive', ...on('find 1'), holds: { pockets: 5 } }, { id: 'terrace', look: 'parcels', ...on('find 2'), holds: { base: 'step-boots', grade: 2 } }],
  },
};
