// What there is to do on Station Road: a gang that takes toll at the foot of the cliff stair, one that empties a lorry by the arch, contracts for both, and
// a counter where he eats, served by the cook who stands at the cart (people.ts). Tsang waits in his hall under the road (hall.ts, foes/bosses/tsang.ts).
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { workOf, type Camp, type Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { people } from './people';
import { on } from './things';

const TOLL = 'station-road.toll', LORRY = 'station-road.lorry';
/** a place on the road (metres along it, and across to the cliff), a little over the ground; the verge is a hand higher than the paving */
const at = (along: number, across: number): { x: number; y: number; z: number } => { const [x, y, z] = on(along, across, across > 3.7 ? .15 : .05).at; return { x, y, z }; };
/** he comes from the station, so they look down the road to the south */
const man = (id: string, along: number, across: number): DenFoe => { const a = at(along, across), b = at(along - 1, across); return { kind: 'cleaver_boy', own: OWN[id], at: a, facing: Math.atan2(b.x - a.x, b.z - a.z) }; };
const camp = (id: string, name: string, along: number, across: number, round: number, more: Pick<Camp, 'level' | 'respawn' | 'bands'>): Camp => { const m = at(along, across); return { id, name, mark: m, box: { min: { x: m.x - round, y: m.y - 1.5, z: m.z - round }, max: { x: m.x + round, y: m.y + 2.5, z: m.z + round } }, ...more }; };
const from = (den: string) => (f: Foe): boolean => f.den === den, NOODLES = at(58.9, -.85), COOK = { x: 170.65, y: NOODLES.y, z: 4.4 };

/** who stands there, by his name in people.ts */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  id: 'station-road', name: 'Station Road', levels: [1, 3], finds, rares: [],
  camps: [
    camp(TOLL, 'Toll stair', 74, 13, 4.5, { level: 2, respawn: 60, bands: [
      [man('cleaver', 72.6, 12), man('docker', 73, 14.2), man('cleaver', 75.4, 13.2)],
      [man('runner', 72.4, 13.4), man('cleaver', 74.2, 11.6), man('tollgun', 75.8, 14)],
    ] }),
    camp(LORRY, 'Emptying crew', 100, 1, 6, { level: 3, respawn: 60, bands: [
      [man('docker', 98.2, 2.4), man('docker', 99.6, .4), man('runner', 101.6, 1.8)],
      [man('docker', 98, 1.2), man('cleaver', 99.8, 2.8), man('cleaver', 100.6, -.6), man('runner', 102.4, 1.4)],
    ] }),
  ],
  jobs: [
    { id: 'station-road.free-stair', name: 'The stair is free', text: 'Beat the gang at the cliff stair', of: 3, counts: from(TOLL), at: at(74, 13) },
    workOf('station-road.brown-case', 'The brown case', 'Ask who saw a small brown case', { kind: 'find', at: ['tickets-1', 'waits-1', 'looks-out', 'tally-1'].map(by), word: 'Ask about the case', no: 'Nobody here has seen it' }),
    { id: 'station-road.full-lorry', name: 'What is on the lorry stays', text: 'Beat the crew by the arch', of: 3, counts: from(LORRY), at: at(100, 1) },
    workOf('station-road.signal', 'Before the signal drops', 'Run from the south end to under the line', { kind: 'run', word: 'Start running', through: ['south-end', 'road', 'rise', 'under-the-line'].map((n) => card.spots[n]!.at), secs: 15 }),
    { id: 'station-road.seven', name: 'A quiet road', text: 'Beat anyone who robs it', of: 7, counts: (f) => f.den === TOLL || f.den === LORRY, at: at(100, 1) },
  ],
  spots: { /** at the noodle cart, between its stools, and the cook behind it */ noodles: { at: NOODLES, facing: Math.atan2(COOK.x - NOODLES.x, COOK.z - NOODLES.z) }, 'noodles-keeper': { at: COOK, facing: Math.atan2(NOODLES.x - COOK.x, NOODLES.z - COOK.z) } },
};
