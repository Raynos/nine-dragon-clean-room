// Engine Row as a place of its own in his save. The company's men stand before the bolted gate behind the sheds and check names against a list, for they may not
// go in either. That corner is out of the gust and off the way. Behind the gate nothing is offered: it stays shut.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { CARDS } from '../../zone/city/district';
import { workOf, type Ground } from '../../zone/grounds';
import { ROW } from '../last-stair/where';
import { card } from './card';
import { finds } from './finds';
import { BUYS, PIN, SMITH } from './forge';
import { BRAKE, DECK, FIVE, ROAD, YARD, by, type V3 } from './where';

export const CAMP = 'engine-row.gate', MID = { x: -238.4, z: -103 } as const;
/** past the last wheel, which stands: no gust there, and Zhen's students practise. And the company's fitter with a guard, up and down before the meter house and the
 *  grease shed: he takes the pins out of the wheels that stand */
/** he walks on the only street there is, up from the Hanging Village: up to this level he lets one by, until he is struck (as the set guards of Goodnight Bridge do) */ const BY = 17;
export const PRACTICE = 'engine-row.yard', PINS = 'engine-row.pins';
const RAD = Math.PI / 180, BEAT = { x: -226.7, z: -189.6 } as const, TO = { x: .1, y: 0, z: 18.6 } as const, put = (x: number, z: number, id: string, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x, y: ROAD + .05, z }, facing: turn * RAD }), pupil = (id: string, x: number, z: number, turn: number): DenFoe => put(YARD.x + x, YARD.z + z, id, turn);
const FITTER = { ...OWN.baton!, elite: true, name: 'Company fitter', look: 'fitter', hp: OWN.baton!.hp * 4.5, dmg: 1.8 };
const at = (x: number, z: number) => ({ x: MID.x + x, y: ROAD + .05, z: MID.z + z }), man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: Math.PI }), from = (f: Foe): boolean => f.den === CAMP;
const vec = ([x, y, z]: Readonly<V3>) => ({ x, y, z });
export const zone: Ground = {
  id: 'engine-row', name: 'Engine Row', levels: [19, 20], fixed: true, keepers: ['tea', 'smith'], finds, rares: [],
  // The street ends in the north, and a beginner who ran from the gate stood there with nowhere to go: they turn back before the travel stop, and before the tea
  quiet: [card.spots.stop!.at, { x: -225.5, y: ROAD, z: -154.2 }],
  // beside the door in the first alley, over the way from the travel stop
  board: { x: -229.5, y: ROAD + .05, z: -146.5 },
  // she pours beside the first stall at the rail, between two gusts
  spots: { ...card.spots, tea: { at: { x: -225.5, y: ROAD + .03, z: -154.2 }, facing: Math.PI / 2 }, 'tea-keeper': { at: { x: -224.4, y: ROAD + .03, z: -154.2 }, facing: -Math.PI / 2 },
    // the smith in the yard: the wheel lifts his hammer
    smith: { at: vec(BUYS), facing: Math.PI }, 'smith-keeper': { at: vec(SMITH), facing: 0 } },
  // The rail beside the gust hums with every blade, and one of its rivets is bad. Whoever taps along it has the wind to reckon with, or pulls the brake first
  rounds: [{ id: 'engine-row.rail', name: 'The bad rivet', word: 'Tap along the rail', start: { x: -224.9, y: ROAD + .03, z: -108.6 }, facing: Math.PI / 2, from: { x: -223.27, y: ROAD + 1.1, z: -109.3 }, to: { x: -224.06, y: ROAD + 1.1, z: -101.75 }, heads: 12, finds: 3, medals: { bronze: 75, silver: 50, gold: 34 } }],
  // engine five's: the wheel runs down, and with it the gust and the lift
  levers: [{ id: 'five', at: { x: BRAKE.x, y: ROAD, z: BRAKE.z }, on: 'Pull the brake', off: 'Let the brake go', show: 'engine-row.brake' }],
  camps: [{ id: CAMP, name: 'Company gate', level: 19, respawn: 60, fewer: true, mark: at(0, 0), box: { min: { x: MID.x - 2.9, y: ROAD - 1, z: MID.z - 4.4 }, max: { x: MID.x + 2.7, y: ROAD + 2.5, z: MID.z + 3 } }, bands: [
    [man('shield', 0, -1.6), man('baton', -1.4, -.4), man('baton', 1.3, -.2)],
    [man('baton', -1.2, -1), man('shield', 1, -1.2), man('rifle', 0, 1.6)],
  ] }, { id: PRACTICE, name: 'Practice yard', level: 19, respawn: 120, fewer: true, mark: { x: YARD.x, y: ROAD + .05, z: YARD.z }, box: { min: { x: YARD.x - 4.2, y: ROAD - 1, z: YARD.z - 5.6 }, max: { x: YARD.x + 4.3, y: ROAD + 2.5, z: YARD.z + 5.2 } }, /* (the city's felt floors end before the last wheel; and nobody has his post near the middle, where a player waits for the next ones) */ roof: { min: { x: YARD.x - 4.3, y: ROAD - 1, z: YARD.z - 6.6 }, max: { x: YARD.x + 6, y: ROAD + 2.5, z: YARD.z + 7.4 } }, bands: [
    [pupil('student', -1.5, 3.3, 90), pupil('student', .1, 3.3, -90), pupil('senior', 1.5, -2.9, -40)],
    [pupil('student', -1, -3.2, 90), pupil('student', .6, -3.2, -90), pupil('senior', -.9, 3.2, 160)],
  ] }, { id: PINS, name: 'Company fitter', level: 19, lets: BY, hard: true, respawn: 90, mark: { x: BEAT.x, y: ROAD + .05, z: BEAT.z }, walks: { by: TO, pace: 1.1, notices: 6 }, box: { min: { x: BEAT.x - 2.6, y: ROAD - 1, z: BEAT.z - 2.4 }, max: { x: BEAT.x + 2.2, y: ROAD + 2.5, z: BEAT.z + TO.z + 2 } }, bands: [
    [{ ...put(BEAT.x, BEAT.z, 'baton', 0), own: FITTER }, put(BEAT.x - .9, BEAT.z - 1.7, 'baton', 0)],
  ] }],
  jobs: [
    { id: 'engine-row.gate-list', name: 'No list for this street', text: 'Beat the men at the company gate', of: 3, counts: from, at: at(0, 0) },
    { id: 'engine-row.pins-stay', name: 'The pins stay in', text: 'Beat the company fitter', of: 1, counts: (f) => f.den === PINS && f.rank === 'elite', at: { x: BEAT.x, y: ROAD + .05, z: BEAT.z } },
    { id: 'engine-row.no-wind', name: 'Where no wind blows', text: 'Beat the students past the last wheel', of: 3, counts: (f) => f.den === PRACTICE, at: { x: YARD.x, y: ROAD + .05, z: YARD.z } },
    // up on the deck somebody waits for it, and only the wheel brings one there: whoever has pulled the brake walks for nothing
    workOf('engine-row.pin', 'A pin for number five', 'Fetch the new pin from the forge', { kind: 'bring', take: { at: vec(PIN), word: 'Take the pin' }, give: { at: vec(by(FIVE, .3, 1.7, DECK.y + .05)), word: 'Hand over the pin' }, to: 'Bring it up to the deck of number five', secs: 60 }),
    // what drives the wheels stands in the tower behind the last street: it is that place's own contract, and it hangs here too
    { id: 'last-roof.governor-stops', name: 'What drives the wheels', text: 'Stop the Governor under the last roof', of: 1, in: 'last-roof', way: 'Down the Last Stair, in the tower on the rock', at: { x: ROW.x, y: ROW.y + .05, z: ROW.z }, counts: () => false, pays: 4, when: (level) => level >= 19 && !!CARDS.find((c) => c.id === 'last-roof')?.open },
  ],
};
