// The street north of Station Road as a place of its own in his save. Nobody fights here: it is a way, with a view, a goods yard and the stair to Tower Road.
import { workOf, type Ground } from '../../zone/grounds';
import { people } from './people';
import { Y } from './plan';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  id: 'station-road-north', name: 'Station Road', levels: [1, 3], camps: [], rares: [], jobs: [
    workOf('station-road-north.parcel', 'One parcel too many', 'Bring the parcel to the stair', { kind: 'bring', take: { at: by('porter'), word: 'Take the parcel' }, give: { at: by('stair-foot'), word: 'Hand it over' }, to: 'To the stair up to Tower Road' }),
    workOf('station-road-north.glove', 'One glove', 'Ask who has lost a glove', { kind: 'find', at: ['looks-out', 'bench-1', 'bench-2'].map(by), word: 'Show the glove', no: 'I have both of mine.' }),
  ], spots: {},
  finds: { views: [], hidden: [{ id: 'dock', look: 'satchel', on: { at: { x: 143.5, y: Y + .15, z: -52.6 }, facing: -1.2 }, holds: { pockets: 5 } }] },
};
