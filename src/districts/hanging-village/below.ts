// The second village: boards hung on ropes under the first row's floors. The new north turn brings a stair from the other terrace. One can still come down on the line,
// irons under the front beams bring one up again. The boards are solid; the ropes beside them hold nobody.
import type { Solid } from '../../core/place';
import type { Shape, V3 } from '../../look/parts/shape';
import { HEMP, luck, slack } from './houses';
import { ROW } from './where';

export const BELOW = ROW - 2.9;
export const LOFT_TURN = [-138.41, -136.29] as const;
/** its pieces: from z, to z, the front edge. Each hangs a little further back than the one before, as the houses do */
/** `hung`: where the front beam of the house over it is, from which its ropes hang. The boards themselves reach further out, on the struts' lower beams: a strut stands across them at the height
 *  of his chest every few metres, and between it and the drop there were 20 to 45 cm, too little for a thumb (24 December 2026) */
export const BOARDS: readonly { from: number; to: number; front: number; deep: number; hung: number }[] = [
  { from: -117.3, to: -112.4, front: -172.9, deep: 1.6, hung: -173.35 }, { from: -112.4, to: -106.1, front: -173.25, deep: 1.6, hung: -173.7 }, { from: -106.1, to: -101.2, front: -173.65, deep: 1.6, hung: -174.1 },
  { from: -101.9, to: -100.7, front: -173.65, deep: 2.35, hung: -174.1 }, { from: -100.7, to: -94.5, front: -174.05, deep: 1.95, hung: -174.85 },
];
export const boards = (): Solid[] => BOARDS.map(({ from, to, front, deep }) => ({ x: front - deep / 2, y: BELOW - .06, z: (from + to) / 2, hx: deep / 2, hy: .06, hz: (to - from) / 2, tone: 'floor' }));
// A loaded hanger runs straight to the rope under the boards. Take the
// free end around that bearer and hitch it back onto the standing part.
function hanger(s: Shape, bearer: number, beam: number, z: number, side: 1 | -1): V3 {
  const bottom = bearer + side*.072, rise = ROW-.3 - (BELOW-.1);
  const x = (up: number): number => bottom + (beam-bottom)*(up+.1)/rise;
  const line: V3[] = [[beam, ROW-.3, z]];
  for (let j = 0; j <= 6; j++) {
    const a = j*Math.PI/6;
    line.push([bearer + side*.072*Math.cos(a), BELOW-.1-.072*Math.sin(a), z + .03*j/6]);
  }
  line.push([bearer-side*.058, BELOW+.05, z+.04]);
  for (let j = 0; j <= 7; j++) {
    const a = .35 + j*Math.PI/3, h = .105 + .009*j;
    line.push([x(h) - side*.046*Math.cos(a), BELOW+h, z+.046*Math.sin(a)]);
  }
  line.push([x(.1)+side*.04, BELOW+.103, z+.081]);
  s.tube(line, .024, HEMP, 5, true);
  return [x(1), BELOW+1, z];
}

export function hangingWalk(s: Shape): void {
  BOARDS.forEach(({ from, to, front, deep, hung }, k) => {
    const n = Math.round((to - from) / .3), w = (to - from) / n, back = front - deep;
    for (let i = 0; i < n; i++) { const c = luck('below', k * 40 + i), z = from + i * w; s.box([back - (c - .5) * .1, BELOW - .045, z + .012], [front + (luck('edge', k * 40 + i) - .5) * .12, BELOW + .012, z + w - .012], { scan: 'wood-planks', tint: [1.3 * (.75 + c * .5), 1.05 * (.75 + c * .5), .82 * (.75 + c * .5)], wet: .3, grime: .5 }); }
    for (const x of [front - .14, back + .14]) s.tube([[x, BELOW - .1, from - .1], [x, BELOW - .1, to + .1]], .05, HEMP, 6, true);
    // hung from the front beams, a pair of ropes to every two metres, with a hand line between them on the side of the drop
    const m = Math.max(1, Math.round((to - from) / 2.1));
    let previous: V3 | undefined;
    for (let i = 0; i <= m; i++) {
      const z = from + .25 + (to - from - .5) * i / m;
      hanger(s, back+.14, back+.14, z, -1);
      const at = hanger(s, front-.14, hung-.11, z, 1);
      if (previous && !(k < 2 && i === 1)) slack(s, previous, at, .09);
      previous = at;
    }
  });
}
