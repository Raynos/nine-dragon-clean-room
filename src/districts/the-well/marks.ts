// What people have painted and hung on the tower's own iron and on a bare wall: a red and white band on the great struts by the bridge, so that nobody
// runs into them in the dark, a child's chalk fish, and the rope seller's neon, a coil with a hook, over the way in.
import { RED, WARM, stool, window } from '../../look/parts/parts';
import { ROOMS } from '../../look/parts/panes';
import { P, type Paint, type V3 } from '../../one/m4/paints';
import type { Set4 } from './own';
import { HOUSES, shade } from './street';
import { RING, round } from './where';
import well from './well.json';

const BANDED = [14, 2, -9.3] as const, STEEP = 1.02;
type Strut = { from: V3; to: V3; r: number };
/** the struts whose feet stand at those angles */
const struts = (): Strut[] => (well.rails as number[][]).filter((b) => b[6] === 2 && BANDED.some((d) => { const [x, z] = round(d, 34.3); return Math.hypot(b[0]! - x, b[2]! - z) < 0.4; })).map(([a, b, c, d, e, f, , t]) => ({ from: [a!, b!, c!], to: [d!, e!, f!], r: t! / 2 }));
const on = ({ from, to }: Strut, m: number): V3 => { const l = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), k = m / l; return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k]; };
/** a point on a strut's skin: `m` along it, `a` round it (0: its upper side) */
function skin(s: Strut, m: number, a: number): V3 {
  const p = on(s, 0), q = on(s, 1), d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], flat = Math.hypot(d[0], d[2]), side: V3 = [d[2] / flat, 0, -d[0] / flat], up: V3 = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]], k = up[1] < 0 ? -1 : 1, c = on(s, m), r = s.r * STEEP;
  return [0, 1, 2].map((i) => c[i]! + r * (up[i]! * k * Math.cos(a) + side[i]! * Math.sin(a))) as unknown as V3;
}
export function marks(s: Set4): void {
  const { shape } = s, white: Paint = { ...P.plaster, tint: [1.15, 1.1, 1], grime: 0.8 }, red: Paint = { ...P.red, tint: [1.7, 0.4, 0.28] }, all = struts();
  for (const q of all) for (const [a, b, paint] of [[3.1, 3.45, white], [3.45, 3.95, red], [3.95, 4.3, white]] as const) shape.tube([on(q, a), on(q, b)], q.r * STEEP, paint, 26);
  // the fish, a hand's height over the box, on the strut by the bridge: its belly, back and tail, an eye, two bubbles
  const f = all.find((q) => Math.abs(q.from[0] - 1.2) < 0.3), chalk: Paint = { scan: 'plain', tint: [0.62, 0.6, 0.54], wet: 0 }; if (f) for (const side of [1, -1]) {
    const at = (u: number, v: number): V3 => skin(f, 5.3 + u, side * (1.15 - v)), draw = (line: readonly (readonly [number, number])[]): void => shape.tube(line.map(([u, v]) => at(u, v)), 0.011, chalk, 4);
    const body = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [t * 1.1, Math.sin(t * Math.PI) * 0.27] as const; }); draw(body); draw(body.map(([u, v]) => [u, -v] as const)); draw([[1.1, 0], [1.42, 0.22], [1.36, 0], [1.42, -0.22], [1.1, 0]]); draw([[0.32, 0.18], [0.38, 0], [0.32, -0.18]]);
    for (const [u, v, r] of [[0.17, 0.06, 0.03], [-0.2, 0.16, 0.05], [-0.34, 0.3, 0.035]] as const) draw(Array.from({ length: 9 }, (_, i) => [u + r * Math.cos(i * 0.785), v + r * Math.sin(i * 0.785)] as const));
  }
  // on the bare side wall of the noodle shop, over the short wall: the coil and hook, and two barred windows (before the wall, which has no holes)
  const h = HOUSES[0]!, [x, z] = round(h.deg, RING.front); shape.at([x, 0, z], h.deg, () => shape.at([h.wide / 2 + 0.04, 0, 0], 90, () => {
    // (here -x runs away from the street, along the wall)
    shape.at([-3.3, 2.75, 0], 0, () => {
      shape.box([-0.42, 0, -0.02], [0.42, 1.65, 0.1], { ...P.roof, tint: [0.4, 0.2, 0.16] }, { bevel: 0.02 }); for (const u of [-0.38, 0.38]) for (const v of [0.05, 1.6]) shape.box([u - 0.02, v - 0.02, 0.1], [u + 0.02, v + 0.02, 0.115], P.iron);
      const tube: Paint = { scan: 'plain', tint: RED, glow: 0.85 }, ring = (y: number, wide: number, tilt: number): V3[] => Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * wide, y + Math.sin(a) * 0.085 + Math.cos(a) * tilt, 0.14 + 0.012 * Math.sin(a)]; });
      for (const [y, wide, tilt] of [[1.42, 0.25, 0.02], [1.31, 0.28, -0.03], [1.2, 0.27, 0.03], [1.09, 0.28, -0.01], [0.98, 0.25, 0.025]] as const) shape.tube(ring(y, wide, tilt), 0.013, tube, 6);
      shape.tube([[0.2, 0.95, 0.14], [0.16, 0.8, 0.14], [0.04, 0.68, 0.14], [0.04, 0.58, 0.14]], 0.013, tube, 6); shape.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = Math.PI * (0.5 - i * 0.115); return [0.04 - 0.15 + 0.15 * Math.cos(a) + (i === 0 ? 0.15 : 0), 0.3 + 0.17 * Math.sin(a) + (i === 0 ? 0.1 : 0), 0.14]; }), 0.015, tube, 6);
      shape.lamp({ at: [0, 0.9, 0.75], colour: RED, power: 7, reach: 5, kind: 'sign' });
    });
    for (const [u, lit] of [[-5, 0], [-6.4, 0.75]] as const) shape.at([0, 0, 0.17], 0, () => { window(shape, { at: [u, 2.95], wide: 0.75, tall: 0.75, lit, room: ROOMS.living, cage: false }); for (const q of [0.15, 0.3, 0.45, 0.6]) shape.tube([[u + q, 2.95, 0.02], [u + q, 3.7, 0.02]], 0.012, P.iron, 5); });
  }));
}
/** the passage behind the rope chandler, where a bag is hidden: his boy sits here under the lamp when nobody looks */
export function behind(s: Set4): void {
  const { shape } = s, h = HOUSES.find((o) => o.word === undefined && o.deg === -15.7)!, back = RING.front + h.deep, [x, z] = round(h.deg, back + 0.02);
  shape.at([x, 0, z], h.deg, () => {
    shape.tube([[-0.9, 2.5, 0], [-0.9, 2.62, 0.3], [-0.9, 2.5, 0.5]], 0.018, P.iron, 5); shape.at([-0.9, 2.45, 0.5], 0, () => shade(s, WARM, 14));
    shape.box([0.1, 1.3, 0], [1.9, 1.34, 0.26], P.wood); for (const q of [0.35, 0.75, 1.2, 1.6]) shape.tube([[q, 1.34, 0.13], [q, 1.46 + (q % 0.3), 0.13]], 0.075, { ...P.tiles, tint: [0.7, 0.42 + q * 0.1, 0.28] }, 9, true);
    shape.bill(3, [-0.2, 1.75, 0.02], 0.6); shape.bill(8, [0.55, 1.95, 0.02], 0.5); shape.at([-1.75, 0, 0.26], 12, () => stool(shape));
  });
}
