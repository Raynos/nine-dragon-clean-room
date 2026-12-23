// The lane of the burying, a place of its own till Temple Street (D9) has it: up steps, round a corner, under a low beam and up to the wall where the dead
// lie. Its measures are the grey room's (kit/rooms/coffin.ts), where the coffin was tried; here are its doors, its windows and its lamps.
//
// Metres, y up. He comes from +z, turns to +x at the corner, and the wall is at the far end.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { dice } from '../../look/stand/street';
import { Set4 } from '../m4/build';
import { P, type Paint } from '../m4/paints';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing = Math.PI): Mark => ({ at: V(x, y, z), facing });
/** how high the lane lies after the steps, and before the wall */
export const UP = 1.02, TOP = UP + 0.85;
/** where a foot goes, where they have to lift it together, and where it is over; all along x. And the beam */
export const LANE = { slip: 14.5, lift: 26.6, end: 33.4, beam: 11.8, guards: 21 } as const;
/** The lamps in the order he comes to them. They are drawn by whoever plays it, for they go out before the coffin and come on behind it */
export const LAMPS: readonly Vec[] = [V(-1.45, 3, 11.5), V(1.45, 3, 6.5), V(-1.45, 3, 1.5), V(1.45, 4, -4.5), V(-1.2, 4, -12.7), V(6.5, 4, -9.75), V(14, 4, -12.85), V(19.5, 4, -9.75), V(25, 4, -12.85), V(31, 4.9, -9.75)];

