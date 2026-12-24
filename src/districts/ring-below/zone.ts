// What there is to do on the three turns below the wards: two gangs in two stores, a cup of something bitter, sheets for the ward, and what people have hidden.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people } from './people';
import { mark, turnOf } from './where';

const RUNNERS = 'ring-below.runners', RAZORS = 'ring-below.razors', RAD = Math.PI / 180, ROUND = 5;
const around = (bay: number) => { const m = mark(bay, -.6, -1.4, 0).at; return { m, box: { min: { x: m.x - ROUND, y: m.y - 1.5, z: m.z - ROUND }, max: { x: m.x + ROUND, y: m.y + 2.6, z: m.z + ROUND } }, roof: { min: { x: m.x - 9, y: m.y - 2.6, z: m.z - 9 }, max: { x: m.x + 9, y: m.y + 2.6, z: m.z + 9 } } }; };
/** they look out of the store at whoever comes down the steps */
const man = (bay: number) => (id: string, x: number, z: number, turn = 25): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], ...mark(bay, x, z, turn) });
const herb = man(-54), hair = man(-78), A = around(-54), B = around(-78), BOSS = { ...OWN.knives!, elite: true, name: 'Razor hand', hp: OWN.knives!.hp * 2.5, dmg: 1.2 }, out = (bay: number): number => turnOf(bay) * RAD;
export const zone: Ground = {
  id: card.id, name: card.name, levels: [13, 15], spots: card.spots, people, keepers: ['tea'], rares: [], quiet: [card.spots.tea!.at],
  camps: [
    { id: RUNNERS, name: 'Herb runners', level: 14, respawn: 80, mark: A.m, roof: A.roof, box: A.box, bands: [[herb('runner', -1.2, -1.2), herb('docker', .6, -1.6), herb('hookman', -.4, -3.4)], [herb('docker', -.8, -1.4), herb('runner', .8, -2.4), herb('torch', -1.4, -3.2)]] },
    { id: RAZORS, name: 'Razor gang', level: 15, respawn: 90, mark: B.m, roof: B.roof, box: B.box, bands: [[hair('knives', -1.1, -1.2), hair('knives', .5, -1.5), hair('runner', -.3, -3.2)], [{ ...hair('knives', -.5, -2.4), own: BOSS }, hair('runner', -1.3, -1.1), hair('knives', .7, -1.4)]] },
  ],
  jobs: each<Job>(card.id, 'contract', {
    [RUNNERS]: (id) => ({ id, name: 'Short weight', text: 'Beat the runners in the herb store', of: 3, counts: (f) => f.den === RUNNERS, at: A.m }),
    [RAZORS]: (id) => ({ id, name: 'Closer than a shave', text: 'Beat the razor gang on the lowest turn', of: 3, counts: (f) => f.den === RAZORS, at: B.m }),
    'ring-below.sheets': (id) => workOf(id, 'Clean by tonight', 'Fetch the ward\'s sheets from the laundry', { kind: 'bring', take: { at: mark(-31, .2, -1.0, 180).at, word: 'Take the sheets' }, give: { at: mark(-15, -1.2, 1.3, 180).at, word: 'Hand them over' }, to: 'Bring them up to the wards\' gate' }),
  }),
  finds: { views: [{ id: 'hollow', name: 'The hollow', on: card.spots.view!, from: out(-58) - .7, to: out(-58) + .7, shows: 50, down: .5 }], hidden: [
    { id: 'behind-the-coppers', look: 'bundle', on: mark(-39, 1.3, -5.0, 180), holds: { pockets: 12 } }, { id: 'under-the-trays', look: 'satchel', on: mark(-48, 1.2, -4.6, 180), holds: { pockets: 12 } },
    { id: 'in-the-store', look: 'cane-case', on: mark(-54, -1.2, -5.0, 180), holds: { pockets: 14 } }, { id: 'among-the-heads', look: 'keepsake-box', on: mark(-77, 1.1, -4.6, 180), holds: { pockets: 14 } }, { id: 'lowest-room', look: 'kitbag', on: mark(-84, 1.1, -4.4, 180), holds: { pockets: 12 } },
  ] },
};
