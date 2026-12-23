// What there is to do on the Kite Roofs: a gang that takes toll at the foot of the stair to the red bridge, the contract to be rid of it, tea across the
// street, what lies on the roofs and in the net, and the race through the winds. The fight on the ridge and its mission are not here.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { finds } from './finds';
import { people } from './people';
import { RACE } from './race';
import { STREET } from './where';

const TOLL = 'kite-roofs.toll', RAD = Math.PI / 180;
/** on the street, south of the first step: whoever wants to go up has to come by here */
export const FOOT = { x: 174, z: -122.6 } as const;
const at = (x: number, z: number) => ({ x: FOOT.x + x, y: STREET + .05, z: FOOT.z + z }), from = (f: Foe): boolean => f.den === TOLL;
const man = (id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(x, z), facing: turn * RAD });
export const zone: Ground = {
  id: card.id, name: card.name, levels: [16, 18], spots: card.spots, people, finds, races: [RACE], rares: [], keepers: ['tea'], quiet: [card.spots.tea!.at],
  camps: [{ id: TOLL, name: 'Toll stair', level: 17, respawn: 120, mark: at(0, 0), box: { min: { x: FOOT.x - 3, y: STREET - 1, z: FOOT.z - 3.6 }, max: { x: FOOT.x + 3, y: STREET + 2.5, z: FOOT.z + 3.6 } }, bands: [
    [man('knives', -1.6, -1.8, 180), man('spear', .8, -.6, 170), man('dashsword', -.2, 1.9, 180)],
    [man('spear', -1.4, -1.2, 180), man('knives', 1.2, -1.6, 190), man('knives', .2, 1.7, 180)],
  ] }],
  jobs: [{ id: 'kite-roofs.free-stair', name: 'The stair is free', text: 'Beat the gang at the bridge stair', of: 3, counts: from, at: at(0, 0) }],
};
