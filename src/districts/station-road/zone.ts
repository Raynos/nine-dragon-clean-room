// What there is to do on Station Road: a gang that takes toll at the foot of the cliff stair, one that empties a lorry by the arch, contracts for both, and
// a counter where he eats, served by the cook who stands at the cart (people.ts). Tsang waits in his hall under the road (hall.ts, foes/bosses/tsang.ts).
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import { each, workOf, type Camp, type Ground, type Job, type Rare } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { byLuggage, LOOKS_OUT } from './luggage';
import { boy } from './luggage-boy';
import { people } from './people';
import { on } from './things';

const TOLL = 'station-road.toll', LORRY = 'station-road.lorry', PATROL = 'station-road.patrol';
/** a place on the road (metres along it, and across to the cliff), a little over the ground; the verge is a hand higher than the paving */
const at = (along: number, across: number): { x: number; y: number; z: number } => { const [x, y, z] = on(along, across, across > 3.7 ? .15 : .05).at; return { x, y, z }; };
/** he comes from the station, so they look down the road to the south */
const man = (id: string, along: number, across: number): DenFoe => { const a = at(along, across), b = at(along - 1, across); return { kind: 'cleaver_boy', own: OWN[id], at: a, facing: Math.atan2(b.x - a.x, b.z - a.z) }; };
const camp = (id: string, name: string, along: number, across: number, round: number, more: Pick<Camp, 'level' | 'respawn' | 'bands'>): Camp => { const m = at(along, across); return { id, name, mark: m, box: { min: { x: m.x - round, y: m.y - 1.5, z: m.z - round }, max: { x: m.x + round, y: m.y + 2.5, z: m.z + round } }, ...more }; };
const from = (den: string) => (f: Foe): boolean => f.den === den, NOODLES = at(58.9, -.85), COOK = { x: 170.65, y: NOODLES.y, z: 4.4 }, LUGGAGE = (([x, y, z]) => ({ x, y: y + .05, z }))(byLuggage(.05, 1.15));

/** the patrol goes so far and back again */
const WALK = at(11, 2.4);
/** who stands there, by his name in people.ts */
const by = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  id: 'station-road', name: 'Station Road', levels: [1, 3], finds, chases: [boy],
  // (before the station and at the noodle cart nobody follows him)
  quiet: [card.spots.travel!.at, NOODLES],
  // he comes through the arch at night, and stands on its far side
  rares: each<Rare>('station-road', 'rare', { 'night-porter': (id) => ({ id, name: 'Night Porter', from: 21, to: 5, days: 6, at: ['arch'], level: 3, foe: { kind: 'cleaver_boy', variant: 'night_porter', facing: card.spots['arch-end']!.facing }, spots: { arch: card.spots['arch-end']!.at } }) }),
  camps: [
    camp(TOLL, 'Toll stair', 74, 13, 4.5, { level: 2, respawn: 60, bands: [
      [man('cleaver', 72.6, 12), man('docker', 73, 14.2), man('cleaver', 75.4, 13.2)],
      [man('runner', 72.4, 13.4), man('cleaver', 74.2, 11.6), man('tollgun', 75.8, 14)],
    ] }),
    camp(LORRY, 'Emptying crew', 100, 1, 6, { level: 3, respawn: 60, bands: [
      [man('docker', 98.2, 2.4), man('docker', 99.6, .4), man('runner', 101.6, 1.8)],
      [man('docker', 98, 1.2), man('cleaver', 99.8, 2.8), man('cleaver', 100.6, -.6), man('runner', 102.4, 1.4)],
    ] }),
    // between the south end and the tally, on the cliff's side: whoever keeps to the rail gets by
    { id: PATROL, name: 'Company patrol', level: 3, hard: true, respawn: 90, mark: at(6, 2.4), walks: { by: { x: WALK.x - at(6, 2.4).x, y: 0, z: WALK.z - at(6, 2.4).z }, pace: 1.2, notices: 4 }, box: { min: { x: 191.5, y: WALK.y - 1.5, z: 44 }, max: { x: 201, y: WALK.y + 2.5, z: 55 } },
      bands: [[{ ...man('baton', 6, 2.4), own: Object.assign(sergeant(), { elite: true, /* (2.6 is mission 1's: here he comes with guards) */ hp: 1.6, dmg: 0.8, name: 'Patrol sergeant' }) }, man('baton', 4.6, 1.4), man('baton', 4.4, 3.2)]] },
  ],
  jobs: each<Job>('station-road', 'contract', {
    'station-road.free-stair': (id) => ({ id, name: 'The stair is free', text: 'Beat the gang at the cliff stair', of: 3, counts: from(TOLL), at: at(74, 13) }),
    'station-road.brown-case': (id) => workOf(id, 'The brown case', 'Ask who saw a small brown case', { kind: 'find', at: ['tickets-1', 'waits-1', 'looks-out', 'tally-1'].map(by), word: 'Ask about the case', no: 'Nobody here has seen it' }),
    'station-road.full-lorry': (id) => ({ id, name: 'What is on the lorry stays', text: 'Beat the crew by the arch', of: 3, counts: from(LORRY), at: at(100, 1) }),
    'station-road.signal': (id) => workOf(id, 'Before the signal drops', 'Run from the tally to under the line', { kind: 'run', word: 'Start running', /* (not from the south end: that is the next district's side of the border) */ through: [at(18, 0), ...['road', 'rise', 'under-the-line'].map((n) => card.spots[n]!.at)], secs: 12 }),
    'station-road.badge': (id) => ({ id, name: 'No badge on the road', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: at(6, 2.4) }),
    'station-road.seven': (id) => ({ id, name: 'A quiet road', text: 'Beat anyone who robs it', of: 7, counts: (f) => f.den === TOLL || f.den === LORRY, at: at(100, 1) }),
  }),
  spots: { /** at left luggage, and who sells there */ trader: { at: LUGGAGE, facing: LOOKS_OUT + Math.PI }, 'trader-keeper': { at: by('luggage-man'), facing: LOOKS_OUT },
    /** at the noodle cart, between its stools, and the cook behind it */ noodles: { at: NOODLES, facing: Math.atan2(COOK.x - NOODLES.x, COOK.z - NOODLES.z) }, 'noodles-keeper': { at: COOK, facing: Math.atan2(NOODLES.x - COOK.x, NOODLES.z - COOK.z) } },
};
