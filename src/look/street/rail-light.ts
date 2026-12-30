// The hanging lights on the rail. Each has two hoops of cane beneath
// the paper, a brass collar at each end and a knot on the support wire.
import type { Shape, Paint, V3 } from '../parts/shape';
import type { RGB } from '../stand/street';
import { least } from '../things/make';

const CAP: Paint = { scan: 'plain', tint: [.12, .052, .023], metal: .59, wet: .42 };
const KNOT: Paint = { scan: 'plain', tint: [.044, .024, .016] };
const BLANK = [.14, .04, .026] as const;

// Radius, depth below the wire and transmitted light. Work from the
// lower lip up. The paper meets the cane at .261 and .141 m.
const rings = [
  [.063, .344, 0], [.098, .289, .097], [.102, .261, .017],
  [.108, .203, .251], [.102, .141, .018], [.096, .11, .089],
  [.063, .06, 0]
] as const;

export function railLight(s: Shape, [x, y, z]: V3, tint: RGB | null): void {
  const rough = least(s), sides = rough ? 4 : 7;
  s.tube([[x, y, z], [x, y - .061, z]], .005, KNOT, 3);
  const [r, g, b] = tint ?? BLANK;
  const spine = Array.from({ length: sides }, (_, i) => {
    const angle = i / sides * Math.PI * 2 + x * 1.73 + z * 1.29;
    return { c: Math.cos(angle), k: Math.sin(angle), fold: !rough && i % 2 === 0 };
  });
  let rim = -1, last = -1;
  for (let j = 0; j < rings.length; j++) {
    if (rough && (j === 2 || j === 4)) continue;
    const [radius, drop, power] = rings[j]!;
    const lo = rings[Math.max(0, j - 1)]!, hi = rings[Math.min(rings.length - 1, j + 1)]!;
    const rise = lo[1] - hi[1], slope = lo[0] - hi[0], len = Math.hypot(rise, slope);
    const face = (w: number): Paint => !w ? CAP : {
      scan: 'plain', tint: [r, g * (.55 + w * 2.67), b * (.42 + w * 3.61)],
      glow: tint ? w : 0, wet: .04
    };
    const lit = face(power), crease = power > .1 ? face(power * .54) : lit;
    let row = 0;
    for (let i = 0; i < sides; i++) {
      const { c, k, fold } = spine[i]!, edge = fold && power;
      const d = radius - (edge ? .002 : 0), h = drop + (edge ? .002 * k : 0);
      const point = s.point([x + d * c, y - h, z + d * k], [c * rise / len, slope / len, k * rise / len], 0, 0, fold ? crease : lit);
      if (!i) row = point;
    }
    if (last < 0) rim = row;
    else for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      s.tri(last + i, row + next, last + next);
      s.tri(last + i, row + i, row + next);
    }
    last = row;
  }
  for (let i = 1; i + 1 < sides; i++) {
    s.tri(rim, rim + i, rim + i + 1);
    s.tri(last, last + i + 1, last + i);
  }
}
