// The ledge as it stands still: a floor on struts out of the rock, a cast wall with a steel door's frame in it, a warm duct over the door, a small door for staff with a
// book on a string, and the end of the great cable. (The door itself and its plates: look.ts.)
import { hash2 } from '../../core/rng';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { LEDGE } from './where';

export function still(s: Set4): void {
  const { shape } = s, { hx, out, wall, door, pipe } = LEDGE, ROCK: Paint = { scan: 'concrete-stained', tint: [0.34, 0.36, 0.4], wet: 0.45, grime: 0.8 }, IRON: Paint = { ...P.iron, tint: [0.26, 0.27, 0.29] };
  s.floor(-hx, hx, 0, -0.2, out, { ...ROCK, scan: 'paving-granite', tint: [0.86, 0.9, 0.98], grime: 0.4 }, 0.34); shape.box([-hx, -0.3, out - 0.02], [hx, 0.012, out + 0.06], IRON, { bevel: 0.01 });
  // what holds it: two beams under it and their struts, back into the rock
  for (const x of [-3.2, 3.2]) { shape.box([x - 0.14, -0.62, -0.9], [x + 0.14, -0.34, out - 0.2], IRON, { bevel: 0.02 }); shape.tube([[x, -0.5, out - 1.1], [x, -5.2, -0.9]], 0.13, IRON, 8); }
  for (const k of [-1, 1]) s.box(Math.min(k * door.hx, k * hx), Math.max(k * door.hx, k * hx), -1.2, wall, -1.2, 0, P.cast); s.box(-door.hx, door.hx, door.high, wall, -1.2, 0, P.cast); s.box(-door.hx, door.hx, -1.2, -0.02, -1.2, 0, P.cast); shape.box([-door.hx, 0, -1.2], [door.hx, door.high, -1.16], P.black);
  for (const k of [-1, 1]) shape.box([Math.min(k * door.hx, k * (door.hx + 0.28)), 0, -0.05], [Math.max(k * door.hx, k * (door.hx + 0.28)), door.high + 0.28, 0.1], IRON, { bevel: 0.03 }); shape.box([-door.hx, door.high, -0.05], [door.hx, door.high + 0.28, 0.1], IRON, { bevel: 0.03 });
  // the warm duct comes out of the wall beside the door, runs level over it and goes in again: one can stand on it
  shape.tube([[-hx + 0.4, pipe.y, -0.6], [-hx + 0.4, pipe.y, 0.15], [-hx + 0.75, pipe.y, pipe.z - 0.05], [-hx + 1.3, pipe.y, pipe.z], [hx - 1.3, pipe.y, pipe.z], [hx - 0.75, pipe.y, pipe.z - 0.05], [hx - 0.4, pipe.y, 0.15], [hx - 0.4, pipe.y, -0.6]], pipe.r, { scan: 'metal-green', tint: [0.42, 0.5, 0.48], wet: 0.3, grime: 0.7 }, 16);
  for (let x = -3; x < 3.4; x += 2) { shape.tube([[x - 0.05, pipe.y, pipe.z], [x + 0.05, pipe.y, pipe.z]], pipe.r + 0.05, IRON, 16); shape.box([x - 0.05, pipe.y - 0.06, 0], [x + 0.05, pipe.y + 0.06, 0.3], IRON); }
  s.box(-pipe.half, pipe.half, pipe.y - pipe.r, pipe.y + pipe.r, pipe.z - 0.42, pipe.z + 0.42, IRON, { unseen: true, tone: 'floor', clear: true });
  // the cable goes in over it; a cold lamp hangs over the door, a warm one at the small door for staff, with a book on a string
  shape.box([0.4, 5, -0.7], [1.4, 6, 0.1], IRON, { bevel: 0.05 }); s.lamp([0, 3.55, 0.35], [0.82, 0.92, 1], 16, 9); s.lamp([3.35, 2.6, 0.25], [1, 0.72, 0.42], 8, 6); shape.box([3.2, 2.66, 0], [3.5, 2.72, 0.4], IRON); shape.box([-0.2, 3.62, 0], [0.2, 3.68, 0.5], IRON);
  shape.box([2.35, 0, -0.02], [3.35, 2.1, 0.06], { scan: 'metal-green', tint: [0.4, 0.5, 0.48], grime: 0.6 }, { bevel: 0.02 }); shape.tube([[3.19, 1.05, 0.06], [3.19, 1.05, 0.14]], 0.03, P.brass, 8, true); shape.tube([[3.7, 1.5, 0.05], [3.72, 1.2, 0.1]], 0.008, P.cloth, 5); shape.box([3.57, 0.95, 0.03], [3.87, 1.2, 0.09], { scan: 'plain', tint: [0.5, 0.42, 0.28] }, { bevel: 0.01 });
  // frost along the foot of the wall and on the edge
  for (let i = 0; i < 260; i++) { const x = -hx + hash2(i, 11) * 2 * hx, z = i % 2 ? 0.02 + hash2(i, 12) * 0.5 : out - 0.1 - hash2(i, 12) * 0.7, w = 0.012 + hash2(i, 13) ** 2 * 0.05; if (Math.abs(x) < door.hx && z < 1) continue; shape.tube([[x, 0.001, z], [x, 0.003 + 0.003 * hash2(i, 14), z]], w * 1.7, { scan: 'plain', tint: [0.26, 0.3, 0.35], wet: 0.5 }, 7, true); }
  // a rail round it, open where the landing is
  const rail = (a: readonly [number, number], b: readonly [number, number], n: number): void => { for (const y of [0.55, 1.05]) shape.tube([[a[0], y, a[1]], [b[0], y, b[1]]], 0.024, IRON, 6); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; shape.tube([[x, 0, z], [x, 1.05, z]], 0.028, IRON, 6); } };
  rail([-hx + 0.1, out - 0.1], [hx - 0.1, out - 0.1], 4); rail([hx - 0.1, out - 0.1], [hx - 0.1, 0.1], 3); rail([-hx + 0.1, out - 0.1], [-hx + 0.1, 3], 2);
  s.box(-hx, hx, 0, 1.08, out - 0.14, out - 0.06, IRON, { unseen: true, clear: true }); s.box(hx - 0.14, hx - 0.06, 0, 1.08, 0, out, IRON, { unseen: true, clear: true }); s.box(-hx + 0.06, -hx + 0.14, 0, 1.08, 3, out, IRON, { unseen: true, clear: true });
}
