// Whether a dressed street leaves its way and its doors free: for the tests of the street kit.
import { Block } from '../../src/look/kit/block';
import { Shape } from '../../src/look/parts/shape';
import { build, dress, type Piece } from '../../src/look/street/dress';
import { BEFORE, HEAD, onWay, turnOf, type StreetPlan } from '../../src/look/street/plan';

type P3 = readonly [number, number, number];
/** what is lower than this one steps over */
const SILL = .3;
/** every edge of every triangle, as points no more than 20 cm apart */
function points(b: Block, ground: Shape | null, see: (p: P3) => void, /** what lies above this as a whole is left out */ roof = Infinity): void {
  for (const s of [b.walls, b.leaves, b.washing, b.awnings, b.goods, ...(ground ? [ground] : [])]) {
    if (!s.triangles) continue; const g = s.build(), at = g.attributes.position!, idx = g.index!, p = (i: number): P3 => [at.getX(i), at.getY(i), at.getZ(i)];
    for (let t = 0; t < idx.count; t += 3) { const c = [p(idx.getX(t)), p(idx.getX(t + 1)), p(idx.getX(t + 2))] as const; if (c[0][1] > roof && c[1][1] > roof && c[2][1] > roof) continue; for (const [a, q] of [[c[0], c[1]], [c[1], c[2]], [c[2], c[0]]] as const) { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) / .2)); for (let i = 0; i < n; i++) see([a[0] + (q[0] - a[0]) * i / n, a[1] + (q[1] - a[1]) * i / n, a[2] + (q[2] - a[2]) * i / n]); } }
  }
}
/** what stands in the free way, and what stands before a door: of a whole street, or only of what is added */
export function inTheWay(plan: StreetPlan, add?: (b: Block) => void): string[] {
  const out = new Set<string>(), doors = plan.fronts.flatMap((f) => f.doors.map((d) => { const t = turnOf(f) * Math.PI / 180; return { d, x: f.left[0] + Math.cos(t) * d.at, z: f.left[1] - Math.sin(t) * d.at, t }; }));
  const roof = Math.max(...plan.way.map((p) => p.at[1]), ...plan.fronts.flatMap((f) => f.doors.map((d) => d.y))) + HEAD;
  const look = (b: Block): void => points(b, null, ([x, y, z]) => {
    const q = onWay(plan.way, x, z); if (q.off < q.free / 2 - .02 && y > q.y + SILL && y < q.y + HEAD - .02) out.add(`in the way ${q.along.toFixed(0)} m along`);
    for (const { d, x: X, z: Z, t } of doors) { const u = (x - X) * Math.cos(t) - (z - Z) * Math.sin(t), v = (x - X) * Math.sin(t) + (z - Z) * Math.cos(t); if (Math.abs(u) < d.wide / 2 - .12 && v > .5 && v < BEFORE && y > d.y + SILL && y < d.y + 2.1) out.add(`before ${d.id}`); }
  }, roof);
  if (add) { const b = new Block(); add(b); look(b); } else for (const p of dress(plan).pieces) { const b = new Block(); build(p, b, new Shape()); look(b); }
  return [...out];
}
/** a piece built with all that hangs on it */
export const whole = (p: Piece): Block => { const b = new Block(); build(p, b); return b; };
