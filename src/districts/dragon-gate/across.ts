import { line } from '../../look/green/washing';
import { Kept, type Parted } from '../../look/market/states';
import type { Shape } from '../../look/parts/shape';
import { WELL } from './plan';

/** The wire and the pegs stay with the masonry. Take the cut cloth
 * out of the static batch so it can fold round a passing umbrella. */
export function across(walls: Shape): Parted {
  const [x0, x1, z0, z1] = WELL;
  const c = new Kept();
  c.part('upper', () => line(c, walls, [x0 + 1.4, 243.6, 114], [x1 - 1.4, 243.8, 114.8], { seed: 24, near: 1 }));
  c.part('lower', () => line(c, walls, [5.4, 240.4, z0 + 1.4], [4.6, 240.5, z1 - 1.4], { seed: 26, near: 1 }));
  return c.parted();
}
