// The cliff behind the Hanging Village: the painted gorge rock (src/look/green/cliff.ts) on the city's own face, a hand's breadth before its plain wall.
import { Green } from '../../look/green/green';
import { Rock } from '../../look/green/cliff';
import { climber } from '../../look/green/plants';
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import cliff from './cliff.json';
import { luck } from './houses';
import { SECOND } from './second';
import { HOUSES, floorOf, topOf } from './where';

/** where the rock's face stands (x) at that height and place along it */
export function rockAt(y: number, z: number): number {
  const { y: [y0, dy], z: [z0, dz], x } = cliff as unknown as { y: [number, number]; z: [number, number]; x: number[][] }, a = Math.min(x.length - 1.001, Math.max(0, (y - y0) / dy)), b = Math.min(x[0]!.length - 1.001, Math.max(0, (z - z0) / dz)), i = Math.floor(a), j = Math.floor(b), t = a - i, u = b - j;
  return (x[i]![j]! * (1 - u) + x[i]![j + 1]! * u) * (1 - t) + (x[i + 1]![j]! * (1 - u) + x[i + 1]![j + 1]! * u) * t;
}
/** The city's floors go on into the cliff, and nothing of the city stops anybody there: so the painted face does, from floor to eaves, in steps of a metre and a half.
 *  How far out it stands at most, the bulges counted in: `NEAR` before the city's face */
export const NEAR = .42;
export const rockSolids = (): Solid[] => {
  const along = (y: number, z0: number, z1: number, high: number, out: number): Solid[] => Array.from({ length: Math.round((z1 - z0) / 1.5) }, (_, k): Solid => { const n = Math.round((z1 - z0) / 1.5), a = z0 + (z1 - z0) * k / n, b = z0 + (z1 - z0) * (k + 1) / n, x = Math.min(rockAt(y + .9, a), rockAt(y + .9, b)) * .5 + Math.max(rockAt(y + .9, a), rockAt(y + .9, b)) * .5 + out; return { x: x - .8, y: y + high / 2, z: (a + b) / 2, hx: .8, hy: high / 2, hz: (b - a) / 2 + .02, tone: 'wall' }; });
  return [...[0, 1, 2].flatMap((row) => along(floorOf(row) - .1, row ? -124.5 : -131.4, -89.4, 2.7, .3)), ...[0, 1, 2, 3].flatMap((k) => along(331.15 + 6.25 * k, -139.8, -134.6, 2.7, .12)), ...along(333.9, -134.6, -131.4, 2.4, .1)];
};
const SHEET = { wide: 14, high: 18.56 }, noise = (i: number, j: number): number => luck('rock', i * 131 + j * 17);
/** The face from y0 to y1 and z0 to z1, a corner every metre. Beside the plank path it keeps back: there is no room to give away */
export function rock(y0: number, y1: number, z0: number, z1: number): Rock {
  const r = new Rock(), m = Math.round(y1 - y0), n = Math.round(z1 - z0);
  const at = (i: number, j: number): V3 => { const y = y0 + (y1 - y0) * i / m, z = z1 - (z1 - z0) * j / n, off = .08 + luck('layer', Math.floor((y + z * .12) / 1.9)) * .14 + noise(i, j) * .2, beside = z < -131.5 && z > -150 && y < 338; return [beside ? Math.min(-175.35, rockAt(y, z) + off * .3) : rockAt(y, z) + off, y, z]; };
  const id: number[][] = [];
  for (let i = 0; i <= m; i++) id.push(Array.from({ length: n + 1 }, (_, j) => { const p = at(i, j), up = at(Math.min(m, i + 1), j), down = at(Math.max(0, i - 1), j), a = at(i, Math.max(0, j - 1)), b = at(i, Math.min(n, j + 1)), nz = (up[0] - down[0]) / (up[1] - down[1]), nx = (b[0] - a[0]) / (a[2] - b[2]), l = Math.hypot(1, nz, nx); return r.point(p, [1 / l, -nz / l, nx / l], -p[2] / SHEET.wide, (y1 - p[1]) / SHEET.high); }));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const [a, b, c, d] = [id[i]![j]!, id[i]![j + 1]!, id[i + 1]![j + 1]!, id[i + 1]![j]!]; r.tri(a, b, c); r.tri(a, c, d); }
  return r;
}
/** what grows out of its cracks: beside the houses, never behind them, and none in the way */
export function growth(g = new Green()): Green {
  for (let k = 0; k < 24; k++) {
    const z = (k < 14 ? -150 : -172) + luck('grow', k) * (k < 14 ? 60 : 34), y = 336.5 + luck('grow', k + 100) * 20; if ([...HOUSES, ...SECOND].some((h) => Math.abs(z - h.z) < h.wide / 2 + .5 && y > topOf(h) - 1.6 && y < topOf(h) + 4.6) || (z < -163 && z > -171)) continue;
    g.at([rockAt(y, z) + .2, y, z], 90, () => climber(g, { seed: 300 + k, near: 0, wide: .9 + luck('grow', k + 200) * .9, drop: .7 + luck('grow', k + 300) * .9, out: .3 }));
  }
  return g;
}
