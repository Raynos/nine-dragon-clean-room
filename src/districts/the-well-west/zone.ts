// What there is to do on the Long Line: two who walk under the wire and want their share of every basket, the water carrier behind the bend, three who take dinners off
// the wire at its far end, a place to look from at the bend, and a basket that never arrived.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { BEND, mark } from './where';

const man = (id: string, m: number, by: number): DenFoe => { const { at, facing } = mark(m, by, 180); return { kind: 'cleaver_boy', own: OWN[id], at, facing }; }, /* (their ground begins more than 7 m past the water carrier's, or the two gangs would take turns: grounds.ts, TURNS) */ a = mark(BEND + 38.5, 0, 0).at, b = mark(BEND + 63, 0, 0).at;
/** the two under the wire: from here, so far west and back; they stay off the place where he gets up (8) and off the tea (BEND - 4.4) */
const BEAT = { from: 20, to: BEND - 10 } as const, from = mark(BEAT.from, 0, 0).at, to = mark(BEAT.to, 0, 0).at;
/** The water carrier: who wants to drink on the deck pays him. He stands past the bend, 16 m from the glass there */
const CARRIER = { ...OWN.docker!, look: 'water-carrier', elite: true, name: 'Water carrier', hp: OWN.docker!.hp * 3, dmg: 1.25 }, FIRST = BEND + 19, c = mark(FIRST - 8, 0, 0).at, d = mark(FIRST + 7, 0, 0).at;
export const zone: Ground = {
  id: 'the-well-west', name: 'The Well', levels: [4, 6], spots: card.spots, rares: [],
  jobs: [
    { id: 'the-well-west.dinner', name: 'Dinner gets home', text: 'Beat the thieves at the end of the wire', of: 3, counts: (f) => f.den === 'the-well-west.line', at: a },
    { id: 'the-well-west.water', name: 'Water costs nothing', text: 'Beat the water carrier and his two', of: 3, counts: (f) => f.den === 'the-well-west.first', at: mark(FIRST - 6, 0, 0).at },
  ],
  camps: [{ id: 'the-well-west.round', name: 'Line walkers', level: 5, respawn: 90, mark: from, walks: { by: { x: to.x - from.x, y: 0, z: to.z - from.z }, pace: 1.1, notices: 5 }, box: { min: { x: to.x - 4, y: from.y - 1, z: from.z - 3.6 }, max: { x: from.x + 4, y: from.y + 3, z: from.z + 3.6 } }, bands: [[man('cleaver', BEAT.from, -0.7), man('runner', BEAT.from + 1, 0.9)]] },
    { id: 'the-well-west.first', name: 'Water carrier', level: 6, respawn: 90, mark: mark(FIRST, 0, 0).at, box: { min: { x: d.x - 1, y: c.y - 1, z: d.z - 4 }, max: { x: c.x + 1, y: c.y + 3, z: c.z + 4 } }, bands: [[{ ...man('docker', FIRST, 0), own: CARRIER }, man('runner', FIRST - 1.8, 1.9), man('cleaver', FIRST + 2, -1.9)]] },
    { id: 'the-well-west.line', name: 'Basket thieves', level: 6, respawn: 60, mark: card.spots.camp!.at, box: { min: { x: b.x - 2, y: a.y - 1, z: b.z - 4 }, max: { x: a.x + 2, y: a.y + 3, z: a.z + 4 } }, bands: [[man('docker', BEND + 48, -1.8), man('runner', BEND + 50, 1.4), man('cleaver', BEND + 53, -0.2)]] }],
  finds: { views: [{ id: 'bend', name: 'Where dinner comes from', on: card.spots.view!, from: card.spots.view!.facing + 1.2, to: card.spots.view!.facing - 1.2, shows: 70, down: 0.2 }], hidden: [{ id: 'late-dinner', look: 'parcels', on: card.spots.find!, holds: { pockets: 5 } }] },
};
