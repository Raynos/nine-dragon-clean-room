// West Market as a place of fights: who bothers its porters. One gang takes toll where the bridge lands, in sight of whoever comes over it, and one empties
// loads further south. Luk is weaker for each that has been beaten once (visit.won.camps).
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Camp, Ground } from '../../zone/grounds';
import { ROAD } from './where';

const TOLL = 'west-market.toll', LOADS = 'west-market.loads', PI = Math.PI;
/** he comes over the bridge from the east, and down the road from the north */
const EAST = PI / 2, NORTH = PI;
type Mid = { x: number; z: number };
const toll: Mid = { x: -217.6, z: 137.6 }, loads: Mid = { x: -224.7, z: 162.6 };
const at = (m: Mid, x: number, z: number) => ({ x: m.x + x, y: ROAD + 0.05, z: m.z + z });
const man = (m: Mid, facing: number) => (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: at(m, x, z), facing }), t = man(toll, EAST), l = man(loads, NORTH);
/** `m` round its middle: far enough that whoever comes near is seen, and no further than the open road */
const camp = (id: string, name: string, m: Mid, round: number, more: Pick<Camp, 'level' | 'respawn' | 'bands'>): Camp => ({ id, name, mark: at(m, 0, 0), box: { min: { x: m.x - round, y: ROAD - 1.5, z: m.z - round }, max: { x: m.x + round, y: ROAD + 2.5, z: m.z + round } }, ...more });
const from = (den: string) => (f: Foe): boolean => f.den === den;

export const zone: Ground = {
  id: 'west-market', name: 'West Market', levels: [1, 4],
  // (a camp's level is the highest it gets: it grows with him up to that, and is never above him)
  camps: [
    camp(TOLL, 'Bridge toll', toll, 5.5, { level: 3, respawn: 60, bands: [
      [t('cleaver', 0.6, -1.5), t('cleaver', 0.8, 1.4), t('runner', -1.4, 0.2)],
      [t('tollgun', -1.8, 0.4), t('cleaver', 0.7, -1.2), t('docker', 0.4, 1.6), t('cleaver', -0.6, -2.4)],
    ] }),
    camp(LOADS, 'Load thieves', loads, 5.5, { level: 4, respawn: 60, bands: [
      [l('docker', -1.5, -0.8), l('docker', 1.4, -0.4), l('runner', 0, 1.6)],
      [l('docker', 0.2, -1.2), l('cleaver', -1.8, 0.5), l('cleaver', 1.8, 0.7), l('runner', 0.1, 2.2)],
    ] }),
  ],
  rares: [],
  jobs: [
    { id: 'west-market.free-bridge', name: 'Nobody pays here', text: 'Beat the gang at the bridge', of: 3, counts: from(TOLL), at: at(toll, 0, 0) },
    { id: 'west-market.whole-loads', name: 'Hands off the loads', text: 'Beat the men who empty them', of: 3, counts: from(LOADS), at: at(loads, 0, 0) },
    { id: 'west-market.seven', name: 'Room for the porters', text: 'Beat anyone who bothers them', of: 7, counts: (f) => f.den === TOLL || f.den === LOADS, at: at(loads, 0, 0) },
  ],
};
