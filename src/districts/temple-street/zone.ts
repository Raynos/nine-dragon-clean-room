// What there is to fight, to take on, to buy and to find in Temple Street. Grave robbers wait in the open bay at the paper burner: the leaf at the beater's and what
// is buried with the dead is worth more than a toll. Work is given near the burial door, and the gold beater's table buys and sells.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { TURN, toCity } from './where';

const ROBBERS = 'temple-street.robbers', { spots } = card, from = (f: Foe): boolean => f.den === ROBBERS;
/** the bay between the coil maker's and the paper folder's: 10 m deep, its ends 4 m from both shops. They look north, to where he comes from */
const BAY = { q: [-8.4, 3], s: [27.6, 36.2] } as const, man = (id: string, q: number, s: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: toCity(q, 0.05, s), facing: ((TURN + 180) * Math.PI) / 180 });
const ends = BAY.q.flatMap((q) => BAY.s.map((s) => toCity(q, 0, s))), of = (f: (...n: number[]) => number, k: 'x' | 'z'): number => f(...ends.map((p) => p[k]));

export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], board: spots.contract!.at, spots,
  // behind the paper burner, where nobody looks who only fights in front of it
  finds: { views: [], hidden: [{ id: 'burner', look: 'satchel', on: spots['find 1']!, holds: { pockets: 9 } }] },
  camps: [{ id: ROBBERS, name: 'Grave robbers', level: 9, respawn: 60, mark: toCity(-3, 0.05, 32), box: { min: { x: of(Math.min, 'x'), y: 109, z: of(Math.min, 'z') }, max: { x: of(Math.max, 'x'), y: 113, z: of(Math.max, 'z') } }, bands: [
    [man('docker', -2.8, 30.6), man('spear', -5, 32.4), man('knives', -1.6, 33.2)],
    [man('tollgun', -5.2, 33.6), man('spear', -2, 31), man('docker', -4.2, 30.8), man('knives', -2.6, 33.4)],
  ] }],
  jobs: [
    { id: 'temple-street.graves', name: 'Leave them their gold', text: 'Beat the grave robbers', of: 3, counts: from, at: toCity(-3, 0.05, 32) },
    { id: 'temple-street.seven', name: 'A quiet night', text: 'Beat them and those who come after', of: 7, counts: from, at: toCity(-3, 0.05, 32) },
  ],
};
