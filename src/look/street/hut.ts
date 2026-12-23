// A small house of one room that one can walk into: walls with openings, a floor, a ceiling and a flat tin roof, drawn into a block of the street kit, and
// the same as solids. Every opening is one he fits through: a door, a window without panes, a hatch in the roof. What stands inside is the caller's.
//
//   const HUT: Hut = { at: [25.8, 268.6, 140], size: [7.6, 5.4, 3], doors: [{ side: 'n', at: -1.2, wide: 1.2, high: 2.2 }], ... };
//   hut(block, HUT);  solids.push(...hutSolids(HUT));
import type { Solid } from '../../core/place';
import type { Block } from '../kit/block';
import type { Paint, V3 } from '../parts/shape';

export type Side = 'n' | 's' | 'e' | 'w';
/** in that wall, `at` metres from its middle (towards +x or +z), from `low` to `high` over the floor */
export interface Opening { side: Side; at: number; wide: number; high: number; low?: number }
export interface Hut {
  /** the middle of its floor */ at: V3; /** degrees, as the kit turns things (Shape.at): its sides are named as if it were not turned */ turn?: number;
  /** outside: along x, along z, and the height of its ceiling */ size: readonly [number, number, number];
  openings: readonly Opening[]; /** in the roof: its middle from the middle of the room, and its size */ hatch?: { at: readonly [number, number]; size: readonly [number, number] };
  outer: Paint; inner: Paint; floor: Paint; roof: Paint; frame: Paint;
}
/** walls, roof: how thick; how far the roof stands out */
const WALL = .16, ROOF = .14, OUT = .22, BAR = .07;
type Six = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];
/** the walls round the openings: each a box, and which side it is on */
function pieces({ size: [w, d, h], openings }: Hut): { side: Side; box: Six }[] {
  return (['n', 's', 'e', 'w'] as const).flatMap((side) => {
    const along = side === 'n' || side === 's', half = along ? w / 2 : d / 2 - WALL, out: { side: Side; box: Six }[] = [];
    const put = (a: number, b: number, y0: number, y1: number): void => { if (b - a < .02 || y1 - y0 < .02) return; const far = (along ? d : w) / 2, near = far - WALL, [v0, v1] = side === 's' || side === 'e' ? [near, far] : [-far, -near]; out.push({ side, box: along ? [a, b, y0, y1, v0, v1] : [v0, v1, y0, y1, a, b] }); };
    let from = -half; for (const o of openings.filter((q) => q.side === side).sort((a, b) => a.at - b.at)) { const a = o.at - o.wide / 2, b = o.at + o.wide / 2; put(from, a, 0, h); put(a, b, 0, o.low ?? 0); put(a, b, o.high, h); from = b; } put(from, half, 0, h); return out;
  });
}
/** the roof round its hatch */
function lid({ size: [w, d, h], hatch }: Hut): Six[] {
  const X = w / 2 + OUT, Z = d / 2 + OUT, y0 = h, y1 = h + ROOF; if (!hatch) return [[-X, X, y0, y1, -Z, Z]]; const { at: [x, z], size: [a, b] } = hatch;
  return [[-X, X, y0, y1, -Z, z - b / 2], [-X, X, y0, y1, z + b / 2, Z], [-X, x - a / 2, y0, y1, z - b / 2, z + b / 2], [x + a / 2, X, y0, y1, z - b / 2, z + b / 2]];
}
export function hut(b: Block, o: Hut): void {
  const s = b.walls, { size: [w, d, h], hatch } = o, X = w / 2, Z = d / 2;
  s.at(o.at, o.turn ?? 0, () => {
    // each wall twice: its outside, and a thin skin in the room's own colour
    for (const { side, box: [x0, x1, y0, y1, z0, z1] } of pieces(o)) {
      const t = .02, [a, c]: [Six, Six] = side === 'n' ? [[x0, x1, y0, y1, z0, z1 - t], [x0, x1, y0, y1, z1 - t, z1]] : side === 's' ? [[x0, x1, y0, y1, z0 + t, z1], [x0, x1, y0, y1, z0, z0 + t]] : side === 'w' ? [[x0, x1 - t, y0, y1, z0, z1], [x1 - t, x1, y0, y1, z0, z1]] : [[x0 + t, x1, y0, y1, z0, z1], [x0, x0 + t, y0, y1, z0, z1]];
      s.box([a[0], a[2], a[4]], [a[1], a[3], a[5]], o.outer); s.box([c[0], c[2], c[4]], [c[1], c[3], c[5]], o.inner);
    }
    s.box([-X + WALL, -.03, -Z + WALL], [X - WALL, .03, Z - WALL], o.floor, { skip: 'y' });
    for (const [x0, x1, y0, y1, z0, z1] of lid(o)) s.box([x0, y0, z0], [x1, y1, z1], o.roof);
    // two rafters under it, a rim round the hatch, and a frame round every opening
    for (const x of [-w / 4, w / 4]) s.box([x - .05, h - .16, -Z + WALL], [x + .05, h, Z - WALL], o.frame);
    if (hatch) { const { at: [x, z], size: [a, c] } = hatch; for (const e of [-1, 1]) { s.box([x + e * (a / 2) - .04, h - .08, z - c / 2 - .04], [x + e * (a / 2) + .04, h + ROOF + .06, z + c / 2 + .04], o.frame); s.box([x - a / 2, h - .08, z + e * (c / 2) - .04], [x + a / 2, h + ROOF + .06, z + e * (c / 2) + .04], o.frame); } }
    for (const { side, at, wide, high, low = 0 } of o.openings) {
      const along = side === 'n' || side === 's', far = (along ? Z : X), n = side === 's' || side === 'e' ? 1 : -1, v0 = n * (far - WALL) - n * .03, v1 = n * far + n * .04, put = (u0: number, u1: number, y0: number, y1: number): void => { const lo = Math.min(v0, v1), hi = Math.max(v0, v1); s.box(along ? [u0, y0, lo] : [lo, y0, u0], along ? [u1, y1, hi] : [hi, y1, u1], o.frame, { bevel: .008 }); };
      put(at - wide / 2 - BAR, at - wide / 2, low, high + BAR); put(at + wide / 2, at + wide / 2 + BAR, low, high + BAR); put(at - wide / 2, at + wide / 2, high, high + BAR); if (low > 0) put(at - wide / 2 - BAR - .04, at + wide / 2 + BAR + .04, low - BAR, low);
    }
  });
}
type Flat = { x: number; y: number; z: number; hx: number; hy: number; hz: number; /** rad */ yaw: number };
/** a box in its room, given from the middle of its floor, as it stands in the city */
export function inHut({ at, turn = 0 }: Hut, x: number, y: number, z: number, hx: number, hy: number, hz: number): Flat { const yaw = turn * Math.PI / 180, c = Math.cos(yaw), s = Math.sin(yaw); return { x: at[0] + c * x + s * z, y: at[1] + y, z: at[2] - s * x + c * z, hx, hy, hz, yaw }; }
export const hutBoxes = (o: Hut): Flat[] => [...pieces(o).map((p) => p.box), ...lid(o)].map(([x0, x1, y0, y1, z0, z1]) => inHut(o, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2));
export const hutSolids = (o: Hut): Solid[] => hutBoxes(o).map(({ yaw, ...b }): Solid => ({ tone: 'wall', ...b, ...(yaw && { rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }) }));
