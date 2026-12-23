// The cliff behind the Hanging Village: the painted gorge rock (src/look/green/cliff.ts) on the city's own face, a hand's breadth before its plain wall.
import { Green } from '../../look/green/green';
import { Rock } from '../../look/green/cliff';
import { climber } from '../../look/green/plants';
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import cliff from './cliff.json';
import { HEMP, luck, slack } from './houses';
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
  return [...[0, 1, 2].flatMap((row) => along(floorOf(row) - .1, row ? -124.5 : -131.4, -89.4, 2.7, .3)), ...[0, 1, 2, 3].flatMap((k) => along(331.15 + 6.25 * k, -139.8, -134.6, /* (beside the plank path as high as the next piece: at its top, a chest's height over the treads, he took hold and hung there) */ k ? 2.7 : 5.15, .12)), ...along(333.9, -134.6, -131.4, 2.4, .1)];
};
const SHEET = { wide: 14, high: 18.56 }, noise = (i: number, j: number): number => luck('rock', i * 131 + j * 17);
/** The face from y0 to y1 and z0 to z1, a corner every metre. Beside the plank path it keeps back: there is no room to give away */
export function rock(y0: number, y1: number, z0: number, z1: number): Rock {
  const r = new Rock(), m = Math.round(y1 - y0), n = Math.round(z1 - z0);
  const at = (i: number, j: number): V3 => { const y = y0 + (y1 - y0) * i / m, z = z1 - (z1 - z0) * j / n, off = .08 + luck('layer', Math.floor((y + z * .12) / 1.9)) * .14 + noise(i, j) * .2, beside = z < -131.5 && z > -150 && y < 338; return [beside ? Math.min(-175.35, rockAt(y, z) + off * .3) : rockAt(y, z) + off, y, z]; };
  const id: number[][] = [];
  for (let i = 0; i <= m; i++) id.push(Array.from({ length: n + 1 }, (_, j) => { const p = at(i, j), up = at(Math.min(m, i + 1), j), down = at(Math.max(0, i - 1), j), a = at(i, Math.max(0, j - 1)), b = at(i, Math.min(n, j + 1)), nz = (up[0] - down[0]) / (up[1] - down[1]), nx = (b[0] - a[0]) / (a[2] - b[2]), l = Math.hypot(1, nz, nx); return r.point(p, [1 / l, -nz / l, nx / l], -p[2] / SHEET.wide, (y1 - p[1]) / SHEET.high); }));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const [a, b, c, d] = [id[i]![j]!, id[i]![j + 1]!, id[i + 1]![j + 1]!, id[i + 1]![j]!]; r.tri(a, b, c); r.tri(a, c, d); }
  beds(r); return r;
}
/** Where he arrives the face fills a third of the first picture, and he looks along it: there the painting alone was nothing but long smears. So it lies in beds
 *  of broken stone, before the coarse face and out of it at every edge: from y to y, from z to z, a corner every so many metres */
