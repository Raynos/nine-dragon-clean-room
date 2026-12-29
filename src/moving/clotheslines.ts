// Offline. A filled cell in Air can be a roof, a cable car clearance or the
// limit of the whole city. Find a pair of real upright walls before tying off.
import type { Air, P3, Stone } from './air';

export interface WallFace { at: P3; yaw: number; high: number; top: number }
interface Wall { b: Stone; c: number; s: number }
const cell = (v: number): number => Math.floor(v / 12);
const key = (i: number, j: number, k: number): number => (j * 128 + k) * 128 + i;
const packed = (v: number): number => Math.round(v * 10) / 10;
// Longest shirt 1.41 m + 0.495 m sag, moved sideways at most 1.8 × 0.6 times that drop.
const LIMIT = 250 - 2.1;

/** Test the point the shipped cloth will actually use, after decimetre rounding. */
export function wallFixings(stones: readonly Stone[]): (p: P3) => boolean {
  const cells = new Map<number, Wall[]>();
  for (const b of stones) {
    if (b.hy < 1.2 || (b.rot && (Math.abs(b.rot.x) > .00001 || Math.abs(b.rot.z) > .00001))) continue;
    const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, c = Math.cos(a), s = Math.sin(a);
    const wall = { b, c, s }, rx = Math.abs(c) * b.hx + Math.abs(s) * b.hz, rz = Math.abs(s) * b.hx + Math.abs(c) * b.hz;
    for (let i = cell(b.x - rx); i <= cell(b.x + rx); i++)
      for (let j = cell(b.y - b.hy); j <= cell(b.y + b.hy); j++)
        for (let k = cell(b.z - rz); k <= cell(b.z + rz); k++) {
          const id = key(i, j, k), list = cells.get(id);
          if (list) list.push(wall);
          else cells.set(id, [wall]);
        }
  }
  return ([x, y, z]) => {
    if (Math.abs(x) > LIMIT || Math.abs(z) > LIMIT || y < 4.6 || y >= 500) return false;
    const near = cells.get(key(cell(x), cell(y), cell(z)));
    if (!near) return false;
    for (const { b, c, s } of near) {
      if (Math.abs(y - b.y) > b.hy - .3) continue;
      const dx = x - b.x, dz = z - b.z;
      const u = b.hx - Math.abs(dx * c - dz * s), v = b.hz - Math.abs(dx * s + dz * c);
      // Leave a hand's width at the corner and bury the end of the cord in the face.
      if (Math.min(u, v) >= .015 && Math.min(u, v) <= .18 && Math.max(u, v) >= .15) return true;
    }
    return false;
  };
}

export interface Span { at: P3; row: number[] }
export function tieAcross(air: Air, holds: (p: P3) => boolean, wall: WallFace, height: number): Span | undefined {
  const y = packed(height);
  if (y < wall.at[1] + .3 || y > wall.top - .6) return;
  const [x, , z] = wall.at, sx = Math.sin(wall.yaw), sz = Math.cos(wall.yaw);
  const at = (d: number): P3 => [packed(x + d * sx), y, packed(z + d * sz)];
  const a = at(-.1);
  if (!holds(a) || !air.clear(...at(1.1))) return;
  // Stop at the first obstruction, then locate its face to within a decimetre.
  // The air grid expands solids and samples the middle of metre cells.
  for (let d = 1.5; d < 13; d += .5) {
    if (air.clear(...at(d))) continue;
    if (d < 4.5) return;
    for (let step = -10; step <= 15; step++) {
      const end = d + step / 10, b = at(end);
      if (end < 4.5 || end > 13 || !holds(b)) continue;
      // Check the entire length, including the low cloth over intermediate ledges.
      const n = Math.ceil((end - 2.4) * 2);
      for (let i = 0; i <= n; i++) {
        const [u, , v] = at(1.2 + (end - 2.4) * i / n);
        const floor = air.floor(u, y, v, 5);
        if (floor !== null && y - floor < 4.6) return;
      }
      return { at: at(end / 2), row: [...a, ...b].map((v) => Math.round(10 * v)) };
    }
    return;
  }
  return;
}
