// Who has which plain body.
import { Body } from './body';
import { DRESS } from './dress';
import { MACHINES, type Figure } from './machines';

export type { Figure };
export const HAS = (id: string): boolean => id in DRESS || id in MACHINES;
export function figure(id: string): Figure {
  const M = MACHINES[id];
  if (M) return new M();
  if (!DRESS[id]) throw new Error(`${id} has no plain body yet (dress.ts, machines.ts)`);
  return new Body(DRESS[id]);
}
