// The two landings below the market. Where the next flight is still overhead
// one can run straight into the shaft. A waist rail alone still lets a dodge
// and leap carry him onto the struts, twenty-five metres below the jump.
import { rail } from '../../look/parts/parts';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { bar } from '../../zone/city/railing';
import { BELOW } from './below';
import type { Set4 } from './own';
import { on } from './where';

const R = 33.4;
function fence(s: Set4, line: V3[]): void {
  rail(s.shape, line, { high: 1.08, every: 1.3, paint: P.iron });
  for (let i = 1; i < line.length; i++) s.solids.push(bar(line[i - 1]!, line[i]!, 1.1));
}

/** At each bend the tin runs to the very edge of the neighbouring sheet.
 * Its low lip toward the hole sheds the drips clear of the rail. */
function roof(s: Set4, from: number, to: number, y: number, first: boolean, last: boolean): void {
  const sheet = (a: number, up: number) => [on(a, R - .13, y + 2.5 + up), on(a, R + 2.37, y + 2.63 + up)] as const;
  const [a, d] = sheet(from, 0), [b, c] = sheet(to, 0), [A, D] = sheet(from, .14), [B, C] = sheet(to, .14);
  const lip: Paint = { ...P.iron, tint: y === -15 ? [.98, .34, .18] : [.24, .66, .58] };
  const { shape } = s;
  // Scan offsets in metres, so the tin at the next bend doesn't repeat the rust spot.
  shape.quad(a, b, c, d, P.roof, { u0: from });
  shape.quad(B, A, D, C, P.roof, { u0: to });
  shape.quad(b, a, A, B, lip);
  shape.quad(d, c, C, D, P.iron);
  if (first) shape.quad(a, d, D, A, P.iron);
  if (last) shape.quad(c, b, B, C, P.iron);
  // The drawn underside and both rims bound exactly the same piece he meets.
  const points = [a, b, c, d, A, B, C, D];
  const x = (a[0] + c[0]) / 2, h = (a[1] + C[1]) / 2, z = (a[2] + c[2]) / 2;
  s.solids.push({ tone: 'wall', x, y: h, z,
    hx: Math.max(...points.map(p => Math.abs(p[0] - x))), hy: C[1] - h, hz: Math.max(...points.map(p => Math.abs(p[2] - z))),
    hull: points.flatMap(p => [p[0] - x, p[1] - h, p[2] - z]) });
}

function shelter(s: Set4, from: number, to: number, y: number, before?: V3, after?: V3): void {
  const n = Math.ceil((to - from) / 8), step = (to - from) / n;
  const feet: V3[] = before ? [before] : [];
  for (let i = 0; i <= n; i++) {
    const a = from + step * i;
    const foot = on(a, R, y);
    feet.push(foot);
    const { shape } = s;
    shape.tube([foot, on(a, R, y + 2.52)], .054, P.iron, 7);
    shape.tube([on(a, R, y + 2.46), on(a, R + 2.34, y + 2.59)], .055, P.iron, 6, true);
    shape.tube([on(a, R, y + 1.88), on(a, R + .91, y + 2.51)], .03, P.iron, 6);
    if (i < n) roof(s, a, from + step * (i + 1), y, !i, i === n - 1);
  }
  if (after) feet.push(after);
  fence(s, feet);
}

/** Turn the ends of the old rails back to the newel posts. Keep the stair
 * and bridge mouths open. Extending BELOW would also extend the unseen
 * edges in guards.ts. These pieces have only their own physical thickness. */
export function lower(s: Set4): void {
  const end = (y: number, side: -1 | 1): V3 => {
    const { deg, r, half } = BELOW.filter(b => b.y === y).at(side < 0 ? 0 : -1)!;
    return on(deg, r, y, side * half);
  };
  shelter(s, -107, -36, -15, undefined, [-19.25, -15, 26.48]);
  fence(s, [end(-15, -1), [-17.04, -15, 27.91]]);
  fence(s, [end(-15, 1), [-1.45, -15, 32.67]]);
  shelter(s, 2.3, 94.6, -15, on(2.3, 32.7, -15));
  shelter(s, -20, 54.1, -33, undefined, [26.53, -33, 19.17]);
  fence(s, [end(-33, -1), [27.97, -33, 16.95]]);
  fence(s, [end(-33, 1), [32.67, -33, 1.45]]);
}
