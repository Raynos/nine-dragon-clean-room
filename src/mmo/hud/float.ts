// The fighter's name, a warning and the numbers rising off a blow can all
// start at the same point. Work in CSS pixels, before the next paint.
import type { Frame } from './aside';
import type { Box } from './city-map';

export const frameOf = (b: Box): Frame =>
  ({left:b.x-b.half, right:b.x+b.half, top:b.foot-b.high, bottom:b.foot});

const GAP = 4;

/** The nearest point in a clear rectangle is either the label's own anchor
 * or on an edge of something in its way. Try the original column first.
 * Columns any further away than a known gap need no testing. */
export function openLabel(b: Box, width: number, height: number, occupied: readonly Frame[]): Box {
  const {half,high} = b, left = half+GAP, right = width-left, top = high+GAP, bottom = height-GAP;
  const ox = Math.max(left,Math.min(right,b.x)), oy = Math.max(top,Math.min(bottom,b.foot));
  let x = ox, foot = oy, best = Infinity;
  const column = (cx: number): void => {
    const dx = (cx-ox)**2;
    if (cx<left || cx>right || dx>=best) return;
    const test = (cy: number): void => {
      const cost = dx+(cy-oy)**2;
      if (cy<top || cy>bottom || cost>=best) return;
      for (const r of occupied) if (r.left<cx+left && r.right>cx-left && r.top<cy+GAP && r.bottom>cy-top) return;
      x = cx; foot = cy; best = cost;
    };
    test(oy);
    if (dx>=best) return;
    for (const r of occupied) if (r.left<cx+left && r.right>cx-left) {
      test(r.top-GAP);
      test(r.bottom+top);
    }
  };
  column(ox);
  if (best>0) for (const r of occupied) {
    column(r.left-left);
    column(r.right+left);
  }
  return {x,foot,half,high};
}
