// West Market as a place of fights: who bothers its porters. One gang takes toll where the bridge lands, in sight of whoever comes over it, and one empties
// loads further south. Luk is weaker for each that has been beaten once (visit.won.camps).
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { sergeant } from '../../kit/sergeant';
import type { Camp, Ground } from '../../zone/grounds';
import { finds } from './finds';
import { KITCHENS } from './kitchens';
import { PORTERS } from './porters';
import { TOLL, TOLL_BACK } from './toll';
import { ROAD } from './where';

const LOADS = 'west-market.loads', PATROL = 'west-market.patrol', PI = Math.PI;
/** he comes over the bridge from the east, and down the road from the north */
const EAST = PI / 2, NORTH = PI;
type Mid = { x: number; z: number };
const toll: Mid = { x: -217.6, z: 137.6 }, loads: Mid = { x: -224.7, z: 162.6 }, beat: Mid = { x: -205.6, z: 77.6 };
const at = (m: Mid, x: number, z: number) => ({ x: m.x + x, y: ROAD + 0.05, z: m.z + z });
const man = (m: Mid, facing: number) => (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(m, x, z), facing }), t = man(toll, EAST), l = man(loads, NORTH), p = man(beat, NORTH);
/** the patrol goes north from Luk's yard to the shutter, and back */
const BY = { x: 8.3, y: 0, z: -26.8 };
/** `m` round its middle: far enough that whoever comes near is seen, and no further than the open road */
const camp = (id: string, name: string, m: Mid, round: number, more: Pick<Camp, 'level' | 'respawn' | 'bands'>): Camp => ({ id, name, mark: at(m, 0, 0), box: { min: { x: m.x - round, y: ROAD - 1.5, z: m.z - round }, max: { x: m.x + round, y: ROAD + 2.5, z: m.z + round } }, ...more });
const from = (den: string) => (f: Foe): boolean => f.den === den;

export const zone: Ground = {
  id: 'west-market', name: 'West Market', levels: [1, 4],
  inside: KITCHENS.map(q => q.inside!),
  // (a camp's level is the highest it gets: it grows with him up to that, and is never above him)
  camps: [
    camp(TOLL, 'Bridge toll', toll, 5.5, { level: 3, respawn: TOLL_BACK, bands: [
      [t('cleaver', 0.6, -1.5), t('cleaver', 0.8, 1.4), t('runner', -1.4, 0.2)],
      [t('tollgun', -1.8, 0.4), t('cleaver', 0.7, -1.2), t('docker', 0.4, 1.6), t('cleaver', -0.6, -2.4)],
    ] }),
    camp(LOADS, 'Load thieves', loads, 5.5, { level: 4, respawn: 60, bands: [
      [l('docker', -1.5, -0.8), l('docker', 1.4, -0.4), l('runner', 0, 1.6)],
      [l('docker', 0.2, -1.2), l('cleaver', -1.8, 0.5), l('cleaver', 1.8, 0.7), l('runner', 0.1, 2.2)],
    ] }),
    { id: PATROL, name: 'Company patrol', level: 4, hard: true, respawn: 90, mark: at(beat, 0, 0), walks: { by: BY, pace: 1.25, notices: 7.5 }, box: { min: { x: -211, y: ROAD - 1.5, z: 45 }, max: { x: -192.5, y: ROAD + 2.5, z: 81 } },
      bands: [[{ kind: 'cleaver_boy', own: Object.assign(sergeant(), { elite: true, name: 'Patrol sergeant', /* (as mission 1 has him he is too much with two guards beside him) */ hp: 1.6, dmg: 0.8 }), at: at(beat, 0, 0), facing: NORTH }, p('baton', -1.4, 1.6), p('baton', 1.2, 1.9)]] },
  ],
  rares: [
    // (he runs up to 17 m from there; the patrol comes by, so the two take turns)
    { id: 'next-week', name: 'Next Week', from: 0, to: 24, days: 6, at: ['shutter'], level: 3, foe: { kind: 'cleaver_boy', variant: 'next_week', facing: 0 }, spots: { shutter: { x: -197.7, y: ROAD + 0.05, z: 44.6 } } },
  ], finds, races: [PORTERS],
  jobs: [
    { id: 'west-market.free-bridge', name: 'Nobody pays here', text: 'Beat the gang at the bridge', of: 3, counts: from(TOLL), at: at(toll, 0, 0) },
    { id: 'west-market.whole-loads', name: 'Hands off the loads', text: 'Beat the men who empty them', of: 3, counts: from(LOADS), at: at(loads, 0, 0) },
    { id: 'west-market.badge', name: 'No badge in the market', text: 'Beat whoever leads the patrol', of: 1, counts: (f) => f.den === PATROL && f.rank === 'elite', at: at(beat, 0, 0) },
    { id: 'west-market.seven', name: 'Room for the porters', text: 'Beat anyone who bothers them', of: 7, counts: (f) => f.den === TOLL || f.den === LOADS, at: at(loads, 0, 0) },
  ],
};
