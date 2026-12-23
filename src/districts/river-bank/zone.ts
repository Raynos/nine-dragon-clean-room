// The river's bank between Riverside and the Foundry as a place of its own in his save. Halfway along it three stand before the numbered shops, whose owners have gone home, and cut the shutters open.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import type { Ground } from '../../zone/grounds';

const SHUTTERS = 'river-bank.shutters', M = { x: -52.6, y: 64.05, z: 20.5 } as const, ROUND = 7;
/** he comes down the bank from the quay */
const man = (id: string, x: number, z: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], at: { x: M.x + x, y: M.y, z: M.z + z }, facing: Math.PI });
export const zone: Ground = {
  id: 'river-bank', name: 'Riverside', levels: [7, 9], rares: [], spots: {},
  camps: [{ id: SHUTTERS, name: 'Shutter breakers', level: 9, respawn: 75, mark: M, box: { min: { x: M.x - ROUND, y: M.y - 1.5, z: M.z - ROUND }, max: { x: M.x + ROUND, y: M.y + 2.5, z: M.z + ROUND } }, bands: [
    [man('torch', -1.7, .5), man('cleaver', 1.5, -.7), man('knives', .2, 1.9)],
    [man('torch', -1.5, 1), man('docker', 1.6, .3), man('cleaver', -.2, -1.5)],
  ] }],
  jobs: [{ id: 'river-bank.shutters', name: 'Closed means closed', text: 'Beat the men at the shutters', of: 3, counts: (f) => f.den === SHUTTERS, at: M }],
};