export const lane: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(808), WALLS: readonly Paint[] = [P.plaster, P.pink, P.teal, P.cast, P.plaster], pick = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  // the ground: paving, six steps, paving, five steps, and the place before the wall
  s.floor(-4, 4, 0, -1, 16, P.wetPaving, 1, { wet: true }); s.stair(-1.75, 1.75, 0, -1, -1, 6, 0.17, 0.42, P.stone); s.floor(-4, 40, UP, -18, -3.5, P.wetPaving, 1.6, { wet: true });
  for (let i = 0; i < 5; i++) s.box(27 + i * 0.45, 40, UP - 0.4, UP + 0.17 * (i + 1), -13.4, -9.2, P.stone, { tone: 'floor' });
  /** one house front along the lane: from a to b on the side that looks `way`, its face at `f`. `axis` z: the first part, x: after the corner */
  const front = (axis: 'z' | 'x', a: number, b: number, f: number, way: 1 | -1, y: number, high: number): void => {
    const paint = pick(WALLS), box = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, p: Paint, ghost = true): void => { const w0 = Math.min(f + way * d0, f + way * d1), w1 = Math.max(f + way * d0, f + way * d1); if (axis === 'z') s.box(w0, w1, y0, y1, u0, u1, p, { ghost, clear: ghost }); else s.box(u0, u1, y0, y1, w0, w1, p, { ghost, clear: ghost }); };
    box(a, b, y - 0.6, y + high, -1.6, 0, paint, false); box(a, b, y, y + 0.5, 0, 0.03, P.stone); box(a - 0.1, b + 0.1, y + high, y + high + 0.16, -1.8, 0.35, P.tiles);
    const mid = (a + b) / 2 + (r() - 0.5) * 0.4, door = r() < 0.4 ? P.red : P.wood;
    // (nothing stands out into the way of the box further than a hand)
    box(mid - 0.52, mid + 0.52, y, y + 2.1, 0, 0.05, P.dark); box(mid - 0.45, mid + 0.45, y, y + 2.02, 0.03, 0.08, door); box(mid - 0.6, mid + 0.6, y + 2.1, y + 2.24, 0, 0.1, P.wood); box(mid - 0.62, mid + 0.62, y, y + 0.1, 0, 0.12, P.stone);
    for (const side of [-1, 1]) if (b - a > 3.4) { const m = mid + side * 1.25; if (m - 0.4 > a && m + 0.4 < b) { const lit = r() < 0.6; box(m - 0.4, m + 0.4, y + 1.05, y + 1.95, 0, 0.03, lit ? { scan: 'plain', tint: [1, 0.62, 0.3], glow: 0.3 } : P.dark); for (const u of [-0.4, 0, 0.4]) box(m + u - 0.025, m + u + 0.025, y + 1.05, y + 1.95, 0.03, 0.06, P.wood); } }
    for (let level = 1; y + level * 2.8 + 1.6 < y + high; level++) for (let u = a + 0.7; u < b - 0.6; u += 1.5) { if (r() < 0.25) continue; const v = y + level * 2.8; box(u, u + 0.8, v, v + 1.1, 0, 0.03, r() < 0.45 ? { scan: 'plain', tint: [1, 0.66, 0.36], glow: 0.35 } : P.dark); box(u - 0.08, u + 0.88, v - 0.1, v, 0, 0.14, P.wood); }
  };
  const row = (axis: 'z' | 'x', from: number, to: number, f: number, way: 1 | -1, y: (u: number) => number): void => { for (let u = from; u < to - 0.1;) { const w = Math.min(to - u, 3 + r() * 1.6), e = to - (u + w) < 1.6 ? to : u + w; front(axis, u, e, f, way, y(u), 5 + r() * 4.5); u = e; } };
  row('z', -13.2, 16, -1.7, 1, (z) => (z < -3 ? UP : 0)); row('z', -9.4, 16, 1.7, -1, (z) => (z < -3 ? UP : 0)); row('x', -3.3, 35, -13.2, 1, (x) => (x > 28.8 ? TOP : UP)); row('x', 1.7, 35, -9.4, -1, (x) => (x > 28.8 ? TOP : UP));
  s.box(-4, 4, 0, 6, 16, 16.6, P.cast);
  // the beam: 1.72 m over the lane, and the lid goes at 1.92. A roof hangs on it, so that one sees why it is there
  s.box(11.6, 12, UP + 1.72, UP + 2.1, -13.4, -9.2, P.wood); shape.box([10.9, UP + 2.1, -13.3], [12.7, UP + 2.2, -9.3], P.tiles); for (const z of [-13.05, -9.55]) shape.tube([[11.8, UP, z], [11.8, UP + 1.8, z]], 0.07, P.wood, 8, true);
  // the wall: small stone doors, row over row, each with its two characters worn off and a cup for a stick
  s.box(35, 36, 0, 9, -14, -8.4, P.stone); for (let y = 0; y < 6; y++) for (let i = 0; i < 6; i++) { const z = -12.95 + i * 0.66, v = TOP + 0.25 + y * 0.78; shape.box([34.95, v, z], [35.02, v + 0.64, z + 0.54], { ...P.stone, tint: r() < 0.2 ? [0.3, 0.29, 0.28] : [0.52, 0.52, 0.5] }, { bevel: 0.015 }); shape.box([34.9, v + 0.04, z + 0.22], [34.96, v + 0.1, z + 0.32], P.iron); }
  // white cloth over the lane: nobody has washing out today
  for (const [x0, y0, z0, x1, y1, z1] of [[-1.7, 4.6, 9, 1.7, 4.8, 8.7], [-1.7, 4.9, 3.5, 1.7, 4.7, 3.8], [8.5, 5.4, -13.2, 8.8, 5.6, -9.4], [17, 5.5, -13.2, 16.7, 5.3, -9.4], [23, 5.4, -13.2, 23.2, 5.7, -9.4]] as const) {
    shape.tube([[x0, y0, z0], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.22, (z0 + z1) / 2], [x1, y1, z1]], 0.012, P.iron, 4); for (let i = 1; i < 6; i++) { const k = i / 6, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, y = y0 + (y1 - y0) * k - 0.88 * k * (1 - k), wide = Math.abs(x1 - x0) > 1 ? [0.17, 0.008] : [0.008, 0.2]; shape.box([x - wide[0], y - 0.75 - 0.25 * r(), z - wide[1]], [x + wide[0], y, z + wide[1]], { scan: 'plain', tint: [0.72, 0.7, 0.65], wet: 0 }); }
  }
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: [], wet: 0.25, lights: { clock: 6.4, open: 0.8 },
    marks: { start: mark(0.4, 0, 11.2) }, box: { min: V(-4, -0.5, -18), max: V(36, 4, 16) },
  };
};
