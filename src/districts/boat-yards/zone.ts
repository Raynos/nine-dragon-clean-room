// What there is to do on the boat builders' bank: a gang that carries the timber off, tar to bring to the hull and supper to the crane; two views, three finds, one of them on top of the crane.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const TIMBER = 'boat-yards.timber', M = card.spots.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: 0 });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], spots: card.spots, people, keepers: ['tea'], quiet: [card.spots.tea!.at],
  finds: {
    views: [{ id: 'crane', name: 'Down the whole river', on: card.spots.top!, from: -.5, to: .5, shows: 120, down: .25 }, { id: 'bridge', name: 'The boats from above', on: card.spots.bridge!, from: -.6, to: .6, shows: 60, down: .3 }],
    hidden: [{ id: 'gorge', look: 'satchel', on: card.spots['find 1']!, holds: { pockets: 6 } }, { id: 'steps', look: 'bundle', on: card.spots['find 2']!, holds: { pockets: 6 } }, { id: 'crane', look: 'suitcase', on: card.spots['find 3']!, holds: { pockets: 9 } }],
  },
  camps: [{ id: TIMBER, name: 'Timber thieves', level: 8, respawn: 75, mark: M, box: { min: { x: M.x - 6, y: M.y - 1.5, z: M.z - 5.4 }, max: { x: M.x + 6, y: M.y + 2.5, z: M.z + 6 } }, bands: [
    [man('hookman', -1.6, -.8), man('docker', 1.7, .3), man('docker', .1, 2.2)],
    [man('spear', 0, .4), man('hookman', -2, 1.4), man('docker', 1.8, -.8)],
  ] }],
  jobs: [
    { id: TIMBER, name: 'That was to be a boat', text: 'Beat the men who take the timber', of: 3, counts: (f) => f.den === TIMBER, at: M },
    workOf('boat-yards.tar', 'Before it goes hard', 'Bring the tar to the shipwright', { kind: 'bring', take: { at: by('tar'), word: 'Take the tar' }, give: { at: by('builder'), word: 'Give her the tar' }, to: 'She is at the hull' }),
    workOf('boat-yards.supper', 'He can\'t come down', 'Bring fish to the crane hand', { kind: 'bring', take: { /* (before her counter) */ at: { ...by('fish-1'), z: by('fish-1').z + 2.4 }, word: 'Take the fish' }, give: { at: by('crane-hand'), word: 'Give him the fish' }, to: 'He is at the foot of the crane' }),
  ],
};
