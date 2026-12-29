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
function roof(s: Set4, from: number, to: number, y: number, first: boolean, last: boolean, inner = R - .13, height = 2.5): void {
  const sheet = (a: number, up: number) => [on(a, inner, y + height + up), on(a, R + 2.37, y + 2.63 + up)] as const;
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

function support(s: Set4, a: number, y: number): void {
  const foot = on(a, R, y);
  const { shape } = s;
  shape.tube([foot, on(a, R, y + 2.52)], .054, P.iron, 7);
  shape.tube([on(a, R, y + 2.46), on(a, R + 2.34, y + 2.59)], .055, P.iron, 6, true);
  shape.tube([on(a, R, y + 1.88), on(a, R + .91, y + 2.51)], .03, P.iron, 6);
  s.shape.box([foot[0] - .083, y, foot[2] - .083], [foot[0] + .083, y + .037, foot[2] + .083], P.iron);
}

function shelter(s: Set4, from: number, to: number, y: number, before?: V3, after?: V3): void {
  const n = Math.ceil((to - from) / 8), step = (to - from) / n;
  const feet: V3[] = before ? [before] : [];
  for (let i = 0; i <= n; i++) {
    const a = from + step * i;
    feet.push(on(a, R, y));
    support(s, a, y);
    if (i < n) roof(s, a, from + step * (i + 1), y, !i && !before, i === n - 1 && !after);
  }
  if (after) feet.push(after);
  fence(s, feet);
  // A mantle can reach the tin at a stair end. Return its guard to the
  // second post, where the descending flight is already clear.
  const end = before ? from : to, direction = before ? 1 : -1;
  fence(s, [0, 1, 2].map(i => on(end + i * step * direction, R - .05, y + 2.57)));
}

/** Carry the same roof across the short old rails between landings. A
 * double jump can go round the last post. The wider sheets run right out
 * over each landing, so ducking under them always leads to a real tread. */
function between(s: Set4, y: number, a: number, b: number) {
  for (let i = 0; i < 5; i++) {
    const angle = a + (b - a) * i / 5;
    roof(s, angle, a + (b - a) * (i + 1) / 5, y, false, i === 4 && y === -33);
    support(s, angle, y);
  }
  support(s, b, y);
}

function landing(s: Set4, from: number, to: number, y: number) {
  roof(s, from, to, y, true, true, 30.14, 2.56);
  for (const a of [from, to]) {
    // The main span bears on the side rails. The projecting beam and
    // knee support the edge over the stair and leave the way through.
    s.shape.tube([on(a, 30.17, y + 2.51), on(a, R, y + 2.55)], .069, P.iron, 7, true);
    s.shape.tube([on(a, R, y + 1.68), on(a, R - 1.51, y + 2.52)], .041, P.iron, 6);
  }
}

/** The old descending handrail drops from under a sprint before he has
 * rounded the first turn. Weld short crosspieces to its inside posts. Only the
 * actual iron stops him, with daylight right through to the shaft. */
function iron(s: Set4, a: V3, b: V3, high = .15, half = .05) {
  const body = bar(a, b, high, half);
  s.solids.push(body);
  // Same corners as the sloped solid, including its two upright ends.
  const { hull, x, y, z } = body, q = (i: number): V3 =>
    [x + hull![3 * i]!, y + hull![3 * i + 1]!, z + hull![3 * i + 2]!];
  for (const [a, b, c, d] of [[2, 3, 7, 6], [4, 5, 1, 0], [1, 5, 7, 3], [4, 0, 2, 6], [0, 1, 3, 2], [5, 4, 6, 7]] as const)
    s.shape.quad(q(a), q(b), q(c), q(d), P.iron);
}

function turn(s: Set4): void {
  const y = -15, r = 30.3;
  iron(s, on(-3.4, r, y + 1.6), on(2.3, r, y + 1.6), .16, .06);
  const at = (i: number, h: number) => on(1.2 + 6 * i, r, y + h - 1.75 * i);
  for (let i = 0; i < 5; i++) {
    for (const h of [3.92, 3.11, 2.35, 1.6, .8]) {
      iron(s, at(i, h), at(i + 1, h));
    }
  }
  iron(s, at(0, 2.38), on(7.2, r, y + 2.38), .15, .06);
  for (let i = 0; i <= 5; i++) {
    s.shape.tube([at(i, -.25 * i), at(i, i === 1 ? 4.28 : 4.07)], .062, P.iron, 7, true);
  }
  s.shape.tube([on(-3.4, r, y + 1), on(-3.4, r, y + 2.56)], .06, P.iron, 7);
}

/** Turn the ends of the old rails back to the newel posts. Keep the stair
 * and bridge mouths open. Extending BELOW would also extend the unseen
 * edges in guards.ts. These pieces have only their own physical thickness. */
export function lower(s: Set4): void {
  const end = (y: number, side: -1 | 1): V3 => {
    const { deg, r, half } = BELOW.filter(b => b.y === y).at(side < 0 ? 0 : -1)!;
    return on(deg, r, y, side * half);
  };
  turn(s);
  between(s, -15, -30.4, -3.4);
  between(s, -33, 59.6, 86.6);
  landing(s, -36, -30.4, -15);
  landing(s, -3.4, 2.3, -15);
  landing(s, 54.1, 59.6, -33);
  shelter(s, -107, -36, -15, undefined, [-19.25, -15, 26.48]);
  fence(s, [end(-15, -1), [-17.04, -15, 27.91]]);
  fence(s, [end(-15, 1), [-1.45, -15, 32.67]]);
  shelter(s, 2.3, 94.6, -15, on(2.3, 32.7, -15));
  shelter(s, -20, 54.1, -33, undefined, [26.53, -33, 19.17]);
  fence(s, [end(-33, -1), [27.97, -33, 16.95]]);
  fence(s, [end(-33, 1), [32.67, -33, 1.45]]);
}
