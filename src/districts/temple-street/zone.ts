// What there is to fight, to take on, to buy and to find in Temple Street. Grave robbers wait in the open bay at the paper burner: the leaf at the beater's and what
// is buried with the dead is worth more than a toll. Others take the new coffins from the joiner's, at the south end; and north, at the rock, a company patrol tears down every
// paper that has a name on it. Once it is beaten an old woman comes and puts hers up again (people.ts). Work is given near the burial door, and the gold beater's table buys and sells.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import type { Camp, Ground } from '../../zone/grounds';
import { card } from './card';
import { LOFT } from './loft';
import { TURN, toCity } from './where';

const RAD = Math.PI / 180, ROBBERS = 'temple-street.robbers', COFFINS = 'temple-street.coffins', PATROL = 'temple-street.papers', { spots } = card, of = (den: string) => (f: Foe): boolean => f.den === den;
/** the bay between the coil maker's and the paper folder's: 10 m deep, its ends 4 m from both shops. They look north, to where he comes from */
const BAY = { q: [-8.4, 3], s: [27.6, 36.2] } as const, man = (id: string, q: number, s: number, turn = 180): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: toCity(q, 0.05, s), facing: (TURN + turn) * RAD });
const DIGGER = { ...OWN.spear!, look: 'ash-digger', elite: true, name: 'Ash digger', hp: OWN.spear!.hp * 3.25, dmg: 1.4 }, mourner = (id: string, q: number, s: number): DenFoe => ({ ...man(id, q, s), own: { ...OWN[id]!, look: 'mourners' } });
/** between the last two columns, before the coffin maker's: 5 m from the shop to the rail */
const JOINER = { q: [-3.5, 1.3], s: [45.4, 51] } as const;
/** The patrol's round: from the court past the papers on the rock, 7 m and back. It looks where it goes. Whoever comes in at the shutter from the wall stair has 12 m of quiet, and
 *  so have the tea table and the trader's counter: that is why it is no longer */
const SHELF = { q: [0.6, 3.6], s: [-13, -2.6] } as const, beat = toCity(2, 0.05, -4.9), turn = toCity(2, 0.05, -11.4), guard = (id: string, q: number, s: number): DenFoe => man(id, q, s);
const boxOf = ({ q: qs, s: ss }: { q: readonly number[]; s: readonly number[] }): Camp['box'] => { const ends = qs.flatMap((q) => ss.map((s) => toCity(q, 0, s))), x = ends.map((p) => p.x), z = ends.map((p) => p.z); return { min: { x: Math.min(...x), y: 109, z: Math.min(...z) }, max: { x: Math.max(...x), y: 113, z: Math.max(...z) } }; };

export const zone: Ground = {
  id: card.id, name: card.name, levels: [7, 9], rares: [], board: spots.contract!.at, spots, keepers: ['tea'],
  finds: { views: [{ id: 'gorge', name: 'Where the smoke goes', on: spots.lookout!, from: (TURN + 90 + 62) * RAD, to: (TURN + 90 - 58) * RAD, shows: 70, down: 0.12 },
    // from the loft's edge over the court and its fans, at the end of the hidden climb
    { id: 'loft', name: 'Over the red fans', on: { at: toCity(-5.1, LOFT.y + 0.05, -11.7), facing: (TURN + 90) * RAD }, from: (TURN + 160) * RAD, to: (TURN + 20) * RAD, shows: 60, down: 0.3 }], hidden: [
    // behind the paper burner, where nobody looks who only fights in front of it; and in the corner behind the rock, by the bamboo
    { id: 'burner', look: 'satchel', on: spots['find 1']!, holds: { pockets: 9 } }, { id: 'bamboo', look: 'satchel', on: spots['find 2']!, holds: { pockets: 9 } },
    // beside the burial door, in the ash; behind the table with the paper gifts; and between the paper folder's and the coffin maker's
    { id: 'ash', look: 'keepsake-box', on: spots['find 3']!, holds: { pockets: 10 } }, { id: 'gifts', look: 'parcels', on: spots['find 4']!, holds: { pockets: 6 } }, { id: 'coffins', look: 'cane-case', on: spots['find 5']!, holds: { pockets: 9 } },
    // up on the loft, where one gets only with a run at the wall
    { id: 'loft', look: 'red-chest', on: spots['find 6']!, holds: { base: 'roof-boots', grade: 2 } },
  ] },
  camps: [{ id: ROBBERS, name: 'Grave robbers', level: 9, respawn: 60, mark: toCity(-3, 0.05, 32), box: boxOf(BAY), bands: [
    [man('docker', -2.8, 30.6), man('spear', -5, 32.4), man('knives', -1.6, 33.2)],
    [man('tollgun', -5.2, 33.6), man('spear', -2, 31), man('docker', -4.2, 30.8), man('knives', -2.6, 33.4)],
  ] },
  // the ash digger leads them: grey to the elbow, a basket on his back, a narrow spade. His men have dressed as mourners, for nobody stops a coffin with mourners behind it
  { id: COFFINS, name: 'Coffin thieves', level: 8, respawn: 60, mark: toCity(-1.2, 0.05, 48.2), box: boxOf(JOINER), bands: [
    [{ ...man('spear', -1.4, 48.4), own: DIGGER }, mourner('docker', -2.9, 49.6), mourner('runner', -0.6, 49.9)],
    [mourner('docker', -2.4, 48.2), mourner('cleaver', -0.6, 49.9), mourner('runner', -0.9, 48.3)],
  ] },
  { id: PATROL, name: 'Paper patrol', level: 9, hard: true, respawn: 90, mark: beat, walks: { by: { x: turn.x - beat.x, y: 0, z: turn.z - beat.z }, pace: 1.1, notices: 6 }, box: boxOf(SHELF),
    bands: [[{ ...guard('baton', 2, -4.9), own: Object.assign(sergeant(), { elite: true, name: 'Name taker', hp: 1.2, dmg: 0.6 }) }, guard('baton', 1.3, -4), guard('shield', 2.7, -3.9)]] }],
  jobs: [
    { id: 'temple-street.graves', name: 'Leave them their gold', text: 'Beat the grave robbers', of: 3, counts: of(ROBBERS), at: toCity(-3, 0.05, 32) },
    { id: 'temple-street.coffins', name: 'Nobody goes without', text: 'Beat the coffin thieves', of: 3, counts: of(COFFINS), at: toCity(-1.2, 0.05, 48.2) },
    { id: 'temple-street.names', name: 'The names stay up', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: beat },
    { id: 'temple-street.seven', name: 'A quiet night', text: 'Beat them and those who come after', of: 7, counts: of(ROBBERS), at: toCity(-3, 0.05, 32) },
  ],
};
