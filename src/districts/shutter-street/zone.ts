// What there is to do in the street of shut stalls: the first gang a newcomer can meet, a minute from where he began. They hang locks of their own on other people's shutters and sell the keys.
// The square itself stays without a gang; from here to it are 55 m, and they turn round long before.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { WEST, EAST } from './plan';
import { people } from './people';

const LOCKS = 'shutter-street.locks', M = card.spots.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
/** they look to where he comes from */
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [1, 3], rares: [], spots: card.spots, beside: ['lantern-terrace.coats', 'lantern-terrace.tea', 'lantern-terrace.coat'],
  finds: {
    views: [{ id: 'keys', name: 'The keys of the shut stalls', on: card.spots.keys!, from: .3, to: 1.05, shows: 40, down: -.36 }, { id: 'sea', name: 'Where the city ends', on: card.spots.sea!, from: -1, to: 1, shows: 90, down: .15 }, { id: 'roof', name: 'Over the shut stalls', on: card.spots.roof!, from: 2, to: 3.3, shows: 80, down: .3 }],
    hidden: [{ id: 'crates', look: 'bundle', on: card.spots['find 1']!, holds: { pockets: 3 } }, { id: 'bicycle', look: 'satchel', on: card.spots['find 2']!, holds: { pockets: 4 } }, { id: 'roof', look: 'red-chest', on: card.spots['roof-chest']!, holds: { pockets: 6 } }],
  },
  camps: [{ id: LOCKS, name: 'Padlock men', level: 2, respawn: 60, mark: M, box: { min: { x: WEST, y: M.y - 1.5, z: M.z - 9 }, max: { x: EAST, y: M.y + 2.5, z: M.z + 9 } }, bands: [
    [man('cleaver', -1.4, -.6), man('cleaver', 1.5, .2), man('runner', .1, 1.9)],
    [man('runner', -1.6, .3), man('cleaver', 1.2, -.7), man('cleaver', -.1, 1.7)],
  ] }],
  jobs: [
    { id: 'shutter-street.locks', name: 'Whose lock is it?', text: 'Beat the men with the padlocks', of: 3, counts: (f) => f.den === LOCKS, at: M },
    workOf('shutter-street.key', 'The old key', 'Fetch the key to her shutter', { kind: 'bring', take: { at: by('keys'), word: 'Take the key' }, give: { at: by('waits'), word: 'Give her the key' }, to: 'Bring it to her at the passage' }),
  ],
};
