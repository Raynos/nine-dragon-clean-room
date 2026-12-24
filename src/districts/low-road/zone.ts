// What there is to do on the low road's western half: men who blow out every borrowed light and sell the dark back, and one lantern that has to go home by the other end.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { CAMP, Y } from './where';

const WICK = 'low-road.wick', S = card.spots, by = (id: string) => people.stands.find((p) => p.id === id)!.at, man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: CAMP.x + x, y: Y + .05, z: CAMP.z + z }, facing: Math.PI });
/** nobody works for nothing: both contracts were given and paid for in a walk by keys (tools/walks/low-road.mjs). False takes them off the board */ const PAYS: boolean = true;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [6, 8], rares: [], spots: S, people, keepers: ['wicks', 'soup', 'boots', 'batteries'], quiet: [S.stop!.at],
  finds: { views: [{ id: 'wall', name: 'The tower\'s foot', on: S.view!, from: .9, to: 2.8, shows: 90, down: -.5 }], hidden: [{ id: 'pillar', look: 'satchel', on: S['find 1']!, holds: { pockets: 6 } }, { id: 'last', look: 'suitcase', on: S['find 2']!, holds: { pockets: 8 } }] },
  camps: [{ id: WICK, name: 'Wick men', level: 7, respawn: 80, mark: S.camp!.at, box: { min: { x: 14.6, y: Y - 1.5, z: 57 }, max: { x: 28, y: Y + 3, z: 71 } }, bands: [
    [man('torch', -1.8, -1), man('docker', 1.7, .4), man('knives', 0, 2.2)], [man('knives', -1.7, 1), man('torch', 1.8, -.9), man('cleaver', .1, 2.3)],
  ] }],
  jobs: !PAYS ? [] : [
    { id: 'low-road.wick', name: 'Leave the light on', text: 'Beat the men who blow out the lanterns', of: 3, counts: (f) => f.den === WICK, at: S.camp!.at },
    workOf('low-road.lantern', 'A light goes home', 'Hang the lantern back at the other end', { kind: 'bring', take: { at: by('lends'), word: 'Take a lantern' }, give: { at: by('takes-back'), word: 'Give the lantern back' }, to: 'Round the tower\'s foot, to the rack at the road\'s other end' }),
  ],
};
