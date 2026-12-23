// Two forms the street needs again and again: what is turned on a wheel, round in the light, and the cut edge of a cloth.
import type { Paint, Shape, V3 } from '../../look/parts/shape';

/** Turned on a wheel: radius and height from the foot up, round the upright. Soft in the light, but where the outline turns by more than some 50 degrees there is an edge */
export function turned(s: Shape, rows: readonly (readonly [r: number, y: number])[], paint: Paint, n = 16): void {
  const out = rows.slice(1).map(([r, y], i): readonly [number, number] => { const [a, b] = rows[i]!, l = Math.hypot(r - a, y - b) || 1; return [(y - b) / l, (a - r) / l]; });
  const soft = (i: number, by: number): readonly [number, number] => { const a = out[i]!, b = out[i + by]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.62) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  let run = 0; for (let i = 0; i + 1 < rows.length; i++) {
    const ring = ([r, y]: readonly [number, number], [x, up]: readonly [number, number], v: number): number[] => Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); return s.point([c * r, y, d * r] as V3, [c * x, up, d * x], a * Math.max(r, 0.05), v, paint); });
    const [a, b] = [rows[i]!, rows[i + 1]!], long = Math.hypot(b[0] - a[0], b[1] - a[1]), low = ring(a, soft(i, -1), run), high = ring(b, soft(i, 1), run + long); run += long;
    for (let k = 0; k < n; k++) { if (a[0] > 0) s.tri(low[k + 1]!, low[k]!, high[k]!); if (b[0] > 0) s.tri(low[k + 1]!, high[k]!, high[k + 1]!); else if (!(a[0] > 0)) continue; }
  }
}
/** The edge of a cloth that hangs over its front: a bow under every strip, and two strips meet at the same height. `line`: its upper edge, one point more than there are strips; `more`: what
 *  hangs lower still, 0 to 1 along the whole */
export function fringe(s: Shape, line: readonly V3[], down: number, paint: (strip: number) => Paint, more: (u: number) => number = () => 0): void {
  const n = line.length - 1, m = 5; for (let i = 0; i < n; i++) {
    const [a, b] = [line[i]!, line[i + 1]!], at = (k: number, low: boolean): V3 => { const t = k / m, h = low ? down * (0.62 + 0.38 * Math.sin(Math.PI * t)) + more((i + t) / n) : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - h, a[2] + (b[2] - a[2]) * t]; };
    for (let k = 0; k < m; k++) { const c = [at(k, true), at(k + 1, true), at(k + 1, false), at(k, false)] as const; s.quad(c[0], c[1], c[2], c[3], paint(i)); s.quad(c[1], c[0], c[3], c[2], paint(i)); }
  }
}
