// The first street as a place of fights: on the road the house's own guards check names, north of them its doorman makes his round, and at the far end of the servants' lane hired blades play
// dice until they hear a word from upstairs; the weak slip by behind the laundry's carts, the strong needn't. Between them it stays quiet, or Yeung would hear of it. His fight and his gallery are not here.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Gambling } from '../../life/table-look';
import type { Camp, Ground } from '../../zone/grounds';
import { card } from './card';
import { card as mills } from '../mill-roofs/card';
import { HANDLES } from '../mill-roofs/hoist';
import { LEVERS } from './lift';
import { A, DICE, LANE, ROCK, Y, onTerrace, spot } from './plan';

const NAMES = 'four-towers.names', BLADES = 'four-towers.blades', ROUND = 'four-towers.round', RAD = Math.PI / 180;
interface Mid { x: number; y: number; z: number }
/** (10 m north of where the high bridge from the White Wards will come in: whoever crosses it finds it quiet) */
const names: Mid = { x: 133, y: Y, z: -169.4 }, blades: Mid = { x: DICE.x, y: ROCK, z: DICE.z };
const at = (m: Mid, x: number, z: number) => ({ x: m.x + x, y: m.y + .05, z: m.z + z }), man = (m: Mid, id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(m, x, z), facing: turn * RAD }), /** the same in the house's green coat, with a bronze strap */ coat = (m: Mid, id: string, x: number, z: number, turn: number): DenFoe => ({ ...man(m, id, x, z, turn), own: { ...OWN[id]!, look: 'green-coats' } });
const camp = (id: string, name: string, m: Mid, hx: number, hz: number, more: Pick<Camp, 'level' | 'respawn' | 'bands'>): Camp => ({ id, name, mark: at(m, 0, 0), box: { min: { x: m.x - hx, y: m.y - 1, z: m.z - hz }, max: { x: m.x + hx, y: m.y + 2.5, z: m.z + hz } }, ...more });
/** the house's doorman on his round along the northern road, with one who carries the shield for him. He goes to and fro between the third and the fourth tower */
const beat: Mid = { x: 132.6, y: Y, z: -184 }, BEAT = -22, DOORMAN = { ...OWN.dashsword!, look: 'doorman', elite: true, name: 'Doorman', hp: OWN.dashsword!.hp * 3, dmg: 1.1 };
const from = (den: string) => (f: Foe): boolean => f.den === den;
/** the staff play in the lane when the upstairs is asleep: beads, on a crate table by the wall */
export const BEADS: Gambling = { spot: { id: 'four-towers beads', at: { x: 149.4, y: ROCK + .015, z: LANE.z0 + 1.2 }, turn: 0, hangs: 2.4 }, game: 'beads', name: 'Counting beads', word: 'Sit down and bet on the beads', hat: 'reed-hat' };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], fixed: true, spots: card.spots, keepers: ['noodles'], rares: [], quiet: [card.spots.stop!.at, card.spots.noodles!.at], tables: [BEADS], levers: [...LEVERS, ...(mills.open ? [HANDLES.lane] : [])],
  camps: [
    camp(NAMES, 'House guard', names, 3.2, 5, { level: 17, respawn: 120, bands: [
      [coat(names, 'shield', -.9, 1.6, 10), coat(names, 'baton', .9, 1.7, -10), coat(names, 'baton', .3, -2.6, 0)],
      [coat(names, 'baton', -.8, 1.4, 15), coat(names, 'baton', 1, 1.2, -15), coat(names, 'dashsword', 0, -2.8, 0)],
    ] }),
    // They play dice, their backs to the lane, and hear nobody who keeps behind the laundry's carts: a patrol that walks nowhere, and notices whoever comes too near
    { ...camp(BLADES, 'Hired blades', blades, 4.2, 3.2, { level: 18, respawn: 120, bands: [
      [man(blades, 'knives', -.95, .1, 90), man(blades, 'spear', 0, .75, 180), man(blades, 'dashsword', .95, .1, -90)],
      [man(blades, 'spear', -.95, .1, 90), man(blades, 'knives', 0, .75, 180), man(blades, 'knives', .95, .1, -90)],
    ] }), walks: { by: { x: 0, y: 0, z: 0 }, pace: 1, notices: DICE.notices } },
    { ...camp(ROUND, 'Doorman on his round', beat, 0, 0, { level: 18, respawn: 120, bands: [[{ ...man(beat, 'dashsword', 0, 0, 180), own: DOORMAN }, coat(beat, 'shield', .9, 1.8, 180)]] }), hard: true,
      walks: { by: { x: 0, y: 0, z: BEAT }, pace: 1.05, notices: 6 }, box: { min: { x: beat.x - 3.6, y: Y - 1, z: beat.z + BEAT - 3 }, max: { x: beat.x + 3, y: Y + 2.5, z: beat.z + 4.4 } } },
  ],
  jobs: [
    { id: 'four-towers.the-names', name: 'Not on the list', text: 'Beat the house guards on Tower Road', of: 3, counts: from(NAMES), at: at(names, 0, 0) },
    { id: 'four-towers.the-lane', name: 'Out of the lane', text: "Beat the hired blades in the servants' lane", of: 3, counts: from(BLADES), at: at(blades, 0, 0) },
    { id: 'four-towers.the-doorman', name: 'Shown the door', text: 'Beat the doorman on his round', of: 1, counts: (f) => f.den === ROUND && f.rank === 'elite', at: at(beat, 0, BEAT / 2) },
  ],
  finds: { views: [{ id: 'road-end', name: 'The end of Tower Road', on: spot(133.2, -229.2, -120), from: 175 * RAD, to: 275 * RAD, shows: 90, down: .12 },
    // up on the canopy (the hidden climb): the other towers over the gorge, and the bridges between
    { id: 'canopy', name: 'The canopy', on: spot(133.8, -184.5, -90, 335.7), from: 215 * RAD, to: 325 * RAD, shows: 90, down: .14 }], hidden: [
    { id: 'canopy', look: 'iron-chest', on: spot(135.8, -182, -120, 335.7), holds: { pockets: 17 } },
    { id: 'lane-end', look: 'satchel', on: spot(160.8, LANE.z0 + .55, -60, ROCK), holds: { pockets: 14 } },
    { id: 'behind-tree', look: 'bundle', paint: 'red', on: spot(128.95, -165.6, 30), holds: { pockets: 10 } },
    { id: 'by-the-bench', look: 'satchel', on: spot(129.75, -212.6, 80), holds: { pockets: 12 } },
    { id: 'stair-house', look: 'bundle', on: spot(...onTerrace(3.7, -2.62), 90, ROCK), holds: { pockets: 12 } },
    { id: 'last-glass', look: 'satchel', on: spot(159.5, -110.4, -45, A.ball + .03), holds: { pockets: 16 } },
    { id: 'court-hedge', look: 'bundle', on: spot(153.9, -97.1, -45), holds: { pockets: 12 } },
  ] },
};
