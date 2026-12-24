// The Drains, a dungeon for level 12 (its measures: where.ts): who is in it and what there is to do, in its own metres. src/districts/the-drains lays it into the rock behind Black Streets, with an open
// hatch and no load. Its gangs stay beaten for half an hour, also when he goes out or shuts the page: whoever comes back finds the rooms behind him empty.
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';
import { SPOTS } from './look';
import { CISTERN, DEEP, DRY, HALL, WHEEL, v } from './where';

export const LEVEL = 12;
export const FRONT = 'drains.front', MIDDLE = 'drains.middle', POOL = 'drains.pool', CHIEF = 'drains.chief'; const HALF_AN_HOUR = 1800;
const man = (id: string, x: number, z: number, y = 0, facing = Math.PI): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: v(x, y + 0.05, z), facing }), from = (den: string) => (f: Foe): boolean => f.den === den;
/** The winch man of the sluice, half as hard again to bring down (he is an elite already; the foundry's has as much): he throws both his hooks and hauls them home, and whenever nobody keeps him busy he goes to the wheel and lets the water into his own hall */
const MASTER = { ...OWN.winchman!, name: 'Sluice Master', elite: true, hp: OWN.winchman!.hp * 1.5, dmg: 1.1 };
export const ground: Ground = {
  id: 'the-drains', name: 'The Drains', levels: [LEVEL, LEVEL], fixed: true, /* whoever loses to a gang finds it there again, whole: it went for half an hour, and with the Sluice Master gone his gates opened */ closed: true, rares: [], spots: SPOTS,
  camps: [
    // the hook men stand where their line pulls him down into the channel
    { id: FRONT, name: 'Drain thieves', level: LEVEL, respawn: HALF_AN_HOUR, mark: v(0, DEEP + 0.05, 15), box: { min: v(-5, DEEP - 1, 8), max: v(5, 2.5, 20.5) }, bands: [
      [man('docker', 3.6, 14), man('hookman', -3.6, 19.6), man('lampbreaker', 3.7, 19)],
      [man('docker', 3.6, 14), man('torch', -3.6, 19.6), man('hookman', 3.7, 19)],
    ] },
    { id: MIDDLE, name: 'Drain thieves', level: LEVEL, respawn: HALF_AN_HOUR, mark: v(0, DEEP + 0.05, 29), box: { min: v(-5, DEEP - 1, 22), max: v(5, 2.5, 40) }, bands: [
      [man('torch', -3.6, 26), man('hookman', 3.7, 32), man('hookman', -3.6, 34)],
      [man('docker', -3.6, 26), man('lampbreaker', 3.7, 32), man('hookman', -3.6, 34)],
    ] },
    { id: POOL, name: 'Cistern crew', level: LEVEL, respawn: HALF_AN_HOUR, mark: v(5, 0.05, 55), box: { min: v(CISTERN.x0, DEEP - 1, CISTERN.z0), max: v(CISTERN.x1, 2.5, CISTERN.z1) }, bands: [
      [man('docker', 3, 63), man('torch', 14.3, 53), man('hookman', -4.4, 56), man('lampbreaker', 14.3, 61.6)],
      [man('docker', 14.3, 54), man('docker', -4.4, 60), man('hookman', 6, 63.2), man('torch', 14.3, 61.6)],
    ] },
    { id: CHIEF, name: 'Sluice Master', level: LEVEL, hard: true, respawn: HALF_AN_HOUR, mark: v(WHEEL.x, DRY + 0.05, 12.4), box: { min: v(HALL.x0, DEEP - 1, HALL.z0), max: v(HALL.x1, 3, HALL.z1) }, bands: [[{ ...man('winchman', WHEEL.x, 12.2, DRY, 0), own: MASTER }]] },
  ],
  jobs: [
    // (one for each gang: they come back only after half an hour, so one contract for both was stuck for whoever had beaten the first without it)
    { id: 'drains.front', name: 'The main drain', text: 'Beat the thieves in the drain', of: 3, counts: from(FRONT), at: v(0, 0.05, 15) },
    { id: 'drains.middle', name: 'Further down the drain', text: 'Beat the gang before the cistern', of: 3, counts: from(MIDDLE), at: v(0, 0.05, 29) },
    { id: 'drains.sluice', name: 'Shut the sluice', text: 'Beat the Sluice Master', of: 1, counts: from(CHIEF), at: v(WHEEL.x, 0.05, 14) },
  ],
  finds: { views: [], hidden: [
    { id: 'mouth', on: SPOTS['find mouth'], look: 'cash-box', holds: { base: 'plate-coat', grade: 2 } }, { id: 'chest', on: SPOTS['find chest'], look: 'cash-box', holds: { base: 'steel-shoulder-plate', grade: 3 } }, { id: 'crate', on: SPOTS['find crate'], look: 'satchel', holds: { pockets: 5 } },
  ] },
};
