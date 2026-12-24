// The ropemakers' street as a place of its own in his save: coil thieves at the deck's end, before the stair, and a counter for hooks and harness in the yard.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { DECK, MID } from '../goodnight-bridge/where';
import { card } from './card';
import { people } from './people';
import { FROM, ROW, STAIR, TERRACE } from './where';

const THIEVES = 'goodnight-bridge-west.thieves', RAD = Math.PI / 180, X = -172.6, Q = 1.6;
const at = (x: number, q: number, up = .05) => ({ x, y: DECK + up, z: MID + q });
/** they look down the street, out of which somebody may come */
const man = (id: string, x: number, q: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(X + x, Q + q), facing: 90 * RAD });
/** he carries what the others only roll */
const HEAD = { ...OWN.docker!, elite: true, name: 'Coil carrier', hp: OWN.docker!.hp * 2 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [15, 17], fixed: true, spots: card.spots, people, keepers: ['smith'], rares: [], quiet: [card.spots.smith!.at],
  camps: [{ id: THIEVES, name: 'Coil thieves', level: 16, /* (they stand across the only street to the Hanging Village: up to this level they let one by, until he strikes) */ lets: 17, respawn: 90, mark: at(X, Q), box: { min: { x: FROM + .4, y: DECK - 1, z: MID - 6.4 }, max: { x: -167.6, y: DECK + 2.6, z: MID + 7.6 } }, bands: [
    [man('hookman', -.6, -2.2), man('docker', -1.4, 1.6), man('runner', 1.4, .4)],
    [{ ...man('docker', -.8, 0), own: HEAD }, man('knives', 1.1, -1.8), man('hookman', .9, 2)],
  ] }],
  jobs: each<Job>(card.id, 'contract', {
    [THIEVES]: (id) => ({ id, name: 'Not a yard of it', text: 'Beat the coil thieves at the deck\'s end', of: 3, counts: (f) => f.den === THIEVES, at: at(X, Q) }),
    'goodnight-bridge-west.coil': (id) => workOf(id, 'A coil for the cliff', 'Fetch a coil from the great wheel', { kind: 'bring', take: { at: at(-144.4, 5.9), word: 'Take the coil' }, give: { at: { x: STAIR.end + 1.3, y: STAIR.half + .05, z: STAIR.lower[1] - 1.4 }, word: 'Hand it over' }, to: 'Bring it halfway down the stair' }),
  }),
  finds: { views: [{ id: 'yard', name: 'The ropemakers\' yard', on: { at: at(-145.6, 9.1), facing: 0 }, from: -60 * RAD, to: 60 * RAD, shows: 75, down: .3 }, { id: 'head', name: 'The end of the bridge', on: { at: at(-178.6, -2.4), facing: -90 * RAD }, from: 150 * RAD, to: 250 * RAD, shows: 40, down: .3 }], hidden: [
    { id: 'behind-the-drums', look: 'satchel', on: { at: at(-139.4, 9.3), facing: 180 * RAD }, holds: { pockets: 14 } },
    { id: 'half-way', look: 'kitbag', on: { at: { x: -190.9, y: STAIR.half + .05, z: -66.2 }, facing: 90 * RAD }, holds: { pockets: 14 } },
    { id: 'end-of-the-row', look: 'bundle', on: { at: { x: TERRACE.x0 + .5, y: ROW + .05, z: TERRACE.z0 + .6 }, facing: 90 * RAD }, holds: { pockets: 14 } },
    { id: 'north-corner', look: 'cane-case', on: { at: at(-169.4, -9.3), facing: 0 }, holds: { pockets: 16 } },
  ] },
};
