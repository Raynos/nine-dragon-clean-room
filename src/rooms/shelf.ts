// The shelf for his finds, as it stands in each room of his.
import type { Shape } from '../look/parts/shape';
import { p, plain } from '../look/things/make';
import { BOARDS } from './spots';

export const IRON = plain([0.05, 0.055, 0.06], { wet: 0.4 }), WOOD = p('wood-planks', [1, 0.8, 0.6], { grime: 0.5 });
/** its middle line, and from where to where it goes (m) */
export interface ShelfAt { x: number; z0: number; z1: number; deep: number }
/** iron posts and boards along an eastern wall, with a tube of light over them */
export function shelf(s: Shape, { x, z0, z1, deep }: ShelfAt, H: number): void {
  const a = x - deep / 2, b = x + deep / 2;
  for (const { y } of BOARDS) { s.box([a, y - 0.035, z0], [b, y, z1], WOOD, { bevel: 0.006 }); s.box([a - 0.012, y - 0.05, z0], [a, y + 0.012, z1], IRON); }
  for (const z of [z0, (z0 + z1) / 2, z1]) for (const X of [a, b - 0.035]) s.box([X, 0, z - 0.018], [X + 0.035, 2.75, z + 0.018], IRON);
  s.box([a - 0.35, H - 0.1, z0 + 0.8], [a - 0.27, H - 0.05, z1 - 0.8], plain([1, 0.86, 0.62], { glow: 0.7 }));
  for (const z of [z0 + 1.1, z1 - 1.1]) s.lamp({ at: [a - 0.55, H - 0.3, z], colour: [1, 0.76, 0.46], power: 17, reach: 4.6, kind: 'lamp' });
}
