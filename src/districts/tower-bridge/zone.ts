// What there is to do on the lamp bridge: a lamp to carry over, a view down the gorge, and what hangs behind the winch.
import { workOf, type Ground } from '../../zone/grounds';
import { mark } from '../ring-foot/where';
import { card } from './card';
import { MOTHS } from './moths';
import { people } from './people';
import { BAY } from './where';

const by = (id: string) => people.stands.find((p) => p.id === id)!.at, west = card.spots.gorge!.facing;
/** how far the contract was when it told last: the moths come only when she has just been given her lamp */ let had = 0;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [4, 6], spots: card.spots, people, camps: [], rares: [], jobs: [workOf('tower-bridge.lamp', 'One for the bridge', 'Bring the widow\'s lamp to her post', { kind: 'bring', take: { at: /* before her counter */ mark(BAY, .35, -21.5, 90).at, word: 'Take the lamp' }, give: { at: by('reads-names'), word: 'Give her the lamp' }, to: 'Bring it to the bridge\'s western end', tells: (have) => { MOTHS.is?.tells(have, have === 2 && had === 1); had = have; } })],
  finds: { views: [{ id: 'gorge', name: 'The gorge from the lamp bridge', on: card.spots.gorge!, from: west - .8, to: west + .8, shows: 60, down: .3 }], hidden: [{ id: 'by-the-winch', look: 'bundle', on: mark(BAY, 1.9, -52.2, 90), holds: { pockets: 8 } }] },
};
