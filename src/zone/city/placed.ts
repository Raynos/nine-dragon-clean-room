import type { Vec } from '../../core/hook';
import type { Turned } from '../../look/light/boxes';

const known = new WeakMap<Turned, Turned>();
/** A solid of a district where it stands in the city. The same one gives the same back, as long as neither has moved: the light cuts what it has never seen into upright boxes (look/light/boxes.ts), and every time a
 *  neighbour came or went it got all of a street's solids as new ones, 5 to 10 ms in one picture */
export function placed(q: Turned, { x, y, z }: Vec): Turned {
  const is = { ...q, x: q.x + x, y: q.y + y, z: q.z + z }, had = known.get(q); if (had && same(had, is)) return had;
  known.set(q, is); return is;
}
const same = (a: Turned, b: Turned): boolean => a.x === b.x && a.y === b.y && a.z === b.z && a.hx === b.hx && a.hy === b.hy && a.hz === b.hz && a.yaw === b.yaw && a.rot === b.rot;
