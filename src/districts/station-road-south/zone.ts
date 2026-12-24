// The street south of Station Road as a place of its own in his save. Nobody fights here: it is a way, with shops and a view.
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { EDGE, on } from './plan';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
/** along the pinwheels (pinwheels.ts), a step beside the railing */
const along = [56, 44, 32, 20, 8].map((m) => { const [x, y, z] = on(m, EDGE + 1.3, .05).at; return { x, y, z }; }), spot = (m: number, across: number, turn: number) => { const { at: [x, y, z], turn: to } = on(m, across, across > 3.7 ? .15 : .05); return { at: { x, y, z }, facing: (to + turn) * Math.PI / 180 }; };
export const zone: Ground = { id: 'station-road-south', name: 'Station Road', levels: [1, 3], camps: [], rares: [], jobs: [
    workOf('station-road-south.box', 'Somebody is still at work', 'Bring the supper box to who waits', { kind: 'bring', take: { at: by('talks-2'), word: 'Take the supper box' }, give: { at: by('waits'), word: 'Hand over the box' }, to: 'Along the street, to who waits' }),
    // (nobody buys a pinwheel that stands still)
    workOf('station-road-south.wind', 'No wind tonight', 'Run along the pinwheels, so that they turn', { kind: 'run', word: 'Start running', through: along, secs: 13 }),
  ], spots: {},
  // the sea from the railing; what lies behind the first house, and in the gap between the two
  finds: { views: [{ id: 'sea', name: 'Over the pinwheels', on: card.spots.view!, from: card.spots.view!.facing - .9, to: card.spots.view!.facing + .9, shows: 90, down: .2 }], hidden: [{ id: 'behind-first', look: 'satchel', on: spot(8, 13.6, 0), holds: { pockets: 4 } }, { id: 'between', look: 'parcels', on: spot(37.5, 14.4, 0), holds: { pockets: 5 } }] },
};
