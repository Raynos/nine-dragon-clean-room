// What there is to do on the low road's eastern half: men who say that the net is theirs, and all that falls into it, and whoever walks under it; and one shoe that has to go to its owner.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { TOLL, Y } from './where';

const NET = 'low-road-east.net', S = card.spots, by = (id: string) => people.stands.find((p) => p.id === id)!.at, man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: TOLL.x + x, y: Y + .05, z: TOLL.z + z }, facing: -Math.PI / 2 });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [6, 8], rares: [], spots: S, people, keepers: ['umbrellas', 'shoes', 'hats', 'soup'], quiet: [S.stop!.at],
  finds: { views: [{ id: 'net', name: 'Under the net', on: S.view!, from: -2.3, to: -1, shows: 90, down: .1 }], hidden: [{ id: 'pillar', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'last', look: 'suitcase', on: S['find 2']!, holds: { pockets: 8 } }] },
  camps: [{ id: NET, name: 'Net men', level: 7, respawn: 80, mark: S.toll!.at, box: { min: { x: 47.4, y: Y - 1.5, z: 79.6 }, max: { x: 65, y: Y + 3, z: 91.6 } }, bands: [
    [man('hookman', -1.8, -.6), man('docker', 1.6, .8), man('knives', .2, -2.4)], [man('cleaver', -1.6, 1), man('hookman', 1.7, -1), man('torch', .1, 2.4)],
  ] }],
  jobs: [
    { id: 'low-road-east.net', name: 'What falls is free', text: 'Beat the men under the net', of: 3, counts: (f) => f.den === NET, at: S.toll!.at },
    workOf('low-road-east.shoe', 'The other shoe', 'Bring the man with one shoe his other one', { kind: 'bring', take: { at: by('shoes'), word: 'Take the shoe' }, give: { at: by('one-shoe'), word: 'Give him the shoe' }, to: 'Along the houses, to the man on the bench' }),
  ],
};
