// The flags turn with the shelf at every survey point. Drips darken the joints
// and the underside of the nose where water curls back in towards the rock.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { EDGE, LEDGE, PIECE, edge } from './where';

// The rock face stands proud of the survey in places. The drip clears it.
const TOP = .011, TOE = -.34, NOSE = .285, BACK = -.38;
const end = PIECE[1] + 1.4;
const joints = [LEDGE[0], ...EDGE.map(([s]) => s).filter(s => s > LEDGE[0] && s < end), end];

/** A turned box for each straight reach. Overlap at the inside of the bend so
 * even a narrow ray through the mitre finds stone. */
export function copingSolids(): Solid[] {
  const hy = (TOP-TOE)/2, half = (NOSE-BACK)/2;
  return joints.slice(1).map((b, i) => {
    const a = joints[i]!, q0 = edge(a), q1 = edge(b);
    const theta = Math.atan2(q1-q0, b-a);
    return {
      tone: 'floor', x: (q0+q1+BACK+NOSE)/2, y: TOP-hy, z: (a+b)/2,
      hx: half * Math.cos(theta), hy, hz: Math.hypot(q1-q0,b-a)/2 + half*Math.abs(Math.sin(theta)) + .002,
      rot: { x: 0, y: Math.sin(theta/2), z: 0, w: Math.cos(theta/2) },
    };
  });
}

const drip: Paint = { scan: 'concrete-stained', tint: [.26,.28,.24], wet: .88, grime: .94 };
const mortar: Paint = { scan: 'concrete-dark', tint: [.21,.23,.23], wet: .75, grime: 1 };

export function coping(s: Shape): void {
  let stone = 0;
  for (let k = 1; k < joints.length; k++) {
    const a = joints[k-1]!, b = joints[k]!, n = Math.max(1, Math.round((b-a)/.94));
    const step = (b-a)/n;
    const p = (z: number, q: number, y: number): V3 => [edge(z) + q, y, z];
    for (let i = 0; i < n; i++, stone++) {
      const lo = a + step*i, hi = a + step*(i+1), open = lo < LEDGE[1];
      const u = hash2(stone, 710), v = hash2(stone, 711), t = (open ? .66 : .48) * (.82 + .23*u);
      const paint: Paint = { scan: 'concrete-stained', tint: [t,t*.985,t*(open ? .92 : 1.04)], wet: .38 + .46*v, grime: .67 + .3*u };
      const chip = .026, lip = NOSE - chip;
      const strip = (q: number, y: number, r: number, h: number, coat: Paint, l = lo, z = hi) =>
        s.quad(p(z,q,y), p(z,r,h), p(l,r,h), p(l,q,y), coat);
      // Cut the eased corner through to the bed of mortar between the stones.
      const seam = lo + .009 + .009*u;
      strip(BACK, TOP, lip, TOP, mortar, lo, seam);
      strip(BACK, TOP, lip, TOP, paint, seam);
      strip(lip, TOP, NOSE, TOP-chip, mortar, lo, seam);
      strip(lip, TOP, NOSE, TOP-chip, paint, seam);
      strip(NOSE, TOP-chip, NOSE, TOE, mortar, lo, seam);
      strip(NOSE, TOP-chip, NOSE, TOE, paint, seam);
      strip(NOSE, TOE, BACK, TOE, drip);
      if (u > .3) {
        const q = NOSE + .0015, start = TOP-chip, tail = start - .06 - .25*v;
        s.quad(p(seam+.016*u,q,start), p(seam+.008,q,tail), p(lo,q,tail+.025), p(lo,q,start), drip);
      }
      const first = k === 1 && !i;
      if (first || k === joints.length-1 && i === n-1) {
        const z = first ? lo : hi;
        const cap = (x: number, y: number, q: number, h: number) => {
          const left = first ? q : x, right = first ? x : q;
          s.quad(p(z,left,TOE), p(z,right,TOE), p(z,right,first ? y : h), p(z,left,first ? h : y), paint);
        };
        cap(BACK, TOP, lip, TOP);
        cap(lip, TOP, NOSE, TOP-chip);
      }
    }
  }
}
