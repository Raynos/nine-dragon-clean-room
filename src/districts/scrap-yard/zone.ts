// What there is to do in the scrap yard: the dogs and their keepers, with a contract; copper for the dealer; and a hill to climb.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { Y } from './where';

export const DOGS = 'scrap-yard.dogs';
const S = card.spots, at = (x: number, z: number) => ({ x, y: Y + .05, z }), KENNEL = at(-137, 122.6), by = (id: string) => people.stands.find((p) => p.id === id)!.at;
const one = (id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: turn * Math.PI / 180 });
/** he feeds them, and he has counted every pipe */ const HEAD = { ...OWN.hookman!, elite: true, name: 'Yard keeper', hp: OWN.hookman!.hp * 3.2, dmg: 1.4 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [10, 12], spots: S, people, rares: [], quiet: [S.rise!.at, by('dealer')],
  finds: { views: [{ id: 'hill', name: 'A hundred metres of windows', on: S.top!, from: 1.2, to: 3, shows: 60, down: -.5 }, { id: 'gallery', name: 'The yard from above', on: S.gallery!, from: 1, to: 2.4, shows: 60, down: .5 }], hidden: [{ id: 'hill', look: 'iron-chest', on: S['find 1']!, holds: { base: 'plate-coat', grade: 3 } }, { id: 'press', look: 'bundle', on: S['find 2']!, holds: { pockets: 11 } }, { id: 'gallery', look: 'suitcase', on: S['find 3']!, holds: { pockets: 15 } }] },
  camps: [{ id: DOGS, name: 'Yard dogs', level: 11, respawn: 75, mark: KENNEL, box: { min: { x: -139, y: Y - 1.5, z: 117 }, max: { x: -134.6, y: Y + 2.5, z: 128 } }, bands: [
    [one('hound', -137.6, 121, 180), one('hound', -136, 124.4, 180), one('docker', -137.8, 126.4, 180)], [one('hound', -136.6, 120.4, 180), one('hookman', -137.8, 123.8, 180), one('hound', -135.8, 126, 180)], [{ ...one('hookman', -136.8, 122.8, 180), own: HEAD }, one('hound', -138, 119.6, 180), one('hound', -135.8, 125.6, 180)],
  ] }],
  jobs: [...each<Job>(card.id, 'contract', { 'scrap-yard.dogs': (id) => ({ id, name: 'Nobody pets them', text: 'Beat the yard dogs and their keeper', of: 3, counts: (f) => f.den === DOGS, at: KENNEL }) }),
    workOf('scrap-yard.copper', 'By weight, not by shine', 'Bring the dealer a coil of copper', { kind: 'bring', take: { at: at(-120.4, 131.2), word: 'Take a coil' }, give: { at: by('dealer'), word: 'Put it on his scales' }, to: 'Round the hill to the tram, where the dealer stands' })],
};
