// What there is to do on the letter walk. Up at the far end three men are paid to keep the street from waving; and somebody's letter wants handing in.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import type { Finds, Hidden } from '../../zone/finds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { ROOM, UP, WIDE, YARD, at, frame, half, on } from './plan';
import { post } from './sorting';

const QUIET = 'letter-walk.quiet', POST = 'letter-walk.parcels', WATCH = 'letter-walk.watch', RAD = Math.PI / 180, N = 24;
const stands = (n: number) => (id: string, x: number, z: number, turn: number, own = OWN[id]): DenFoe => ({ kind: 'cleaver_boy', own, at: at(n, x, z, .05), facing: (frame(n).turn + turn) * RAD }), man = stands(N), thief = stands(YARD);
/** the box round some places on the terrace */
const round = (p: readonly (readonly [number, number, number])[]) => { const xs = p.map((q) => q[0]), zs = p.map((q) => q[2]); return { min: { x: Math.min(...xs), y: UP - 1, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: UP + 2.6, z: Math.max(...zs) } }; };
/** from the middle of the slice before to the middle of the one after: there they stay */
const ground = round([on(N - 1, 0, .4), on(N - 1, 0, WIDE - .5), on(N + 1, 0, .4), on(N + 1, 0, WIDE - .5), on(N, half(WIDE), WIDE - .5), on(N, -half(WIDE), WIDE - .5)]);
/** the thieves keep to the slice with the furniture */
const yard = round([on(YARD, half(.4), .4), on(YARD, half(WIDE), WIDE - .5), on(YARD, -half(.4), .4), on(YARD, -half(WIDE), WIDE - .5)]);
/** the watch goes in one straight line from beyond the furniture to the corner by the east bridge, and back */
const beat = at(YARD + 1, -3.6, 3.4, .05), turns = at(YARD + 4, 3.9, 3.4, .05), along = Math.atan2(turns.x - beat.x, turns.z - beat.z), way = round([on(YARD + 1, -2.6, .4), on(YARD + 1, -2.6, WIDE - .5), on(YARD + 2, 0, WIDE - .5), on(YARD + 3, 0, WIDE - .5), on(YARD + 4, 2.9, .4), on(YARD + 4, 2.9, WIDE - .5)]);
const guard = (id: string, back: number, side: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: beat.x - Math.sin(along) * back + Math.cos(along) * side, y: beat.y, z: beat.z - Math.cos(along) * back - Math.sin(along) * side }, facing: along });
/** put down by the wall in slice n */
const lies = (id: string, look: Hidden['look'], n: number, x: number, z: number, pockets: number, turn = 0): Hidden => ({ id, look, on: { at: at(n, x, z, .05), facing: (frame(n).turn + turn) * RAD }, holds: { pockets } });
export const finds: Finds = {
  views: [{ id: 'arch', name: 'Under the arch', on: card.spots.view!, from: (frame(21).turn - 60) * RAD, to: (frame(21).turn + 60) * RAD, shows: 60, down: .12 }],
  hidden: [{ id: 'behind-the-beds', look: 'satchel', on: { at: at(YARD, -.85, .7, .05), facing: frame(YARD).turn * RAD }, holds: { pockets: 14 } },
    // behind the notice at the gate, beside the letter room's counter, where the quiet men lean, behind the cart, and on the way to the other bridge
    lies('behind-the-notice', 'bundle', 16, -3.95, 4.5, 12, 200), lies('never-collected', 'parcels', ROOM, 1.55, -1.1, 12), lies('of-the-quiet-men', 'kitbag', N, 2.9, .55, 14), lies('behind-the-cart', 'valise', YARD - 1, -4.2, .6, 14, 90), lies('left-by-the-gate', 'suitcase', 30, -2.4, .6, 16)],
};
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], spots: card.spots, people, finds, rares: [], keepers: ['tea'], sorting: [post], quiet: [card.spots.tea!.at, card.spots.letters!.at],
  camps: [{ id: QUIET, name: 'The quiet men', level: 16, /* (missions 2 and 3 lead along this walk, and there is no other way: whoever is three levels below them they let by, until he strikes. So do the other two) */ lets: 13, respawn: 110, mark: at(N, -.5, 3, .05), box: ground, roof: ground, bands: [
    [man('dashsword', .8, 2.4, 90), man('knives', -.8, 3.8, 90), man('spear', -1.8, 2.3, 100)],
    [man('baton', .7, 3.7, 90), man('dashsword', -.9, 2.2, 80), man('sergeant', -2, 3.6, 90, Object.assign(sergeant(), { elite: true, hp: 1.8, dmg: 0.8, name: 'The quietest man' }))],
  ] }, { id: POST, name: 'Parcel thieves', level: 17, lets: 14, respawn: 110, mark: at(YARD, 0, 3, .05), box: yard, roof: yard, bands: [
    [thief('knives', 1.4, 2.4, 90), thief('knives', .2, 4.2, 100), thief('dashsword', -1.4, 2.6, 90)],
    [thief('knives', 1.2, 4, 90), thief('baton', -.2, 2.3, 90), thief('dashsword', -1.6, 3.9, 80)],
  ] }, { id: WATCH, name: 'Night watch', level: 18, lets: 15, hard: true, respawn: 90, mark: beat, box: way, roof: way, walks: { by: { x: turns.x - beat.x, y: 0, z: turns.z - beat.z }, pace: 1.15, notices: 6 }, bands: [[guard('baton', 0, -.6), guard('rifle', .6, .7)]] }],
  jobs: [
    { id: 'letter-walk.quiet', name: 'Let them wave', text: 'Beat the men who are paid to keep it quiet', of: 3, counts: (f: Foe): boolean => f.den === QUIET, at: at(N, -.5, 3, .05) },
    workOf('letter-walk.letter', 'You have to write', 'Take her letter to the letter room', { kind: 'bring', take: { at: at(17, -.1, 3.7, .05), word: 'Take her letter' }, give: { at: card.spots.letters!.at, word: 'Hand it in' }, to: 'Hand it in at the letter room' }),
    { id: 'letter-walk.parcels', name: 'Somebody packed that', text: 'Beat the men who open the parcels', of: 3, counts: (f: Foe): boolean => f.den === POST, at: at(YARD, 0, 3, .05) },
  ],
};
