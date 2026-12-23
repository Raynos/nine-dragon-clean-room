// The cliff behind Coffin Row: the painted gorge rock (src/look/green/cliff.ts) on the city's own face, a hand's breadth before its plain wall. Measured out of the city's
// land every 1.5 m (cliff.json); the wall leans back by 6 cm a metre, which is why the lower road stands half a metre further out than the upper one.
import { hash2 } from '../../core/rng';
import { Rock } from '../../look/green/cliff';
import { Green } from '../../look/green/green';
import { climber } from '../../look/green/plants';
import type { V3 } from '../../look/parts/shape';
import { rockAt } from './face';
import { beside, HIGH, MOUTHS, open } from './mouths';
import { RACKS } from './racks';

const SHEET = { wide: 14, high: 18.56 };
/** The face from y0 to y1 and z0 to z1, a corner every metre. Behind the homes of the climb it keeps back: their rooms begin a hand before it */
export function rock(y0: number, y1: number, z0: number, z1: number): Rock {
  const r = new Rock(), m = Math.round(y1 - y0), n = Math.round(z1 - z0);
  const at = (i: number, j: number): V3 => { const y = y0 + (y1 - y0) * i / m, z = z1 - (z1 - z0) * j / n, off = .06 + hash2(Math.floor((y + z * .12) / 1.9), 5) * .16 + hash2(i, j + 1000) * .2; return [rockAt(y, z) + off * (z > -95.5 && z < -87.5 && y < 156.5 ? .2 : 1), y, z]; }, id: number[][] = [];
  for (let i = 0; i <= m; i++) id.push(Array.from({ length: n + 1 }, (_, j) => { const p = at(i, j), up = at(Math.min(m, i + 1), j), down = at(Math.max(0, i - 1), j), a = at(i, Math.max(0, j - 1)), b = at(i, Math.min(n, j + 1)), nz = (up[0] - down[0]) / (up[1] - down[1]), nx = (b[0] - a[0]) / (a[2] - b[2]), l = Math.hypot(1, nz, nx); return r.point(p, [1 / l, -nz / l, nx / l], -p[2] / SHEET.wide, (y1 - p[1]) / SHEET.high); }));
  // round a stair's mouth each piece is cut into 64, and those in the opening are left out; the small ones lie on the large one, so its edges still meet its neighbours'
  const fine = (i: number, j: number): void => {
    const N = 8, [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], mix = (u: number, v: number): V3 => { const f = (k: 0 | 1 | 2): number => v <= u ? a[k] + (b[k] - a[k]) * (u - v) + (c[k] - a[k]) * v : a[k] + (c[k] - a[k]) * u + (d[k] - a[k]) * (v - u); return [f(0), f(1), f(2)]; };
    const point = (p: V3): number => r.point(p, [.998, .06, 0], -p[2] / SHEET.wide, (y1 - p[1]) / SHEET.high);
    for (let k = 0; k < N; k++) for (let l = 0; l < N; l++) { const mid = mix((k + .5) / N, (l + .5) / N); if (open(mid[1], mid[2])) continue; const [e, f, g, h] = [mix(k / N, l / N), mix((k + 1) / N, l / N), mix((k + 1) / N, (l + 1) / N), mix(k / N, (l + 1) / N)].map(point); r.tri(e!, f!, g!); r.tri(e!, g!, h!); }
  };
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    if (beside(y0 + (y1 - y0) * (i + .5) / m, z1 - (z1 - z0) * (j + .5) / n)) { fine(i, j); continue; }
    const [a, b, c, d] = [id[i]![j]!, id[i]![j + 1]!, id[i + 1]![j + 1]!, id[i + 1]![j]!]; r.tri(a, b, c); r.tri(a, c, d);
  }
  return r;
}
/** what grows out of its cracks: over the racks, between them and under the lower road, never behind them */
export function growth(g = new Green()): Green {
  for (let k = 0; k < 40; k++) {
    const z = -124 + hash2(k, 11) * 72, y = k < 12 ? 144.5 + hash2(k, 12) * 3.5 : 153.5 + hash2(k, 12) * 15; if (RACKS.some((r) => Math.abs(z - r.z) < 2.1 && y > r.y - 1.2 && y < r.y + r.high + 1.4) || (z > -96 && z < -87 && y > 149 && y < 161) || MOUTHS.some((m) => Math.abs(z - m.z) < 2 && y > m.y - 1 && y < m.y + HIGH + 2)) continue;
    g.at([rockAt(y, z) + .2, y, z], 90, () => climber(g, { seed: 500 + k, near: 0, wide: .9 + hash2(k, 13) * .9, drop: .7 + hash2(k, 14) * 1.1, out: .3 }));
  }
  return g;
}
