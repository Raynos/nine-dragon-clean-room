// What there is to do in the rolling street: the men who carry the bars off by night, the guards of the gate who walk up and down past the frames, a contract
// for each, and two things to find.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import { each, type Ground, type Job } from '../../zone/grounds';
import { FLOOR, south, spot } from '../foundry/where';
import { card } from './card';

export const THIEVES = 'foundry-rolls.thieves', PATROL = 'foundry-rolls.patrol';
const at = (s: number, q: number) => { const [x, y, z] = spot(s, q, .05); return { x, y, z }; }, yard = at(129.6, 0), ROUND = 8;
/** they look back up the street: that is where one comes from */
const man = (id: string, s: number, q: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(s, q), facing: (south(s) + 180) * Math.PI / 180 });
/** he has the cart, and says how much goes on it */
const HEAD = { ...OWN.docker!, elite: true, name: 'Head carrier', hp: OWN.docker!.hp * 3.4, dmg: 1.5 };
/** the patrol: from the first stacks to the rolls and back, on the west side of the table */
const beat = at(97.4, .5), turn = at(109.4, .5), WALK = { x: turn.x - beat.x, y: 0, z: turn.z - beat.z }, guard = (id: string, s: number, q: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(s, q), facing: Math.atan2(WALK.x, WALK.z) });
const round = [[94.6, -1.4], [94.6, 2.6], [112, -1.4], [112, 2.6]].map(([s, q]) => at(s!, q!)), px = round.map((p) => p.x), pz = round.map((p) => p.z);
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots: card.spots, rares: [],
  finds: { views: [], hidden: [{ id: 'frames', look: 'bundle', on: card.spots['find 1']!, holds: { pockets: 8 } }, { id: 'wheel', look: 'iron-chest', on: card.spots['find 2']!, holds: { base: 'plate-coat', grade: 3 } }] },
  camps: [
    { id: THIEVES, name: 'Bar thieves', level: 12, respawn: 60, mark: yard, box: { min: { x: yard.x - ROUND, y: FLOOR - 1.5, z: yard.z - ROUND }, max: { x: yard.x + ROUND, y: FLOOR + 2.5, z: yard.z + ROUND } }, bands: [
      [man('docker', 128.6, -1.4), man('tollgun', 132.4, 2.2), man('docker', 129.8, 1.6)], [man('hookman', 131.8, -1.8), man('docker', 128.8, .4), man('cleaver', 130.4, 2.4)],
      [{ ...man('docker', 129.8, .2), own: HEAD }, man('tollgun', 132.6, -2), man('cleaver', 129, 2.6)],
    ] },
    { id: PATROL, name: 'Gate patrol', level: 12, hard: true, respawn: 90, mark: beat, walks: { by: WALK, pace: 1.15, notices: 6 }, box: { min: { x: Math.min(...px), y: FLOOR - 1.5, z: Math.min(...pz) }, max: { x: Math.max(...px), y: FLOOR + 2.5, z: Math.max(...pz) } }, bands: [
      [{ ...guard('baton', 97.4, .5), own: Object.assign(sergeant(), { elite: true, name: 'Gate sergeant', hp: 2.2 }) }, guard('baton', 95.9, -.2), guard('shield', 95.9, 1.3)],
    ] },
  ],
  jobs: each<Job>(card.id, 'contract', {
    'foundry-rolls.thieves': (id) => ({ id, name: 'Forty bars short', text: 'Beat the bar thieves in the rolling street', of: 3, counts: (f) => f.den === THIEVES, at: yard }),
    'foundry-rolls.patrol': (id) => ({ id, name: 'The gate stays where it is', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: beat }),
    'foundry-rolls.head': (id) => ({ id, name: 'Who has the cart', text: 'Beat the head of the bar thieves', of: 1, counts: (f) => f.den === THIEVES && f.rank === 'elite', at: yard }),
  }),
};
