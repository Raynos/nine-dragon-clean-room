// The open stair up the cliff behind the station: the city's own flights, landings, piers and railings (stair.json, taken out of its file by bake.ts), in worn
// concrete, tiles and painted iron instead of plain grey. They stay solid where they are; the homes on it are dressed as all others.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted } from '../../look/things/make';
import told from './stair.json';

const WALL: Paint = { scan: 'concrete-stained', tint: [.78, .74, .68], wet: .8, grime: 1 }, LANDING: Paint = { scan: 'tile-worn', tint: [1.2, 1.12, 1], wet: .7, grime: .9 }, STEP: Paint = { scan: 'paving-granite', tint: [.74, .72, .7], wet: .8, grime: .9 }, UNDER: Paint = { scan: 'plaster-mossy', tint: [.8, .78, .7], grime: .9 };
/** the frame of the iron stair by the posters */ const FRAME = painted([.3, .07, .045], { wet: .7, grime: 1 });
const IRON = painted([.05, .13, .1], { wet: .7, grime: .8 });
/** a beam from a to b, `high` and `wide` (level across) */
function beam(s: Shape, a: V3, b: V3, high: number, wide: number, paint: Paint): void {
  const dx = b[0] - a[0], dz = b[2] - a[2], flat = Math.hypot(dx, dz) || 1, x = -dz / flat * wide / 2, z = dx / flat * wide / 2, h = high / 2 * Math.hypot(flat, b[1] - a[1]) / flat, p = (e: V3, u: number, v: number): V3 => [e[0] + x * u, e[1] + h * v, e[2] + z * u];
  s.quad(p(a, 1, 1), p(b, 1, 1), p(b, -1, 1), p(a, -1, 1), paint); s.quad(p(a, -1, -1), p(b, -1, -1), p(b, 1, -1), p(a, 1, -1), paint); s.quad(p(a, 1, -1), p(b, 1, -1), p(b, 1, 1), p(a, 1, 1), paint); s.quad(p(b, -1, -1), p(a, -1, -1), p(a, -1, 1), p(b, -1, 1), paint);
}
export interface Flights { boxes: number[][]; beams: number[][]; rods: number[][] }
/** `what`: the pieces of another stair, baked as these are (../station-road-north) */
export function stair(s: Shape, { boxes, beams, rods }: Flights = told as unknown as Flights): void {
  for (const [x, y, z, l, h, w, yaw, kind] of boxes as [number, number, number, number, number, number, number, number][]) s.at([x, y, z], yaw, () => s.box([-l / 2, -h / 2, -w / 2], [l / 2, h / 2, w / 2], kind === 3 ? FRAME : kind === 2 ? STEP : kind === 1 ? LANDING : WALL, { ...(kind === 1 ? { bevel: .02 } : {}), ...(h > 6 ? { skip: 'yY' } : {}) }));
  for (const [ax, ay, az, bx, by, bz, high, wide] of beams as [number, number, number, number, number, number, number, number][]) {
    const a: V3 = [ax, ay, az], b: V3 = [bx, by, bz]; if (wide > .5) { beam(s, a, b, high, wide, UNDER); continue; }
    // a railing: posts, a handrail and two bars, where the city has one plate
    const at = (t: number, up: number): V3 => [ax + (bx - ax) * t, ay + (by - ay) * t + up, az + (bz - az) * t], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.1)); s.tube([at(0, high / 2), at(1, high / 2)], .03, IRON, 6); for (const up of [-.12, .18]) s.tube([at(0, up), at(1, up)], .014, IRON, 4); for (let i = 0; i <= n; i++) s.tube([at(i / n, -high / 2), at(i / n, high / 2)], .02, IRON, 5);
  }
  for (const [ax, ay, az, bx, by, bz, thick] of rods as [number, number, number, number, number, number, number][]) s.tube([[ax, ay, az], [bx, by, bz]], Math.max(.012, thick / 2), IRON, 4);
}
