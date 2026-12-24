// A railing as the city's own public stairs have it: posts, a handrail and two bars, along any line of corners, also down a slope.
import type { Shape, V3 } from '../look/parts/shape';
import { painted } from '../look/things/make';

const IRON = painted([.05, .13, .1], { wet: .7, grime: .8 });
export function rail(s: Shape, way: readonly (readonly [x: number, y: number, z: number])[], high = 1.1): void {
  for (let i = 0; i + 1 < way.length; i++) {
    const [ax, ay, az] = way[i]!, [bx, by, bz] = way[i + 1]!, n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.1)), at = (t: number, up: number): V3 => [ax + (bx - ax) * t, ay + (by - ay) * t + up, az + (bz - az) * t];
    s.tube([at(0, high), at(1, high)], .03, IRON, 6); for (const up of [.42, .74]) s.tube([at(0, up), at(1, up)], .014, IRON, 4); for (let k = 0; k <= n; k++) s.tube([at(k / n, -.1), at(k / n, high)], .02, IRON, 5);
  }
}
