// A plain floor for an arena to be tried on: walls all round, two blocks, four doors and three ledges. Test ground, and no part of
// the city.
import type { Vec } from '../core/hook';
import type { Solid } from '../core/place';
import type { Field } from '../foes/field';
import type { Floor } from './arena';

export const HALF = 15;
export function pit(y = 0): { solids: Solid[]; floor: Floor; furnish(f: Field): void } {
  const wall = (x: number, up: number, z: number, hx: number, hy: number, hz: number): Solid => ({ tone: 'wall', x, y: y + up, z, hx, hy, hz }), H = HALF;
  const ledge = (x: number, z: number, inX: number, inZ: number) => ({ solid: wall(x, 1.7, z, 1.5, 1.7, 1.5), at: { x: x + inX * 0.9, y: y + 3.4, z: z + inZ * 0.9 }, foot: { x: x + inX * 2.2, y, z: z + inZ * 2.2 } });
  const ledges = [ledge(-H + 1.5, -H + 1.5, 1, 0), ledge(H - 1.5, -H + 1.5, -1, 0), ledge(-H + 1.5, H - 1.5, 1, 0)], at = (x: number, z: number): Vec => ({ x, y, z });
  return {
    solids: [wall(0, 2.5, -H - 0.5, H + 1, 2.5, 0.5), wall(0, 2.5, H + 0.5, H + 1, 2.5, 0.5), wall(-H - 0.5, 2.5, 0, 0.5, 2.5, H), wall(H + 0.5, 2.5, 0, 0.5, 2.5, H), wall(-6, 0.6, -2, 0.4, 0.6, 1.8), wall(6, 0.6, 3, 1.8, 0.6, 0.4), ...ledges.map((l) => l.solid)],
    floor: { home: at(0, 4), doors: [at(0, -H + 1.5), at(H - 1.5, 0), at(-H + 1.5, 0), at(2, H - 1.5)] },
    furnish(f) { f.perches.push(...ledges.map(({ at: a, foot }) => ({ at: a, foot }))); f.exits.push(at(H - 1.5, H - 1.5), at(-H + 1.5, 1)); },
  };
}