export const BEDS = { y: [333.3, 338.7], z: [-134.3, -124.7], step: .2 } as const;
/** how far a stone stands out there: whole ledges that dip to the south, each broken into blocks, with a dark joint round every one */
export function bedAt(y: number, z: number): number {
  const lie = (y - BEDS.y[0]) / .47 + (z - BEDS.z[0]) * .16 + Math.sin(z * .9) * .13, k = Math.floor(lie), f = lie - k, wide = .75 + luck('bed', k) * .9, along = z / wide + luck('from', k) * 7, n = Math.floor(along), g = along - n, joint = Math.min(1, Math.min(f, 1 - f) * 5) * Math.min(1, Math.min(g, 1 - g) * wide * 5);
  const edge = Math.min(1, Math.min(y - BEDS.y[0] + .2, BEDS.y[1] - y, z - BEDS.z[0], BEDS.z[1] - z) / .7), most = z < -131.4 ? .13 : .4;
  return -.14 + Math.max(0, edge) * (.14 + most * (.35 + .65 * luck('block', k * 57 + n)) * (.45 + .55 * joint) * (.8 + .2 * f));
}
function beds(r: Rock): void {
  const { y: [y0, y1], z: [z0, z1], step } = BEDS, m = Math.round((y1 - y0) / step), n = Math.round((z1 - z0) / step), face = (y: number, z: number): number => { const x = rockAt(y, z) + bedAt(y, z); return z < -131.4 ? Math.min(-175.3, x) : x; };
  // (the painting's water runs lie along the beds here: seen from the side they draw together into layers)
  const id = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => { const y = y1 - (y1 - y0) * i / m, z = z1 - (z1 - z0) * j / n, d = step * .7, ny = -(face(y + d, z) - face(y - d, z)) / (2 * d), nz = -(face(y, z + d) - face(y, z - d)) / (2 * d), l = Math.hypot(1, ny, nz); return r.point([face(y, z), y, z], [1 / l, ny / l, nz / l], (y - y0) / 7.5, .54 + (z - z0) / 24); }));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const [a, b, c, d] = [id[i]![j]!, id[i]![j + 1]!, id[i + 1]![j + 1]!, id[i + 1]![j]!]; r.tri(a, b, c); r.tri(a, c, d); }
}
/** the iron line with eyes that runs along the rock there, and what hangs on it: whoever steps out from under the stair clips on here */
export function handline(s: Shape): void {
  const RUST: Paint = { scan: 'metal-flaking', tint: [.62, .5, .42], wet: .5, grime: .5 }, y = floorOf(0) + 1.12, eyes = [-131.2, -129.6, -128, -126.4, -124.9].map((z, i): V3 => [rockAt(y, z) + .37, y + (luck('eye', i) - .5) * .09, z]);
  for (const [i, e] of eyes.entries()) { s.tube([[e[0] - .4, e[1], e[2]], e], .016, RUST, 6); const ring = Array.from({ length: 7 }, (_, k): V3 => [e[0] + .035 + Math.sin(k * Math.PI / 3) * .035, e[1] + Math.cos(k * Math.PI / 3) * .035, e[2]]); s.tube(ring, .009, RUST, 4); if (i) slack(s, eyes[i - 1]!, e, .05, .012, RUST, 6); }
  // coils on three of them, one long and two short, and a loose end each
  for (const [i, long] of [[1, .62], [2, .4], [4, .5]] as const) { const [x, h, z] = eyes[i]!; for (let k = 0; k < 3; k++) { const w = .1 + luck('coil', i * 9 + k) * .05, d = long * (.86 + luck('coil', i * 9 + k + 50) * .2), o = (k - 1) * .024; s.tube(Array.from({ length: 11 }, (_, q): V3 => { const t = q * Math.PI / 5; return [x + .03 + o, h - d / 2 + Math.cos(t) * d / 2, z + Math.sin(t) * w]; }), .019, HEMP, 4); } s.tube([[x + .05, h - long * .9, z + .06], [x + .06, h - long * 1.25, z + .09]], .014, HEMP, 5); }
}
/** what grows out of its cracks: beside the houses, never behind them, and none in the way */
export function growth(g = new Green()): Green {
  for (let k = 0; k < 24; k++) {
    const z = (k < 14 ? -150 : -172) + luck('grow', k) * (k < 14 ? 60 : 34), y = 336.5 + luck('grow', k + 100) * 20; if ([...HOUSES, ...SECOND].some((h) => Math.abs(z - h.z) < h.wide / 2 + .5 && y > topOf(h) - 1.6 && y < topOf(h) + 4.6) || (z < -163 && z > -171)) continue;
    g.at([rockAt(y, z) + .2, y, z], 90, () => climber(g, { seed: 300 + k, near: 0, wide: .9 + luck('grow', k + 200) * .9, drop: .7 + luck('grow', k + 300) * .9, out: .3 }));
  }
  return g;
}
