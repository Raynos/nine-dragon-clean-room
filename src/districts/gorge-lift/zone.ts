// What there is to do on the dyers' quay: men who take the bales off the lift, a bale for the boat, the round of the unpaid; the view from the landing in the hall, and two finds.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';

const BALES = 'gorge-lift.bales', S = card.spots, M = S.camp!.at, by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [6, 8], rares: [], spots: S, people, keepers: ['noodles'], quiet: [S.noodles!.at, S.lift!.at, S.rise!.at],
  finds: {
    views: [{ id: 'shaft', name: 'All the way down', on: S.sill!, from: -2.4, to: -.7, shows: 90, down: .35 }],
    hidden: [{ id: 'cart', look: 'satchel', on: S['find 1']!, holds: { pockets: 10 } }, { id: 'corner', look: 'bundle', paint: 'red', on: S['find 2']!, holds: { pockets: 7 } }],
  },
  camps: [{ id: BALES, name: 'Bale thieves', level: 7, respawn: 75, mark: M, box: { min: { x: M.x - 4.2, y: M.y - 1, z: M.z - 4.8 }, max: { x: M.x + 4.3, y: M.y + 2.6, z: M.z + 5.6 } }, bands: [[man('docker', -1.8, 0), man('cleaver', 1.4, -1.2), man('knives', .4, 2)], [man('docker', 1.2, .8), man('baton', -1.6, -1.4), man('cleaver', -.8, 2.4)]] }],
  jobs: [
    { id: BALES, name: 'Fell off the lift', text: 'Beat the men who take the bales', of: 3, counts: (f) => f.den === BALES, at: M },
    workOf('gorge-lift.boat', 'The boat won’t wait', 'Carry the red bale to the boatman', { kind: 'bring', take: { at: by('weighs'), word: 'Take the bale' }, give: { at: by('boatman'), word: 'Hand it over' }, to: 'Bring it to the boatman, at the northern end' }),
  ],
};
