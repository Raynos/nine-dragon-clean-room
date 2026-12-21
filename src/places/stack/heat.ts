import type { Physics } from '../../core/physics';
import type { Vec } from '../../core/hook';
import type { Updraft } from '../../core/place';
import { world } from '../../ground/atlas';
import { vec } from '../../ground/city';
import type { P3 } from '../build';

const at = (p: P3) => vec(world(p));
export const HEAT = {
  trace: at([-43, -44, 14]),
  family: at([-42, -37, -35]),
  close: at([-45.3, -44, 16.2]),
  latch: at([-32.3, -44, 16.9]),
  valves: [
    { at: at([-46, -44, 12]), name: 'supply', mark: .36, offset: .24 },
    { at: at([-40, -44, 15.7]), name: 'family return', mark: .64, offset: 1.05 },
    { at: at([-35, -44, 13]), name: 'district bypass', mark: .48, offset: 2.15 },
  ],
  gates: [at([-49.5, -44, 18.975]), at([-33.1, -44, 18.975])],
} as const;

export const pressureDraft = (at: Vec): Updraft => ({ ...at, r: 1.75, y0: at.y - .2, y1: at.y + 29.5, lift: 9.5, keeps: 3.4 });

export const PRESSURE = {
  yard: at([37.5, -60, 53.4]),
  routes: [
    { at: at([33.4, -60, 58.6]), landing: at([33.4, -35, 54.5]), wheel: at([36, -35, 53]),
      supply: at([31, -60, 55]), district: at([37, -60, 53]), heading: 'north' },
    { at: at([37.8, -60, 59]), landing: at([41.6, -35, 59]), wheel: at([43, -35, 59]),
      supply: at([36.5, -60, 55]), district: at([42.5, -60, 55.5]), heading: 'east' },
  ],
} as const;

export function heatGates(phys: Physics, open: boolean): () => void {
  if (open) return () => {};
  const cage = phys.addStatic(HEAT.gates.map(({ x, y, z }) => ({ x, y: y + 1.02, z, hx: .11, hy: 1.03, hz: 1.055 })));
  return () => {
    for (let i = 0; i < HEAT.gates.length; i++) cage.collider(i).setEnabled(false);
    phys.refreshQueries();
  };
}
