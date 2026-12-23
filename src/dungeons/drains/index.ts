// The Drains as a free place of its own, entered by a hatch (src/zone/places/the-drains.ts). So far its first room. Its gangs keep their level, 12, and stay
// beaten for half an hour, also when he goes out or shuts the page: whoever comes back finds the rooms behind him empty.
import { OneGame } from '../../../pages/one/game';
import type { Screen } from '../../../pages/one/stage';
import type { Free, Host } from '../../../pages/one/types';
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';
import { air } from './air';
import { build, SPOTS } from './look';
import { water } from './water';
import { DEEP, v } from './where';

export const LEVEL = 12;
const FRONT = 'drains.front', MIDDLE = 'drains.middle', SLUICE = 'drains.sluice', HALF_AN_HOUR = 1800;
const man = (id: string, x: number, z: number, y = 0): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: v(x, y + 0.05, z), facing: Math.PI }), from = (den: string) => (f: Foe): boolean => f.den === den;
export const ground: Ground = {
  id: 'the-drains', name: 'The Drains', levels: [LEVEL, LEVEL], fixed: true, closed: true, rares: [], spots: SPOTS,
  camps: [
    // the hook men stand where their line pulls him down into the channel
    { id: FRONT, name: 'Drain thieves', level: LEVEL, respawn: HALF_AN_HOUR, mark: v(0, DEEP + 0.05, 15), box: { min: v(-5, DEEP - 1, 8), max: v(5, 2.5, 20.5) }, bands: [
      [man('docker', 3.6, 14), man('hookman', -3.6, 19.6), man('lampbreaker', 3.7, 19)],
      [man('docker', 3.6, 14), man('torch', -3.6, 19.6), man('hookman', 3.7, 19)],
    ] },
    { id: MIDDLE, name: 'Drain thieves', level: LEVEL, respawn: HALF_AN_HOUR, mark: v(0, DEEP + 0.05, 27), box: { min: v(-5, DEEP - 1, 22), max: v(5, 2.5, 33.5) }, bands: [
      [man('torch', -3.6, 26), man('hookman', 3.7, 32), man('hookman', -3.6, 32)],
      [man('docker', -3.6, 26), man('lampbreaker', 3.7, 32), man('hookman', -3.6, 32)],
    ] },
    { id: SLUICE, name: 'Sluice crew', level: LEVEL, hard: true, respawn: HALF_AN_HOUR, mark: v(0, 0.05, 38.8), box: { min: v(-5, DEEP - 1, 35), max: v(5, 2.5, 41) }, bands: [[man('winchman', 0, 39.4), man('docker', -3.4, 38)]] },
  ],
  jobs: [
    { id: 'drains.front', name: 'The main drain', text: 'Beat the thieves in the drain', of: 6, counts: (f) => f.den === FRONT || f.den === MIDDLE, at: v(0, 0.05, 20) },
    { id: 'drains.sluice', name: 'Shut the sluice', text: 'Beat the crew at the sluice', of: 2, counts: from(SLUICE), at: v(0, 0.05, 38.8) },
  ],
  finds: { views: [], hidden: [{ id: 'mouth', look: 'cash-box', holds: { base: 'plate-coat', grade: 2 } }] },
  ways: [{ id: 'hatch', from: 'hatch', name: 'the street', to: 'city', spot: 'black-streets/hatch' }],
};
const open = async (host: Host): Promise<OneGame> => OneGame.open('drains', host.screen as unknown as Screen, build(), host.drift, host.input, host.told, 'start');
export const free: Free = {
  place: 'drains', mark: SPOTS.start, open, spot: (name) => SPOTS[name as keyof typeof SPOTS] ?? null, sounds: { mission: 'drains', place: 'drains' }, ground,
  async opens(game) { game.extras.add(water(game)); game.extras.add(air(game, [FRONT, MIDDLE])); }, rise: () => SPOTS.start,
};
