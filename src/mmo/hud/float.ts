// The fighter's name, a warning and the numbers rising off a blow can all
// start at the same point. Work in CSS pixels, before the next paint.
import type { Frame } from './aside';
import type { Box } from './city-map';

export const frameOf = (b: Box): Frame =>
  ({left:b.x-b.half, right:b.x+b.half, top:b.foot-b.high, bottom:b.foot});

const GAP = 4;

/** A name may rise above a closer one, but must stay over its owner. Recheck
 * earlier names each time it steps up a row. */
export function stackPlate(b: Box, width: number, taken: readonly Frame[]): Box {
  const x = Math.max(b.half+GAP,Math.min(width-b.half-GAP,b.x));
  let foot = b.foot;
  for (let i=0;i<taken.length;i++) {
    const before = foot;
    for (const r of taken) if (x-b.half<r.right+2 && x+b.half>r.left-2 &&
      foot>r.top-2 && foot-b.high<r.bottom+2) foot = r.top-2;
    if (foot===before) break;
  }
  return {x,foot,half:b.half,high:b.high};
}

/** The nearest point in a clear rectangle is either the label's own anchor
 * or on an edge of something in its way. Try the original column first.
 * Columns any further away than a known gap need no testing. */
export function openLabel(b: Box, width: number, height: number, occupied: readonly Frame[], along?: 'row' | 'column'): Box {
  const {half,high} = b, left = half+GAP, right = width-left, top = high+GAP, bottom = height-GAP;
  const ox = Math.max(left,Math.min(right,b.x)), oy = Math.max(top,Math.min(bottom,b.foot));
  let x = ox, foot = oy, best = Infinity;
  const column = (cx: number): void => {
    const dx = (cx-ox)**2;
    if (cx<left || cx>right || dx>=best) return;
    // Walk out from the anchor to both ends of the blocked interval.
    // A new row may overlap one already visited, in either order.
    let up = oy, down = oy;
    for (let i=0;i<occupied.length;i++) {
      const wasUp = up, wasDown = down;
      // Use the same expanded edges as the candidate columns below.
      // Subtracting the width again can lose a gap to rounding.
      for (const r of occupied) if (cx>r.left-left && cx<r.right+left) {
        const from = r.top-GAP, to = r.bottom+top;
        if (up>from && up<to) up = from;
        if (down>from && down<to) down = to;
      }
      if (wasUp===up && wasDown===down) break;
      if (along==='row' || (up<top && down>bottom)) return;
    }
    const cy = up<top || (down<=bottom && down-oy<oy-up) ? down : up;
    const cost = dx+(cy-oy)**2;
    if (cost<best && cy>=top && cy<=bottom) { x = cx; foot = cy; best = cost; }
  };
  column(ox);
  if (along!=='column' && best>0) for (const r of occupied) {
    column(r.left-left);
    column(r.right+left);
  }
  // Keep an edge arrow close to the direction it came from. In a crowd
  // there may only be room a little further into the picture.
  if (along && best>112**2) return openLabel(b,width,height,occupied);
  return {x,foot,half,high};
}
