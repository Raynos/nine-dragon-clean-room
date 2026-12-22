// A part must be seen from outside. If a pier's sides look inward, one sees through the near side onto the far one, and a sign on the
// far side shows its back, in mirror writing.
import { describe, expect, it } from 'vitest';
import { pier } from '../../src/look/parts/parts';
import { Shape, type Paint } from '../../src/look/parts/shape';

const PLAIN: Paint = { scan: 'plain' };
type V3 = readonly [number, number, number];

/** how much of the upright surface looks away from the middle line x = z = 0, from 0 to 1 */
function outward(s: Shape): number {
  const g = s.build(), p = g.getAttribute('position'), index = g.getIndex(), n = index ? index.count : p.count;
  const corner = (i: number): V3 => { const v = index ? index.getX(i) : i; return [p.getX(v), p.getY(v), p.getZ(v)]; };
  let out = 0, all = 0;
  for (let i = 0; i < n; i += 3) {
    const a = corner(i), b = corner(i + 1), c = corner(i + 2), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
    const x = u[1] * w[2] - u[2] * w[1], z = u[0] * w[1] - u[1] * w[0], area = Math.hypot(x, z);
    all += area; if (x * (a[0] + b[0] + c[0]) + z * (a[2] + b[2] + c[2]) > 0) out += area;
  }
  return out / all;
}

describe('which way a part looks', () => {
  it('finds a box that is drawn inside out', () => {
    const right = new Shape(), wrong = new Shape();
    right.box([-1, 0, -1], [1, 2, 1], PLAIN);
    for (const [x0, z0, x1, z1] of [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]] as const) wrong.quad([x1, 0, z1], [x0, 0, z0], [x0, 2, z0], [x1, 2, z1], PLAIN);
    expect(outward(right)).toBeCloseTo(1);
    expect(outward(wrong)).toBeCloseTo(0);
  });
  it('all eight sides of a pier look outward', () => {
    for (const head of [true, false]) {
      const s = new Shape();
      pier(s, { high: 6, wide: 1.26, deep: 1.26, head });
      expect(outward(s)).toBeCloseTo(1);
    }
  });
});
