// Goodnight Bridge as a place of fights. In the east, at the end of the hall, hired blades have settled among the furniture that waits for the show. In the west a
// crew has taken the yard and what falls into the net below it, and two of the set's guards walk the street up to the red gate, so that nobody looks for nothing.
// Between the gate and the furniture it stays quiet: that is where the show's people work, and where one looks down at the screen. Tsui's fight is not here.
// Nobody here is made weaker for whoever comes early: the map has warned him.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { workOf, type Ground } from '../../zone/grounds';
import { card } from './card';
import { ROBE } from './cart';
import { LOFT } from './loft-where';
import { people } from './people';
import { DECK, HOMES, MID, NET, YARD, spot } from './where';

const BLADES = 'goodnight-bridge.blades', RAD = Math.PI / 180, X = 23, HX = 6.6, HQ = 3.4, IN_NET = .05 - NET.down;
const at = (x: number, q: number, up = .05): { x: number; y: number; z: number } => { const [a, y, z] = spot(x, q, up); return { x: a, y, z }; };
/** he comes from the west, so that is where they look */
const man = (id: string, x: number, q: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(X + x, q), facing: -90 * RAD });
const from = (f: Foe): boolean => f.den === BLADES;
/** The net crew in the yard: the man with the long pole looks to the street, his back to the net. */
const CREW = 'goodnight-bridge.crew', GUARDS = 'goodnight-bridge.guards', YX = (YARD.x0 + YARD.x1) / 2, YQ = -6.2;
const NET_MAN = { ...OWN.spear!, look: 'net-man', elite: true, name: 'Net man', hp: OWN.spear!.hp * 4, dmg: 1.6 }, HOOK = { ...OWN.hookman!, look: 'smocks' }, STRONG = { ...OWN.docker!, look: 'smocks' };
const crew = (own: DenFoe['own'], x: number, q: number): DenFoe => ({ kind: 'cleaver_boy', own, at: at(YX + x, YQ + q), facing: 0 });
/** Only the yard itself, not the street before it: whoever just comes by on the main way, five levels below them, is left alone. */
const GROUND = { min: { x: YARD.x0, y: DECK - 1, z: MID - 9.8 }, max: { x: YARD.x1, y: DECK + 2.6, z: MID - 3.4 } };
/** The main quest leads along this street at levels 15 and 16, and there is no other: up to this level the blades and the guards let him by, until he strikes */ const BY = 17;
/** the guards' street: from here to the east, and back */
const BEAT = { x: -77, q: .6, long: 15 } as const, guard = (id: string, x: number, q: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(BEAT.x + x, BEAT.q + q), facing: 90 * RAD });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [19, 20], fixed: true, people, rares: [], keepers: ['tea'], quiet: [at(-7, 5), /* (Tsui's loft: the set guards ran after him up the stair and into her fight. Two metres over the boards, so that the street under it is no quiet ground) */ { x: (LOFT.x0 + LOFT.x1) / 2, y: LOFT.floor + 2, z: (LOFT.z0 + LOFT.door) / 2 }],
  camps: [{ id: BLADES, name: 'Hired blades', level: 19, lets: BY, respawn: 120, mark: at(X, 0), box: { min: { x: X - HX, y: DECK - 1, z: MID - HQ }, max: { x: X + HX, y: DECK + 2.6, z: MID + HQ } }, bands: [
    [man('knives', -3, .8), man('spear', -.4, -1.4), man('dashsword', 2.6, .7)],
    [man('dashsword', -3, -1), man('spear', -.4, 1.4), man('spear', 2.6, -1.1)],
  ] },
  { id: CREW, name: 'Net crew', level: 20, respawn: 90, mark: at(YX, YQ), box: GROUND, bands: [
    [crew(NET_MAN, 0, -.6), crew(HOOK, -1.9, .9), crew(STRONG, 1.7, 1)],
    [crew(NET_MAN, 0, -.6), crew(STRONG, -1.8, 1), crew(HOOK, 1.8, .8)],
  ] },
  { id: GUARDS, name: 'Set guards', level: 19, lets: BY, hard: true, respawn: 90, mark: at(BEAT.x, BEAT.q), walks: { by: { x: BEAT.long, y: 0, z: 0 }, pace: 1.15, notices: 6 }, box: { min: { x: BEAT.x - 2.2, y: DECK - 1, z: MID - 3 }, max: { x: BEAT.x + BEAT.long + 2.2, y: DECK + 2.6, z: MID + 3 } }, bands: [[guard('baton', 0, 0), guard('marksman', -1.5, -1.3)]] }],
  jobs: [{ id: 'goodnight-bridge.props', name: 'Out of the prop store', text: 'Beat the hired blades under the studio', of: 3, counts: from, at: at(X, 0) },
    workOf('goodnight-bridge.robe', 'What the wind took', 'Fetch the red robe out of the net', { kind: 'bring', take: { at: at(ROBE.x, ROBE.q, IN_NET), word: 'Take the robe' }, give: { at: at(-31.2, .9), word: 'Hand it over' }, to: 'Bring it to the wardrobe hand' }),
    { id: CREW, name: 'What falls is theirs', text: 'Beat the net crew in the yard', of: 3, counts: (f) => f.den === CREW, at: at(YX, YQ) },
    { id: 'goodnight-bridge.net-man', name: 'The man with the long pole', text: 'Beat the net man', of: 1, counts: (f) => f.den === CREW && f.rank === 'elite', at: at(YX, YQ) },
    { id: GUARDS, name: 'Everybody may look', text: 'Beat the set guards on their walk', of: 2, counts: (f) => f.den === GUARDS, at: at(BEAT.x, BEAT.q) }],
  spots: { ...card.spots, tea: { at: at(-9.6, 4.05), facing: 0 }, 'tea-keeper': { at: at(-9.6, 6), facing: 180 * RAD } },
  finds: { views: [{ id: 'low-roof', name: 'Over the gap', on: { at: at(-52.6, 8.3, HOMES[0]!.top - DECK + .05), facing: 0 }, from: -65 * RAD, to: 60 * RAD, shows: 75, down: .38 }], hidden: [
    { id: 'net-south', look: 'satchel', on: { at: at(4.5, 11.4, IN_NET), facing: 90 * RAD }, holds: { pockets: 14 } },
    { id: 'net-north', look: 'bundle', paint: 'red', on: { at: at(-24, -11.4, IN_NET), facing: 90 * RAD }, holds: { pockets: 12 } },
    { id: 'north-walk', look: 'cane-case', on: { at: at(20, -9.1), facing: 90 * RAD }, holds: { pockets: 16 } },
    { id: 'under-the-house', look: 'valise', on: { at: at(-56.2, 11.4, IN_NET), facing: 180 * RAD }, holds: { pockets: 14 } },
    { id: 'net-yard', look: 'kitbag', on: { at: at(-82.4, -11.4, IN_NET), facing: 0 }, holds: { pockets: 16 } },
    { id: 'far-gate', look: 'parcels', on: { at: at(-93.4, 2.55), facing: 180 * RAD }, holds: { pockets: 12 } },
  ] },
};
