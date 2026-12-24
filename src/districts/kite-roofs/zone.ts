// What there is to do on the Kite Roofs: a gang that takes toll at the foot of the stair to the red bridge; one behind the houses that cuts other people's
// kites down with lines of glass; the company's two men who walk the ridge. Four contracts, two of them no fight. Tea, a tailor, what lies on the roofs and in
// the net, the race through the winds, and the rare one. The fight on the ridge in mission 16 is not here.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { people } from './people';
import { RACE } from './race';
import { POSTS, SPAN, WALK, ridge } from './ridge';
import { RARE } from './six';
import { STREET } from './where';

const TOLL = 'kite-roofs.toll', GLASS = 'kite-roofs.glass', WATCH = 'kite-roofs.watch', RAD = Math.PI / 180;
/** on the street, south of the first step: whoever wants to go up has to come by here */
export const FOOT = { x: 174, z: -122.6 } as const;
/** the yard behind the houses, under the red bridge, 17 m by 7: the lanes to the gardens begin beside it */
export const YARD = { x: 194.5, z: -126.8 } as const;
/** The patrol's beat: the straight half of the ridge, from the engine house on. From its first man so far north and back; they walk about on the boards alone */
export const BEAT = { from: { x: ridge(-184.5), y: WALK + .05, z: -184.5 }, to: { x: ridge(-203), y: WALK + .05, z: -203 } } as const;
const BOARDS = { min: { x: 178.5, y: WALK - 1, z: -205 }, max: { x: 182.1, y: WALK + 3, z: -181.5 } } as const;
const spot = (m: { x: number; z: number }, y: number) => (x: number, z: number) => ({ x: m.x + x, y, z: m.z + z }), at = spot(FOOT, STREET + .05), yard = spot(YARD, 395.05), beat = spot(BEAT.from, BEAT.from.y), from = (den: string) => (f: Foe): boolean => f.den === den;
const man = (id: string, x: number, z: number, turn: number, on = at): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: on(x, z), facing: turn * RAD });
/** He flies a kite whose line is dressed with ground glass, and cuts down everybody else's */
const cutter = (x: number, z: number, turn: number): DenFoe => { const own = OWN.knives!; return { ...man('knives', x, z, turn, yard), own: { ...own, elite: true, name: 'Kite cutter', look: 'kite-cutter', hp: own.hp * 5, dmg: 2 } }; };
/** his men, each with a folded kite on his back */
const mate = (id: 'spear' | 'dashsword', x: number, z: number, turn: number): DenFoe => ({ ...man(id, x, z, turn, yard), own: { ...OWN[id]!, look: 'folded-kites' } });
/** the seller on the street, by the first houses (people.ts) */
const SELLER = people.stands.find((p) => p.id === 'seller')!.at;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], spots: card.spots, people, finds, races: [RACE], rares: [RARE], keepers: ['tea', 'tailor'], quiet: [card.spots.tea!.at, card.spots.tailor!.at],
  camps: [{ id: TOLL, name: 'Toll stair', level: 17, respawn: 120, mark: at(0, 0), box: { min: { x: FOOT.x - 3, y: STREET - 1, z: FOOT.z - 3.6 }, max: { x: FOOT.x + 3, y: STREET + 2.5, z: FOOT.z + 3.6 } }, bands: [
    [man('knives', -1.6, -1.8, 180), man('spear', .8, -.6, 170), man('dashsword', -.2, 1.9, 180)],
    [man('spear', -1.4, -1.2, 180), man('knives', 1.2, -1.6, 190), man('knives', .2, 1.7, 180)],
  ] }, { id: GLASS, name: 'Kite cutters', level: 18, respawn: 120, mark: yard(0, 0), box: { min: { x: YARD.x - 6.5, y: 394, z: YARD.z - 3.4 }, max: { x: YARD.x + 6.5, y: 397.6, z: YARD.z + 3.4 } }, bands: [
    [cutter(1.4, 0, -90), mate('spear', -1.6, -1.6, -90), mate('dashsword', -1.9, 1.5, -100)],
    [cutter(1.6, .4, -90), mate('dashsword', -1.4, -1.8, -80), mate('spear', -1.5, 1.4, -90)],
  ] }, { id: WATCH, name: 'Roof watch', level: 17, respawn: 120, roof: BOARDS, mark: beat(0, 0), box: { min: { x: BOARDS.min.x - 1, y: WALK - 1.5, z: BOARDS.min.z }, max: { x: BOARDS.max.x + 1, y: WALK + 3, z: BOARDS.max.z } },
    walks: { by: { x: BEAT.to.x - BEAT.from.x, y: 0, z: BEAT.to.z - BEAT.from.z }, pace: 1.2, notices: 7 }, bands: [[man('baton', 0, 0, 180, beat), man('rifle', .5, 1.7, 180, beat)]] }],
  jobs: [
    { id: 'kite-roofs.free-stair', name: 'Up without paying', text: 'Beat the gang at the bridge stair', of: 3, counts: from(TOLL), at: at(0, 0) },
    workOf('kite-roofs.kite', 'A kite for the engine', 'Fetch the kite from the seller', { kind: 'bring', take: { at: { x: SELLER.x - 1.3, y: STREET + .05, z: SELLER.z }, word: 'Take the kite' }, give: { at: card.spots.top!.at, word: 'Tie it on' }, to: 'Bring it up to the wind engine' }),
    { id: 'kite-roofs.cut-kites', name: 'Cut kites', text: 'Beat whoever cuts the kites down', of: 1, counts: (f) => f.den === GLASS && f.rank === 'elite', at: yard(0, 0) },
    // (from the last post along the ridge, off it on to the wind engine's slab and across, down the footbridge)
    workOf('kite-roofs.warning', 'Wind from the north', 'Run the storm warning down the ridge', { kind: 'run', word: 'Start running', secs: 24, through: [...[...POSTS].reverse().map((p) => ({ x: p.x + 1.25, y: WALK + .05, z: p.z })), { ...SPAN[0]!, y: SPAN[0]!.y + .05 }, { ...SPAN.at(-1)!, y: SPAN.at(-1)!.y + .05 }] }),
  ],
};
