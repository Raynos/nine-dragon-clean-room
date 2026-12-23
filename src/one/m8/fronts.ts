// House fronts for the ways of mission 8, its lane and its street: a wall with a door, windows, some of them lit, and a tiled edge. Nothing stands
// out into the way further than a hand.
import type { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';

export interface Fronts { front(axis: 'z' | 'x', a: number, b: number, f: number, way: 1 | -1, y: number, high: number): void; /** fronts beside each other from one end to the other */ row(axis: 'z' | 'x', from: number, to: number, f: number, way: 1 | -1, y: (u: number) => number): void }
/** `night`: some windows are lit. By day they are glass with the sky in it */
export function fronts(s: Set4, r: () => number, night = true): Fronts {
  const PANE: Paint = { scan: 'plain', tint: [0.1, 0.13, 0.15], wet: 0.7 };
  const WALLS: readonly Paint[] = [P.plaster, P.pink, P.teal, P.cast, P.plaster], pick = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  /** one house front: from a to b on the side that looks `way`, its face at `f`. `axis` z: the first part, x: after the corner */
  const front = (axis: 'z' | 'x', a: number, b: number, f: number, way: 1 | -1, y: number, high: number): void => {
    const paint = pick(WALLS), box = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, p: Paint, ghost = true): void => { const w0 = Math.min(f + way * d0, f + way * d1), w1 = Math.max(f + way * d0, f + way * d1); if (axis === 'z') s.box(w0, w1, y0, y1, u0, u1, p, { ghost, clear: ghost }); else s.box(u0, u1, y0, y1, w0, w1, p, { ghost, clear: ghost }); };
    box(a, b, y - 0.6, y + high, -1.6, 0, paint, false); box(a, b, y, y + 0.5, 0, 0.03, P.stone); box(a - 0.1, b + 0.1, y + high, y + high + 0.16, -1.8, 0.35, P.tiles);
    const mid = (a + b) / 2 + (r() - 0.5) * 0.4, door = r() < 0.4 ? P.red : P.wood;
    // (nothing stands out into the way of the box further than a hand)
    box(mid - 0.52, mid + 0.52, y, y + 2.1, 0, 0.05, P.dark); box(mid - 0.45, mid + 0.45, y, y + 2.02, 0.03, 0.08, door); box(mid - 0.6, mid + 0.6, y + 2.1, y + 2.24, 0, 0.1, P.wood); box(mid - 0.62, mid + 0.62, y, y + 0.1, 0, 0.12, P.stone);
    for (const side of [-1, 1]) if (b - a > 3.4) { const m = mid + side * 1.25; if (m - 0.4 > a && m + 0.4 < b) { const lit = r() < 0.6; box(m - 0.4, m + 0.4, y + 1.05, y + 1.95, 0, 0.03, !night ? PANE : lit ? { scan: 'plain', tint: [1, 0.62, 0.3], glow: 0.3 } : P.dark); for (const u of [-0.4, 0, 0.4]) box(m + u - 0.025, m + u + 0.025, y + 1.05, y + 1.95, 0.03, 0.06, P.wood); } }
    for (let level = 1; y + level * 2.8 + 1.6 < y + high; level++) for (let u = a + 0.7; u < b - 0.6; u += 1.5) { if (r() < 0.25) continue; const v = y + level * 2.8; box(u, u + 0.8, v, v + 1.1, 0, 0.03, r() < 0.45 ? (night ? { scan: 'plain', tint: [1, 0.66, 0.36], glow: 0.35 } : PANE) : P.dark); box(u - 0.08, u + 0.88, v - 0.1, v, 0, 0.14, P.wood); }
  };
  const row = (axis: 'z' | 'x', from: number, to: number, f: number, way: 1 | -1, y: (u: number) => number): void => { for (let u = from; u < to - 0.1;) { const w = Math.min(to - u, 3 + r() * 1.6), e = to - (u + w) < 1.6 ? to : u + w; front(axis, u, e, f, way, y(u), 5 + r() * 4.5); u = e; } };
  return { front, row };
}
