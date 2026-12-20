import { world, type District } from '../../ground/atlas';
import { vec } from '../../ground/city';
import type { P3 } from '../build';

const at = (p: P3) => vec(world(p));
export const ESCAPE = {
  seal: at([46.5, -20, 17]),
  release: at([9, -60, 53.6]),
  clutch: at([9, -60, 55.22]),
  passengers: at([-61, -43.65, -14.5]),
  stairs: at([-12, -60, 53]),
  repairTop: at([-12, -44, 19]),
  worksTop: at([-19, -35, 47]),
  upperStair: at([43, -35, 46]),
  han: at([-88.2, 1.75, 57.2]),
  clothWay: at([-88, 5, 17.5]),
  chalk: at([-84.4, 0, -29.2]),
  chalkWay: at([-45.5, 11, -18]),
  chalkRoof: at([-19.5, 11, -18]),
  pa: { x: 0, y: 0, z: .45 },
  stops: [
    { district: 'ward', at: at([49.5, -20, 20]), on: 'taiping-ward/W1' },
    { district: 'steps', at: at([49.5, -20, 66.6]), on: 'eighteen-steps/E5' },
    { district: 'market', at: at([-88, .24, 70]), on: 'west-market/K5' },
    { district: 'square', at: at([-76.2, 0, -27.4]), on: 'dragon-gate-square/S1' },
    { district: 'station', at: at([13, 0, -7.4]), on: 'through-tower-station/T1' },
  ] satisfies { district: District; at: ReturnType<typeof at>; on: string }[],
  breaks: [
    { id: 'pressure-stair', at: at([45, -20, 17]), axis: 'x', half: 1.95, after: 1 },
    { id: 'pipe-gate', at: at([-22, -30, -14.5]), axis: 'x', half: 4.48, after: 1 },
    { id: 'ward-bridge', at: at([50, -20, 62]), axis: 'z', half: 1.97, after: 2 },
    { id: 'steps-gate', at: at([-88, 0, 72]), axis: 'z', half: 3.94, after: 3 },
    { id: 'market-passage', at: at([-76, 0, -24]), axis: 'z', half: 2.42, after: 4 },
  ],
  hanGate: { id: 'han-shutter', at: at([-88, 2, 53.5]), axis: 'z', half: 3.97 },
  evacuationGates: [
    { id: 'warm-row-grille', at: at([-62, -44, -14.5]), axis: 'x', half: 4.48 },
    { id: 'pipe-grille', at: at([-22, -30, -14.5]), axis: 'x', half: 4.48 },
  ],
  chalkGate: { id: 'chalk-ramp', at: at([-68, 0, -24]), axis: 'z', half: 1.97 },
} as const;
