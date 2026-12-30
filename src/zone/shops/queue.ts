import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';

/** Public side of a counter, metres. The shop and the walkers use the same
 * room. Somebody queuing for shelter may wait either side of the buyer,
 * still under the awning, without standing at the till. */
export const REACH = 1.7;

type Marks = Readonly<Record<string, Mark>>;

/** Called only on a dry spot before someone settles there. A person above
 * the stall on the gallery leaves the customer below plenty of headroom. */
export function canWait(...maps: (Marks | undefined)[]): (p: Vec) => boolean {
  const queue: Vec[] = [];
  for (const marks of maps) {
    if (!marks) continue;
    for (const key in marks) {
      if (!key.endsWith('-keeper')) continue;
      const id = key.slice(0,-7), front = marks[id], end = marks[id+'-end'];
      if (!front) continue;
      queue.push(front.at);
      if (end) queue.push(end.at);
    }
  }
  return ({x,y,z}) => {
    for (let i=0;i<queue.length;i++) {
      const p = queue[i];
      const dx = p.x - x;
      if (Math.abs(dx)<REACH && Math.abs(p.y-y)<1.25 && dx*dx+(p.z-z)**2<REACH*REACH) return false;
    }
    return true;
  };
}
