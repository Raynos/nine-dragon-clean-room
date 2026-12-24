// Kitchen Line as a place of its own in his save: a counter where he eats, served by the cook who stands there (people.ts). Its camps, contracts and finds
// come to it here; the spots kept free for them are in card.ts.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import { each, workOf, type Camp, type Ground, type Job } from '../../zone/grounds';
import { card, FOOT } from './card';
import { finds } from './finds';
import { people } from './people';
import { TOPS } from './plan';
import { at, STANDS } from './where';

const RAD = Math.PI / 180, stall = STANDS[2]!, mark = (a: number, out: number, turn: number) => { const [x, , z] = at(stall, a, out); return { at: { x, y: FOOT + 0.02, z }, facing: (stall.turn + turn) * RAD }; };
/** A water post (story-v2/bosses-and-zone.md, 6): a street gang has hung a lock on the cooks' tap, where the lane bends to the long tables */
const TAP = 'kitchen-line.tap', post = card.spots.camp!, man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: post.at.x + x, y: FOOT + 0.05, z: post.at.z + z }, facing: post.facing });
/** On the deck east of the square, where the lens has room: they take the cooks' bowls. And the company's patrol, from the cooks' yard to the gate and back */
const BOWLS = 'kitchen-line.bowls', deck = { x: -156.4, z: -0.7 }, PATROL = 'kitchen-line.patrol', beat = { x: -156, z: -31.6 }, TO = { x: -7.6, y: 0, z: 11.6 };
/** In the tiled street behind the northern kitchens, where the porters come down with the rice: they slit the sacks and sweep up what falls */
const SACKS = 'kitchen-line.sack-cutters', rice = { x: -150.4, z: -63.6 }, cutter = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: rice.x + x, y: FOOT + 0.05, z: rice.z + z }, facing: 0 });
const DECK = { min: { x: -166, y: FOOT - 1.5, z: -6 }, max: { x: -150.4, y: FOOT + 2.5, z: 4.6 } };
const by = (m: { x: number; z: number }, facing: number) => (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: m.x + x, y: FOOT + 0.05, z: m.z + z }, facing }), thief = by(deck, -Math.PI / 2), guard = by(beat, Math.atan2(TO.x, TO.z)), from = (den: string) => (f: Foe): boolean => f.den === den;
const ROOF = TOPS.low, LIFT = { x: -165.6, y: ROOF + 0.95, z: -5.4 };
/** who stands there, by his name in people.ts */
const who = (id: string) => people.stands.find((p) => p.id === id)!.at;
export const zone: Ground = {
  finds,
  id: 'kitchen-line', name: 'Kitchen Line', levels: [1, 3], rares: [],
  camps: each<Camp>('kitchen-line', 'camp', { [TAP]: (id) => ({ id, name: 'Locked tap', mark: { x: post.at.x, y: FOOT + 0.05, z: post.at.z }, level: 3, respawn: 60, box: { min: { x: post.at.x - 5.5, y: FOOT - 1.5, z: post.at.z - 5.5 }, max: { x: post.at.x + 5.5, y: FOOT + 2.5, z: post.at.z + 5.5 } }, bands: [
    [man('cleaver', -1.3, 0.2), man('cleaver', 1.2, -0.6), man('runner', 0.4, 1.6)],
    [man('cleaver', -1.6, -0.4), man('docker', 0.2, -1.2), man('cleaver', 1.7, 0.5), man('runner', -0.2, 1.7)],
  ] }), [BOWLS]: (id) => ({ id, name: 'Bowl thieves', mark: { x: deck.x, y: FOOT + 0.05, z: deck.z }, level: 3, respawn: 60, box: DECK, /* (the city's own ways end at the cliff, before the deck: they need their own, or they are gone in the first tick) */ roof: DECK, bands: [
    [thief('cleaver', -1.2, -1.4), thief('runner', -0.4, 1.5), thief('docker', 1.7, 0.1)],
    [thief('cleaver', -1.4, 1.2), thief('tollgun', 2.4, -0.2), thief('cleaver', -0.8, -1.7), thief('runner', 0.6, 2.2)],
  ] }), [SACKS]: (id) => ({ id, name: 'Sack cutters', level: 3, respawn: 60, mark: { x: rice.x, y: FOOT + 0.05, z: rice.z }, box: { min: { x: rice.x - 7, y: FOOT - 1.5, z: rice.z - 6 }, max: { x: rice.x + 7, y: FOOT + 2.5, z: rice.z + 7 } }, bands: [
    [cutter('cleaver', -1.5, 0.6), cutter('docker', 1.5, 0.2), cutter('runner', 0.2, -1.9)],
    [cutter('docker', -0.2, 1), cutter('cleaver', -1.9, -1), cutter('cleaver', 1.8, -0.8)],
  ] }), [PATROL]: (id) => ({ id, name: 'Company patrol', level: 3, hard: true, respawn: 90, mark: { x: beat.x, y: FOOT + 0.05, z: beat.z }, walks: { by: TO, pace: 1.2, notices: 5 }, box: { min: { x: -168, y: FOOT - 1.5, z: -36 }, max: { x: -151, y: FOOT + 2.5, z: -17 } }, bands: [
    [{ ...guard('baton', 0, 0), own: Object.assign(sergeant(), { elite: true, name: 'Patrol sergeant', /* (2.6 is mission 1's: here he comes with two guards) */ hp: 1.5, dmg: 0.75 }) }, guard('baton', 1.7, -1.1), guard('baton', 0.2, -2)],
  ] }) }),
  jobs: each<Job>('kitchen-line', 'contract', {
    'kitchen-line.water': (id) => ({ id, name: 'Water for the kitchens', text: 'Beat the gang at the locked tap', of: 3, counts: (f) => f.den === TAP, at: { x: post.at.x, y: FOOT + 0.05, z: post.at.z } }),
    'kitchen-line.hot-pot': (id) => workOf(id, 'Straight off the fire', 'Fetch a pot from the cook in the yard', { kind: 'bring', take: { at: who('cook-1'), word: 'Take the pot' }, give: { at: who('waits-bag'), word: 'Hand it over' }, to: 'Bring it to the station, still hot', secs: 30 }),
    'kitchen-line.bowls-back': (id) => ({ id, name: 'Bowls for the cooks', text: 'Beat the men who take them', of: 3, counts: from(BOWLS), at: { x: deck.x, y: FOOT + 0.05, z: deck.z } }),
    'kitchen-line.key': (id) => workOf(id, 'Who has the key', 'Ask who saw the key to the tap', { kind: 'find', at: ['mender', 'table-3-0', 'waits-train', 'table-1-0'].map(who), word: 'Ask about the key', no: 'Nobody here has seen it' }),
    'kitchen-line.badge': (id) => ({ id, name: 'No badge in the yard', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: { x: beat.x, y: FOOT + 0.05, z: beat.z } }),
    'kitchen-line.rice': (id) => ({ id, name: 'Rice for tonight', text: 'Beat the men who cut the sacks', of: 3, counts: from(SACKS), at: { x: rice.x, y: FOOT + 0.05, z: rice.z } }),
    'kitchen-line.open': (id) => ({ id, name: 'Keep the tap open', text: 'Beat them and those who come after', of: 6, counts: (f) => f.den === TAP, at: { x: post.at.x, y: FOOT + 0.05, z: post.at.z } }),
  }),
  // from the roof over the gate up to the edge of the railway bridge, where a boy takes the bowls for the train (people.ts, `takes-bowls`)
  hoists: [{ id: 'kitchen-line.bowls-up', name: 'Bowls for the train', word: 'Pull up bowls for the train', start: { x: LIFT.x, y: ROOF + 0.06, z: LIFT.z - 1.5 }, facing: 0, tray: LIFT, window: 8.6, pulley: 10.4, post: { far: 0.95, from: 7.55 }, secs: 45,
    loads: ['rice', 'soup', 'buns', 'rice', 'buns', 'soup'], medals: { bronze: 4, silver: 6, gold: 9 }, eye: { x: LIFT.x + 3.4, y: ROOF + 1.9, z: LIFT.z - 5.6 }, to: { x: LIFT.x, y: ROOF + 3, z: LIFT.z + 0.3 } }],
  spots: { /** between two stools at the third stall of the yard, and the cook behind it */ noodles: mark(-0.24, 1.4, 180), 'noodles-keeper': mark(-0.35, -0.55, 0), /** where the lens stands while he eats: past the awning's posts */ 'noodles-lens': mark(1.21, 2.95, 180), /** the mender before the repair shop at the northern end. (A step to his side: right before him one asks about the key) */ bench: { at: { x: -149.93, y: FOOT + 0.02, z: -42.66 }, facing: -2.34 }, 'bench-keeper': { at: who('mender'), facing: 10 * RAD } },
};
