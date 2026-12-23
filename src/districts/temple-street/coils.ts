// The incense coils over the way: cones of one long thread each, on lines from the ribs. They burn from the rim upwards, and all evening light comes from them.
//
//   HANG             where each one hangs, worked out once: the ash and the lamps ask it too
//   coils(s)         all of them, with their lines, embers, red tags and the light they give
//
// Free: nothing lower than 4.6 m. The lowest hang at the sides; over the way itself they climb, so that the lens has air under them.
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { BACK, FRONT, HOUSES, PIECE, RIB } from './where';

export interface Coil { q: number; s: number; /** its lower rim */ y: number; /** the rim's radius when it was new */ r: number; turns: number; /** how much of the thread is left, 0 to 1 */ left: number; /** where its thread ends */ from: number; lamp: boolean }
const INCENSE: Paint = { scan: 'plain', tint: [0.36, 0.2, 0.075], wet: 0 }, OLD: Paint = { scan: 'plain', tint: [0.24, 0.12, 0.05], wet: 0 }, LINE: Paint = { scan: 'plain', tint: [0.05, 0.045, 0.04], wet: 0 }, TAG: Paint = { scan: 'plain', tint: [0.28, 0.02, 0.012], wet: 0 }, ASH: Paint = { scan: 'plain', tint: [0.42, 0.4, 0.38], wet: 0 };
/** the ember, from its end back up the thread: it fades within half a turn */
const EMBER: readonly Paint[] = [[1, 0.3, 0.05, 0.85], [1, 0.2, 0.03, 0.45], [0.9, 0.13, 0.02, 0.2], [0.5, 0.08, 0.02, 0.1]].map(([r, g, b, glow]) => ({ scan: 'plain', tint: [r!, g!, b!], glow, wet: 0 }));
export const EMBER_LIGHT = [1, 0.34, 0.11] as const;

const near = (q: number, s: number): boolean => [...FRONT, ...BACK].some(([x, z]) => Math.max(Math.abs(x - q), Math.abs(z - s)) < 2.55), house = (q: number, s: number, r: number) => HOUSES.find((h) => q < h.front + r + 0.3 && Math.abs(h.s - s) < h.half + r + 0.2);
export const HANG: readonly Coil[] = (() => {
  const all: Coil[] = []; let n = 0;
  for (let i = 0, s = PIECE[0] + 0.9; s < PIECE[1]; i++, s += 1.1) for (const [k, q0] of [-8.7, -7.2, -5.6, -4.1, -2.6, -1.1, 0.7, 2.4].entries()) {
    const f = (m: number): number => hash2(i * 9 + k + 900, m), q = q0 + (f(0) - 0.5) * 0.9, z = s + (f(1) - 0.5) * 0.8, r = f(2) < 0.3 ? 0.42 + f(3) * 0.14 : 0.66 + f(3) * 0.24; if (near(q, z) || f(4) < 0.12) continue;
    const vault = 1 - Math.min(1, Math.abs(q + 2.6) / 5), low = house(q, z, r) ? 10.4 : 4.6 + vault * 1.5, y = low + f(5) ** 1.7 * (15.5 - low);
    // (none through another: they may hang one over the other, 1.4 m apart)
    if (all.some((o) => Math.hypot(o.q - q, o.s - z) < o.r + r + 0.12 && Math.abs(o.y - y) < 1.4)) continue;
    all.push({ q, s: z, y, r, turns: r > 0.6 ? 11 : 8, left: 0.55 + f(6) * 0.45, from: f(7) * 6.28, lamp: false });
  }
  // of the low ones every third gives real light; the others only glow
  for (const c of [...all].sort((a, b) => a.y - b.y)) if (c.y < 9.5 && all.every((o) => !o.lamp || Math.hypot(o.q - c.q, o.s - c.s) > 4.2) && n < 14) { c.lamp = true; n++; }
  return all;
})();

export function coil(shape: Shape, { r, turns, left, from }: Pick<Coil, 'r' | 'turns' | 'left' | 'from'>): void {
  // The cone stands on its rim at 0; its top is where the line holds it. `t` runs from the top (0) to the rim (1), evenly along the thread
  const high = r * 1.25, thick = r > 0.6 ? 0.0135 : 0.01, at = (t: number): V3 => { const u = Math.sqrt(t), a = from + u * turns * Math.PI * 2; return [Math.cos(a) * r * u, high * (1 - u ** 1.15), Math.sin(a) * r * u]; };
  const long = Math.PI * r * turns, run = (t0: number, t1: number, paint: Paint, wide = thick): void => { const n = Math.max(2, Math.ceil(((t1 - t0) * long) / (r * 0.3))); shape.tube(Array.from({ length: n + 1 }, (_, i) => at(t0 + ((t1 - t0) * i) / n)), wide, paint, 4); };
  const step = (r * 0.8) / long; run(0.004, left - step * 4, r > 0.6 ? INCENSE : OLD); for (const [i, p] of EMBER.entries()) run(left - step * (i + 1), left - step * i, p, thick * (i ? 1.1 : 1.35));
  // a finger of ash still hangs on the end; a cross of wire carries the thread
  const e = at(left), d = at(left + step * 0.4); shape.tube([e, [d[0], e[1] - 0.012, d[2]]], thick * 0.8, ASH, 4); const u = Math.sqrt(left);
  for (const a of [0, 1.571, 3.142, 4.712]) shape.tube([[0, high, 0], [Math.cos(a) * r * u, high * (1 - u ** 1.15) + 0.02, Math.sin(a) * r * u]], 0.004, LINE, 3);
  const w = r * 0.1, l = r * 0.62; for (const q of [1, -1]) shape.quad([-w * q, high * 0.3 - l * 0.5, 0], [w * q, high * 0.3 - l * 0.5, 0], [w * q, high * 0.3 + l * 0.5, 0], [-w * q, high * 0.3 + l * 0.5, 0], TAG);
}
export function coils(shape: Shape): void {
  for (const c of HANG) {
    const top = c.y + c.r * 1.25; shape.at([c.q, c.y, c.s], 0, () => coil(shape, c)); shape.tube([[c.q, top, c.s], [c.q, RIB - 1.62, c.s]], 0.007, LINE, 3);
    if (c.lamp) shape.lamp({ at: [c.q, c.y - 0.35, c.s], colour: EMBER_LIGHT, power: 23, reach: 11, kind: 'lamp' });
  }
  // the bamboo they hang from, tied under the ribs
  for (const q of [-8.3, -6.2, -4.1, -2.1, 0.4, 2.3]) for (const d of [-0.32, 0.3]) shape.tube([[q + d, RIB - 1.6, PIECE[0]], [q + d + 0.05, RIB - 1.72, 14], [q + d, RIB - 1.6, PIECE[1]]], 0.05, { scan: 'wood-planks', tint: [0.4, 0.31, 0.18], grime: 0.8, wet: 0 }, 6);
}
