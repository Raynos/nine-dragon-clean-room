// What there is to fight, to take on, to buy and to find in Temple Street. Grave robbers wait in the open bay at the paper burner: the leaf at the beater's and what
// is buried with the dead is worth more than a toll. Others take the new coffins from the joiner's, at the south end; and north, on the shelf, a company patrol tears down
// every paper that has a name on it. Work is given near the burial door, and the gold beater's table buys and sells.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import type { Camp, Ground } from '../../zone/grounds';
import { card } from './card';
import { TURN, toCity } from './where';

const RAD = Math.PI / 180, ROBBERS = 'temple-street.robbers', COFFINS = 'temple-street.coffins', PATROL = 'temple-street.papers', { spots } = card, of = (den: string) => (f: Foe): boolean => f.den === den;
/** the bay between the coil maker's and the paper folder's: 10 m deep, its ends 4 m from both shops. They look north, to where he comes from */
const BAY = { q: [-8.4, 3], s: [27.6, 36.2] } as const, man = (id: string, q: number, s: number, turn = 180): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: toCity(q, 0.05, s), facing: (TURN + turn) * RAD });
/** between the last two columns, before the coffin maker's: 5 m from the shop to the rail */
const JOINER = { q: [-3.5, 1.3], s: [45.4, 51] } as const;
/** The patrol's round: along the shelf before the candle makers', 11 m and back. It looks where it goes, and stays clear of the narrow way at the rock */
const SHELF = { q: [0.8, 3.8], s: [-26.4, -12] } as const, beat = toCity(2.3, 0.05, -13.6), turn = toCity(2.1, 0.05, -24.4), guard = (id: string, q: number, s: number): DenFoe => man(id, q, s);
const boxOf = ({ q: qs, s: ss }: { q: readonly number[]; s: readonly number[] }): Camp['box'] => { const ends = qs.flatMap((q) => ss.map((s) => toCity(q, 0, s))), x = ends.map((p) => p.x), z = ends.map((p) => p.z); return { min: { x: Math.min(...x), y: 109, z: Math.min(...z) }, max: { x: Math.max(...x), y: 113, z: Math.max(...z) } }; };

export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], board: spots.contract!.at, spots,
  finds: { views: [{ id: 'gorge', name: 'Where the smoke goes', on: spots.lookout!, from: (TURN + 90 + 62) * RAD, to: (TURN + 90 - 58) * RAD, shows: 70, down: 0.12 }], hidden: [
    // behind the paper burner, where nobody looks who only fights in front of it; and in the corner behind the rock, by the bamboo
    { id: 'burner', look: 'satchel', on: spots['find 1']!, holds: { pockets: 9 } }, { id: 'bamboo', look: 'satchel', on: spots['find 2']!, holds: { pockets: 9 } },
    // beside the burial door, in the ash; behind the table with the paper gifts; and between the paper folder's and the coffin maker's
    { id: 'ash', look: 'keepsake-box', on: spots['find 3']!, holds: { pockets: 10 } }, { id: 'gifts', look: 'parcels', on: spots['find 4']!, holds: { pockets: 6 } }, { id: 'coffins', look: 'cane-case', on: spots['find 5']!, holds: { pockets: 9 } },
    // up on the loft, where only two leaps lead
    { id: 'loft', look: 'red-chest', on: spots['find 6']!, holds: { base: 'roof-boots', grade: 2 } },
  ] },
  camps: [{ id: ROBBERS, name: 'Grave robbers', level: 9, respawn: 60, mark: toCity(-3, 0.05, 32), box: boxOf(BAY), bands: [
    [man('docker', -2.8, 30.6), man('spear', -5, 32.4), man('knives', -1.6, 33.2)],
    [man('tollgun', -5.2, 33.6), man('spear', -2, 31), man('docker', -4.2, 30.8), man('knives', -2.6, 33.4)],
  ] },
  // (whoever leads them digs where others burn: his own look and his own spade come later; until then a plain spear)
  { id: COFFINS, name: 'Coffin thieves', level: 8, respawn: 60, mark: toCity(-1.2, 0.05, 48.2), box: boxOf(JOINER), bands: [
    [man('spear', -1.4, 48.4), man('docker', -2.9, 49.6), man('runner', 0.2, 49.8)],
    [man('docker', -2.4, 48.2), man('cleaver', -0.6, 49.9), man('runner', 0.5, 48.4)],
  ] },
  { id: PATROL, name: 'Paper patrol', level: 9, hard: true, respawn: 90, mark: beat, walks: { by: { x: turn.x - beat.x, y: 0, z: turn.z - beat.z }, pace: 1.1, notices: 6 }, box: boxOf(SHELF),
    bands: [[{ ...guard('baton', 2.3, -13.6), own: Object.assign(sergeant(), { elite: true, name: 'Name taker' }) }, guard('baton', 1.7, -12.7), guard('shield', 3, -12.6)]] }],
  jobs: [
    { id: 'temple-street.graves', name: 'Leave them their gold', text: 'Beat the grave robbers', of: 3, counts: of(ROBBERS), at: toCity(-3, 0.05, 32) },
    { id: 'temple-street.coffins', name: 'Nobody goes without', text: 'Beat the coffin thieves', of: 3, counts: of(COFFINS), at: toCity(-1.2, 0.05, 48.2) },
    { id: 'temple-street.names', name: 'The names stay up', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: beat },
    { id: 'temple-street.seven', name: 'A quiet night', text: 'Beat them and those who come after', of: 7, counts: of(ROBBERS), at: toCity(-3, 0.05, 32) },
  ],
};
