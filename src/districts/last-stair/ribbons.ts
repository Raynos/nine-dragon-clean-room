// What hangs on the way up to Engine Row: whoever climbs it for the first time ties a strip of cloth to its rails, red mostly, so that the plank bridge and the first landings are full of them and the
// upper ones have a few. Lanterns on four posts stand at the bridge, and a warm one hangs under the edge of every landing, for the rock here is black after sunset.
import { lanterns } from '../../look/doors/fronts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { NARROW, RAILS, type Rim } from './plan';
import { BRIDGE } from './where';

const CLOTH: readonly Paint[] = ([[.72, .07, .04], [.62, .05, .035], [.8, .12, .05], [.86, .5, .1], [.78, .72, .6], [.1, .3, .36]] as const).map((tint) => ({ scan: 'plain', tint, grime: .5 })), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .5 };
/** a number from 0 to 1 that stays the same */ const luck = (i: number): number => { const v = Math.sin(i * 91.7 + 11.3) * 43758.5453; return v - Math.floor(v); };
/** strips along one rail, `every` m: each hangs from its bar and blows a little the way of the drop */
function strips(s: Shape, [ax, az, bx, bz, y0, y1, out]: Rim, every: number, seed: number): void {
  const long = Math.hypot(bx - ax, bz - az), n = Math.floor(long / every), dx = (bx - ax) / long, dz = (bz - az) / long, a = out * Math.PI / 180, ox = Math.sin(a), oz = Math.cos(a);
  for (let i = 0; i < n; i++) {
    const c = luck(seed + i * 3), t = (i + .2 + c * .6) / n, x = ax + (bx - ax) * t, y = y0 + (y1 - y0) * t + 1.01, z = az + (bz - az) * t, half = .022 + luck(seed + i * 5) * .02, down = .28 + luck(seed + i * 7) * .42, blow = .08 + luck(seed + i * 11) * .2, paint = CLOTH[Math.floor(luck(seed + i * 13) ** 1.6 * CLOTH.length)]!;
    const at = (k: number, side: number): V3 => [x + dx * half * side + ox * (.03 + blow * k * k), y - down * k, z + dz * half * side + oz * (.03 + blow * k * k)];
    for (const [k, q] of [[0, .5], [.5, 1]] as const) { s.quad(at(q, -1), at(q, 1), at(k, 1), at(k, -1), paint); s.quad(at(q, 1), at(q, -1), at(k, -1), at(k, 1), paint); }
    const wide = half * .8, r = seed < 700 ? .046 : .036, up = seed < 700 ? -.03 : -.01; s.tube([[x - dx * wide, y + up, z - dz * wide], [x + dx * wide, y + up, z + dz * wide]], r, paint, 7);
  }
}
export function hung(s: Shape): void {
  RAILS.forEach((r, i) => { strips(s, r, .11, 100 + i * 200); }); const flat = NARROW.filter((r) => r[4] === r[5]); flat.forEach((r, i) => { strips(s, r, r[4] < BRIDGE.y + 7 ? .16 : r[4] < BRIDGE.y + 16 ? .4 : .9, 700 + i * 60); });
  // the four posts at the bridge, and a string on each side of it and across its ends
  const Y = BRIDGE.y, posts = RAILS.map(([ax, az, bx, bz]): [V3, V3] => [[ax, Y, az], [bx, Y, bz]]); for (const p of posts.flat()) s.tube([[p[0], Y - .3, p[2]], [p[0], Y + 3, p[2]]], .05, OLD, 7);
  const high = ([x, , z]: V3): V3 => [x, Y + 2.95, z]; for (const [i, [a, b]] of posts.entries()) lanterns(s, high(a), high(b), { seed: 610 + i, count: 5 }); lanterns(s, high(posts[0]![0]), high(posts[1]![0]), { seed: 620, count: 1 }); lanterns(s, high(posts[0]![1]), high(posts[1]![1]), { seed: 623, count: 1 });
  const [[ax, az], [bx, bz]] = [BRIDGE.from, BRIDGE.to]; for (const t of [.2, .85]) s.lamp({ at: [ax + (bx - ax) * t, Y + 2.3, az + (bz - az) * t], colour: [1, .56, .26], power: 24, reach: 11, kind: 'lamp' });
}
