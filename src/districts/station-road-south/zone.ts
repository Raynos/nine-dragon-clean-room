// The street south of Station Road as a place of its own in his save. Nobody fights here: it is a way, with shops and a view.
import { workOf, type Ground } from '../../zone/grounds';
import { people } from './people';

/** whoever stands there under that name (people.ts) */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = { id: 'station-road-south', name: 'Station Road', levels: [1, 3], camps: [], rares: [], jobs: [
    workOf('station-road-south.box', 'Somebody is still at work', 'Bring the supper box to who waits', { kind: 'bring', take: { at: by('talks-2'), word: 'Take the supper box' }, give: { at: by('waits'), word: 'Hand over the box' }, to: 'Along the street, to who waits' }),
  ], spots: {} };
