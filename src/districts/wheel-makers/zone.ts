// What there is to do in the wheel makers' street: the men in the count house, with a contract; a dry sail for the wheel that is on trial, off the loft's roof; and a climb over the drying floors.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { COUNT, R, Y } from './where';

export const COUNTERS = 'wheel-makers.counters';
const S = card.spots, at = (x: number, z: number) => ({ x, y: Y + .05, z }), MIDDLE = at(-211.4, -101.6), by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const man = (id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: turn * Math.PI / 180 });
/** he has the list, and a wheel that is on it stands still soon after */ const HEAD = { ...OWN.shield!, elite: true, name: 'Head counter', hp: OWN.shield!.hp * 3.2, dmg: 1.4 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [18, 20], fixed: true, spots: S, people, rares: [], quiet: [S.rise!.at, by('trues')],
  finds: { views: [], hidden: [{ id: 'drying', look: 'iron-chest', on: S['find 1']!, holds: { pockets: 18 } }, { id: 'walk', look: 'satchel', on: S['find 2']!, holds: { pockets: 9 } }, { id: 'safe', look: 'cash-box', on: S['find 3']!, holds: { pockets: 15 } }] },
  camps: [{ id: COUNTERS, name: 'Count house', level: 19, respawn: 75, mark: MIDDLE, box: { min: { x: COUNT[0], y: Y - 1.5, z: COUNT[2] }, max: { x: COUNT[1], y: Y + 2.5, z: COUNT[3] } }, /* (the city's felt floors end at its door: they have their own, out into the lane) */ roof: { min: { x: COUNT[0], y: Y - .6, z: COUNT[2] }, max: { x: -204, y: Y + 2, z: COUNT[3] } }, bands: [
    [man('baton', -210.4, -103.6, 180), man('shield', -211.6, -100.6, -90), man('baton', -213.4, -102.8, -90)], [man('shield', -210.6, -104, 180), man('baton', -212.4, -99.8, -90), man('rifle', -213.8, -103.4, 90)],
    [{ ...man('shield', -212.6, -101.6, -90), own: HEAD }, man('baton', -210.4, -104, 180), man('baton', -211.2, -98.8, -90)],
  ] }],
  jobs: [...each<Job>(card.id, 'contract', { 'wheel-makers.counters': (id) => ({ id, name: 'A counted wheel stands still', text: 'Beat the men in the count house', of: 3, counts: (f) => f.den === COUNTERS, at: MIDDLE }) }),
    workOf('wheel-makers.sail', 'Dry sails turn faster', 'Bring a dry sail down to the wheel on trial', { kind: 'bring', take: { at: { x: -194.4, y: R + .05, z: -109.2 }, word: 'Take a dry sail' }, give: { at: by('trues'), word: 'Give him the sail' }, to: 'By the wheel in the yard under the tower' })],
};
