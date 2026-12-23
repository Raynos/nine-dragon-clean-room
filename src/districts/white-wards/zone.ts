// What there is to do in the first street of the White Wards. The company's men stand in the yard at its upper end with a list of names, and whoever is on
// it finds that the clinic has no bed for them (story/camp-kinds.json, company-gate).
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';
import { card } from './card';
import { RAD, mark, turnOf } from './where';

const LIST = 'white-wards.list', M = mark(12, -0.4, -1.8, 0).at, ROUND = 5;
/** the yard, and the walk before it from two bays below to the white door: steps, no holes */
const FLOOR = { min: { x: M.x - 4.8, y: M.y - 2.6, z: M.z - 9 }, max: { x: M.x + 9, y: M.y + 2.6, z: M.z + 9 } };
/** they look out of the yard at whoever comes up the steps */
const man = (id: string, x: number, z: number, turn = -30): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], ...mark(12, x, z, turn) });
const out = (turnOf(6) + 0) * RAD;
export const zone: Ground = {
  id: 'white-wards', name: 'White Wards', levels: [13, 15], spots: card.spots, keepers: ['tea'], rares: [],
  camps: [{ id: LIST, name: 'Names on a list', level: 14, respawn: 75, mark: M, /* (the city's own ways know neither the yard nor the ring: without a floor of their own they are gone in the first tick) */ roof: FLOOR, box: { min: { x: M.x - ROUND, y: M.y - 1.5, z: M.z - ROUND }, max: { x: M.x + ROUND, y: M.y + 2.6, z: M.z + ROUND } }, bands: [
    [man('baton', -1.4, -1.2), man('shield', 0.5, -1.0), man('baton', -0.6, -2.7), man('baton', 1.2, -4.2)],
    [man('shield', -0.9, -1.0), man('baton', 0.9, -1.8), man('baton', -1.6, -3.0), man('grenade', 0.6, -4.4)],
  ] }],
  jobs: [{ id: 'white-wards.list', name: 'Names on a list', text: 'Beat the company\'s men in the yard', of: 4, counts: (f) => f.den === LIST, at: M }],
  breaths: [{ id: 'white-wards.bag', name: 'Twelve breaths', word: 'Take the bag', start: card.spots.bag!.at, facing: card.spots.bag!.facing, of: 12 }],
  finds: {
    views: [{ id: 'arch', name: 'The tooth, the eye and the foot', on: card.spots.view!, from: out - 0.7, to: out + 0.7, shows: 45, down: 0.12 }],
    hidden: [{ id: 'behind-desk', look: 'parcels', on: card.spots['find 1']!, holds: { pockets: 5 } }, { id: 'yard', look: 'kitbag', paint: 'olive', on: card.spots['find 2']!, holds: { base: 'step-boots', grade: 2 } }],
  },
};
