import type { Vec } from '../../core/hook';
import type { Turned } from '../../look/light/boxes';

const known = new WeakMap<Turned, Turned>();
/** A solid of a district where it stands in the city. The same one gives the same back, as long as neither has moved: the light cuts what it has never seen into upright boxes (look/light/boxes.ts), and every time a
 *  neighbour came or went it got all of a street's solids as new ones, 5 to 10 ms in one picture */
export function placed(q: Turned, { x, y, z }: Vec): Turned {
  const had = known.get(q);
  x += q.x; y += q.y; z += q.z;
  if (had && had.x === x && had.y === y && had.z === z && had.hx === q.hx && had.hy === q.hy && had.hz === q.hz && had.yaw === q.yaw && had.rot === q.rot) return had;
  const is = { ...q, x, y, z };
  known.set(q, is); return is;
}
