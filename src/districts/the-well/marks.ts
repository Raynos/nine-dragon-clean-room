// What people have painted and hung on the tower's own iron and on a bare wall: a red and white band on the great struts by the bridge, so that nobody
// runs into them in the dark, a child's chalk fish, and the rope seller's neon, a coil with a hook, over the way in.
import { RED, WARM, stool, window } from '../../look/parts/parts';
import { ROOMS } from '../../look/parts/panes';
import { P, type Paint, type V3 } from '../../look/hall/paints';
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
/** on the noodle shop's bare side wall: the rope seller's neon, and where old teal paint peels off */
export const SIGN = { u: -3.3, y: 1.98 } as const, PEEL = { u: -1.55, y: 1.95 } as const;
/** draws on that wall: x along it, z out of it */
export function onSide(g: { at(where: V3, turn: number, draw: () => void): void }, draw: () => void): void { const h = HOUSES[0]!, [x, z] = round(h.deg, RING.front); g.at([x, 0, z], h.deg, () => g.at([h.wide / 2 + 0.04, 0, 0], 90, draw)); }
export function marks(s: Set4): void {
  const { shape } = s, white: Paint = { ...P.plaster, tint: [1.15, 1.1, 1], grime: 0.8 }, red: Paint = { ...P.red, tint: [1.7, 0.4, 0.28] }, all = struts();
  for (const q of all) for (const [a, b, paint] of [[3.1, 3.45, white], [3.45, 3.95, red], [3.95, 4.3, white]] as const) shape.tube([on(q, a), on(q, b)], q.r * STEEP, paint, 26);
  // a work lamp on each, on the side of whoever comes over the bridge, or in the evening they are one black mass beside the street
  for (const q of all) { const east = (a: number): number => { const [x, , z] = skin(q, 2.5, a); return Math.atan2(x, z); }, a = east(0.95) > east(-0.95) ? 0.95 : -0.95, foot = skin(q, 2.5, a), out = skin({ ...q, r: q.r + 0.34 }, 2.5, a), mid = foot.map((v, i) => v + (out[i]! - v) * 0.6) as unknown as V3; shape.tube([foot, mid], 0.035, P.iron, 6, true); shape.tube([mid, out], 0.05, { scan: 'plain', tint: [1, 0.78, 0.46], glow: 0.75, wet: 0 }, 8, true); shape.lamp({ at: skin({ ...q, r: q.r + 0.75 }, 2.5, a), colour: WARM, power: 13, reach: 6.5, kind: 'lamp' }); }
  // the fish, a hand's height over the box, on the strut by the bridge: its belly, back and tail, an eye, two bubbles
  const f = all.find((q) => Math.abs(q.from[0] - 1.2) < 0.3), chalk: Paint = { scan: 'plain', tint: [0.62, 0.6, 0.54], wet: 0 }; if (f) for (const side of [1, -1]) {
    const at = (u: number, v: number): V3 => skin(f, 5.3 + u, side * (1.15 - v)), draw = (line: readonly (readonly [number, number])[]): void => shape.tube(line.map(([u, v]) => at(u, v)), 0.011, chalk, 4);
    const body = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [t * 1.1, Math.sin(t * Math.PI) * 0.27] as const; }); draw(body); draw(body.map(([u, v]) => [u, -v] as const)); draw([[1.1, 0], [1.42, 0.22], [1.36, 0], [1.42, -0.22], [1.1, 0]]); draw([[0.32, 0.18], [0.38, 0], [0.32, -0.18]]);
    for (const [u, v, r] of [[0.17, 0.06, 0.03], [-0.2, 0.16, 0.05], [-0.34, 0.3, 0.035]] as const) draw(Array.from({ length: 9 }, (_, i) => [u + r * Math.cos(i * 0.785), v + r * Math.sin(i * 0.785)] as const));
  }
  // on the bare side wall of the noodle shop, over the short wall: the coil and hook, and two barred windows (before the wall, which has no holes)
  onSide(shape, () => {
    // (here -x runs away from the street, along the wall)
    // (the sign itself is art, which look.ts puts there, and has no light of its own)
    shape.lamp({ at: [SIGN.u, SIGN.y + 0.9, 0.75], colour: RED, power: 16, reach: 5.5, kind: 'sign' });
    for (const [u, lit] of [[-5, 0], [-6.4, 0.75]] as const) shape.at([0, 0, 0.17], 0, () => { window(shape, { at: [u, 2.95], wide: 0.75, tall: 0.75, lit, room: ROOMS.living, cage: false }); for (const q of [0.15, 0.3, 0.45, 0.6]) shape.tube([[u + q, 2.95, 0.02], [u + q, 3.7, 0.02]], 0.012, P.iron, 5); });
  });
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
