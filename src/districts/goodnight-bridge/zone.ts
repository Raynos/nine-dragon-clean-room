// The first piece of Goodnight Bridge as a place of fights. Hired blades have settled at the east end of the hall, among the furniture that waits for the
// show. Between them and the gap it stays quiet: that is where the show's people work, and where one looks down at the screen. Tsui's fight is not here.
// Nobody here is made weaker for whoever comes early: the map has warned him. At their own level four at once were too many (a careful player fell after
// 18 s with two of them down), so they are three, one of each kind.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { DECK, HOMES, MID, NET, spot } from './where';

const BLADES = 'goodnight-bridge.blades', RAD = Math.PI / 180, X = 23, HX = 6.6, HQ = 3.4, IN_NET = .05 - NET.down;
const at = (x: number, q: number, up = .05): { x: number; y: number; z: number } => { const [a, y, z] = spot(x, q, up); return { x: a, y, z }; };
/** he comes from the west, so that is where they look */
const man = (id: string, x: number, q: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(X + x, q), facing: -90 * RAD });
const from = (f: Foe): boolean => f.den === BLADES;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [19, 20], fixed: true, people, rares: [], keepers: ['tea'], quiet: [at(-7, 5)],
  camps: [{ id: BLADES, name: 'Hired blades', level: 19, respawn: 120, mark: at(X, 0), box: { min: { x: X - HX, y: DECK - 1, z: MID - HQ }, max: { x: X + HX, y: DECK + 2.6, z: MID + HQ } }, bands: [
    [man('knives', -3, .8), man('spear', -.4, -1.4), man('dashsword', 2.6, .7)],
    [man('dashsword', -3, -1), man('knives', -.4, 1.4), man('spear', 2.6, -1.1)],
  ] }],
  jobs: [{ id: 'goodnight-bridge.props', name: 'Out of the prop store', text: 'Beat the hired blades under the studio', of: 3, counts: from, at: at(X, 0) }],
  spots: { ...card.spots, tea: { at: at(-9.6, 4.05), facing: 0 }, 'tea-keeper': { at: at(-9.6, 6), facing: 180 * RAD } },
  finds: { views: [{ id: 'low-roof', name: 'Over the gap', on: { at: at(-52.6, 8.3, HOMES[0]!.top - DECK + .05), facing: 0 }, from: -65 * RAD, to: 60 * RAD, shows: 75, down: .38 }], hidden: [
    { id: 'net-south', look: 'satchel', on: { at: at(4.5, 11.4, IN_NET), facing: 90 * RAD }, holds: { pockets: 14 } },
    { id: 'net-north', look: 'bundle', paint: 'red', on: { at: at(-24, -11.4, IN_NET), facing: 90 * RAD }, holds: { pockets: 12 } },
    { id: 'north-walk', look: 'cane-case', on: { at: at(20, -9.1), facing: 90 * RAD }, holds: { pockets: 16 } },
  ] },
};
