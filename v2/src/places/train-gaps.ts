// Where one gets on: a platform's edge is railed, and open where the train's doors stand. Each opening has a yellow field on
// the floor, two red posts, and a board over it. The same at every stop it is used at, so that it is learnt once.
import type { Build } from './build';
import { DOORS } from './line';

/** half an opening, a hand wider than the door behind it */
const GAP = 1.1;
/** along z. `edge`: the platform's edge (x); `off`: the way from it into the platform; `y` its floor; `run` from where to where; `mid` the middle of the train; `id` whose board */
export function trainGaps(b: Build, o: { edge: number; off: 1 | -1; y: number; run: readonly [number, number]; mid: number; id: string }): void {
  const { edge, off, y, run: [z0, z1], mid, id } = o, back = edge + off * 0.14, post = back + off * 0.06, gaps = DOORS.map((d) => mid + d);
  [...gaps, z1 + GAP].forEach((g, i) => b.rail([back, y, i ? gaps[i - 1] + GAP : z0], [back, y, g - GAP], { shade: 'red' }));
  for (const g of gaps) b.mark({ kind: 'train-gap', at: [back, y, g], yaw: off * (Math.PI / 2), size: [2 * GAP, 3.9, 0.3], id }, () => {
    b.box('ochre', [Math.min(edge, edge + off * 2), Math.max(edge, edge + off * 2)], [y, y + 0.022], [g - GAP, g + GAP], { soft: true });
    for (const s of [-1, 1]) b.box('red', [post - 0.1, post + 0.1], [y, y + 3.9], [g + s * (GAP + 0.1) - 0.1, g + s * (GAP + 0.1) + 0.1]);
    b.box('sign', [post - 0.06, post + 0.06], [y + 2.6, y + 3.85], [g - GAP, g + GAP], { soft: true });
  });
}
