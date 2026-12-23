// The way on foot from the black streets up to the Foundry's deck: the city's own flights in the well at the eighth arch carry one to y 51, and from there five
// flights of ours hang from the lid, in the gap between the eighth arch and the ninth, with nothing under them but the river. On every landing somebody left a lamp.
import type { Paint, Shape, V3 } from '../../look/parts/shape';

/** false: the well is shut above the second street, and the Foundry has no hole (its STAIR.open goes with this) */
export const CLIMB: boolean = true;

/** the rows above the second street: a landing of the city's on each, open to the river, and a gate before the street behind it. How much higher than the first (m) */
export const ROWS = [14, 21, 27, 33] as const;
/** a flight: from the middle of its lowest edge to the middle of its highest, straight along x or z; so many steps, so wide */
interface Flight { from: V3; to: V3; n: number; wide: number }
/** a landing: x and z from and to, and how high */
interface Landing { x: readonly [number, number]; z: readonly [number, number]; y: number }
/** The arches leave a gap between them, z 111.4 to 115.35, and under them one stands upright only below y 57 */
export const FLIGHTS: readonly Flight[] = [
  { from: [-54.55, 51, 109.3], to: [-54.55, 54.6, 115.1], n: 20, wide: 1.4 },
  { from: [-56, 54.6, 115.1], to: [-56, 56.4, 112.6], n: 10, wide: 1.4 },
  { from: [-57.4, 56.4, 112.05], to: [-61.7, 59.7, 112.05], n: 17, wide: 1.2 },
  /* (0.3 m lower than the lid would let him stand: whoever steps up needs half a metre of air over his head, and at y 63 one in six stuck a step before the hole) */ { from: [-61.7, 59.7, 114.5], to: [-57.3, 62.7, 114.5], n: 17, wide: 1.2 },
  { from: [-56.6, 62.7, 114], to: [-56.6, 65.03, 111.3], n: 12, wide: 1.4 },
];
export const LANDINGS: readonly Landing[] = [
  { x: [-56.7, -53.85], z: [115.1, 116.5], y: 54.6 }, { x: [-57.4, -55.3], z: [111.2, 112.6], y: 56.4 }, { x: [-63.1, -61.7], z: [111.45, 115.1], y: 59.7 }, { x: [-57.3, -55.9], z: [114, 115.3], y: 62.7 },
];
/** the hole in the lid, as agreed with the Foundry's builder: he steps out at its north side */
export const HOLE = { x: [-57.3, -55.9], z: [111.3, 115.4], y: 65.03 } as const;

const p = (scan: string, tint: V3, wet: number, grime: number): Paint => ({ scan, tint, wet, grime });
const TREAD = p('wood-planks', [1.2, 1, 0.78], 0.4, 0.7), IRON = p('metal-flaking', [1.3, 0.68, 0.52], 0.7, 0.5), BEAM = p('wood-dark', [0.9, 0.75, 0.6], 0.4, 0.8);
/** along a flight: 0 at its foot, 1 at its head */
const on = ({ from, to }: Flight, k: number): V3 => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
/** its direction on the ground, and the one to its left */
const way = ({ from, to }: Flight): { d: readonly [number, number]; l: number } => { const x = to[0] - from[0], z = to[2] - from[2], l = Math.hypot(x, z); return { d: [x / l, z / l], l }; };

/** the open sides, as lines to be railed: along both sides of a flight, and round the landings where no flight begins or ends */
export function edges(): V3[][] {
  const out: V3[][] = FLIGHTS.flatMap((f) => { const { d } = way(f), h = f.wide / 2; return [-1, 1].map((q): V3[] => [on(f, 0), on(f, 1)].map(([x, y, z]): V3 => [x - d[1] * h * q, y, z + d[0] * h * q])); });
  const [a, b, c, d] = LANDINGS as readonly [Landing, Landing, Landing, Landing], line = (y: number, ...v: readonly (readonly [number, number])[]): void => { out.push(v.map(([x, z]): V3 => [x, y, z])); };
  line(a.y, [a.x[1], a.z[0]], [a.x[1], a.z[1]], [a.x[0], a.z[1]], [a.x[0], a.z[0]]); line(b.y, [b.x[1], b.z[1]], [b.x[1], b.z[0]], [b.x[0], b.z[0]], [b.x[0], 111.45]); line(b.y, [b.x[0], 112.65], [-56.7, 112.65]);
  // (the city's top landing has no wall to the north any more: it ends at its floor)
  line(51, [-56.93, 107.8], [-53.5, 107.8]);
  // (the walls of the well end level with that landing: one walked out along the top of them, or came up on to it out of the flight below, and off into the river)
  line(51, [-56.93, 109.22], [-56.93, 116.48], [-53.75, 116.48]);
  line(c.y, [c.x[1], c.z[0]], [c.x[0], c.z[0]], [c.x[0], c.z[1]], [c.x[1], c.z[1]]); line(c.y, [c.x[1], 112.65], [c.x[1], 113.9]); line(d.y, [d.x[0], d.z[1]], [d.x[1], d.z[1]], [d.x[1], d.z[0]]);
  return out;
}

export function climb(s: Shape): void {
  for (const f of FLIGHTS) {
    const { d, l } = way(f), turn = Math.atan2(d[0], d[1]) * 180 / Math.PI, deep = l / f.n, rise = (f.to[1] - f.from[1]) / f.n, h = f.wide / 2;
    for (let i = 0; i < f.n; i++) { const [x, , z] = on(f, (i + 0.5) / f.n), y = f.from[1] + rise * (i + 1); s.at([x, y, z], turn, () => s.box([-h, -0.045, -deep / 2 - 0.02], [h, 0, deep / 2 + 0.012], { ...TREAD, tint: [1.2 - (i * 5 % 4) * 0.12, 1 - (i * 5 % 4) * 0.1, 0.78 - (i * 5 % 4) * 0.08] }, { bevel: 0.006 })); }
    for (const q of [-1, 1]) { const at = (k: number, up: number): V3 => { const [x, y, z] = on(f, k); return [x - d[1] * (h + 0.03) * q, y + up, z + d[0] * (h + 0.03) * q]; }; s.tube([at(0, 0.02), at(1, 0.02)], 0.06, BEAM, 6, true); }
  }
  for (const { x, z, y } of LANDINGS) {
    const long = x[1] - x[0] > z[1] - z[0], n = Math.round((long ? x[1] - x[0] : z[1] - z[0]) / 0.2);
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n - 0.06 / n, paint: Paint = { ...TREAD, tint: [1.2 - (i * 7 % 5) * 0.09, 1 - (i * 7 % 5) * 0.08, 0.78 - (i * 7 % 5) * 0.06] }, mix = (r: readonly [number, number], k: number): number => r[0] + (r[1] - r[0]) * k; if (long) s.box([mix(x, a), y - 0.05, z[0]], [mix(x, b), y, z[1]], paint, { bevel: 0.005 }); else s.box([x[0], y - 0.05, mix(z, a)], [x[1], y, mix(z, b)], paint, { bevel: 0.005 }); }
    for (const q of [0.12, 0.88]) if (long) s.tube([[x[0], y - 0.12, z[0] + (z[1] - z[0]) * q], [x[1], y - 0.12, z[0] + (z[1] - z[0]) * q]], 0.07, BEAM, 6, true); else s.tube([[x[0] + (x[1] - x[0]) * q, y - 0.12, z[0]], [x[0] + (x[1] - x[0]) * q, y - 0.12, z[1]]], 0.07, BEAM, 6, true);
    // (it hangs: iron rods from its corners up to the lid)
    for (const a of x) for (const b of z) if (y < 62) s.tube([[a, y - 0.14, b], [a, 63.9, b]], 0.022, IRON, 5);
  }
  // the lid from below, round the hole: iron plates on beams
  for (const b of LID) s.at([b.x, b.y, b.z], b.yaw * 180 / Math.PI, () => { s.quad([-b.hx, -b.hy - 0.005, -b.hz], [b.hx, -b.hy - 0.005, -b.hz], [b.hx, -b.hy - 0.005, b.hz], [-b.hx, -b.hy - 0.005, b.hz], IRON, { normal: [0, -1, 0] }); });
  for (const x of [-62.2, -60.4, -58.9]) s.box([x - 0.09, 64.55, 111.2], [x + 0.09, 64.93, x > -59 ? 113.7 : 115.5], IRON, { bevel: 0.01 });
  for (const line of edges()) for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 1.3)); for (const up of [0.55, 1.02]) s.tube([[a[0], a[1] + up, a[2]], [b[0], b[1] + up, b[2]]], 0.022, IRON, 5);
    for (let k = 0; k <= n; k++) { const q = k / n, v: V3 = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; s.tube([v, [v[0], v[1] + 1.02, v[2]]], 0.02, IRON, 5); }
  }
}

/** Where he may be on it: from the second street's ceiling up to the paving of the Foundry's deck, whose own ground begins there. Without it he was set back to the landing at y 32 */
export const SHAFT = { min: { x: -63.6, y: 30, z: 107 }, max: { x: -53, y: 65.2, z: 117 } } as const;
/** What of the city's makes room for it: the rail across the top of its own well, and two slabs of the lid that carry nothing; the floor round the hole is laid anew (`climbSolids`) */
export const ROOM = [{ min: { x: -55.9, y: 50.9, z: 108.4 }, max: { x: -53.2, y: 52.3, z: 109.9 } }, { min: { x: -65, y: 63.7, z: 103.5 }, max: { x: -53.4, y: 65.1, z: 123 } }] as const;
interface Yawed { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
const flat = (x0: number, x1: number, z0: number, z1: number, top: number, thick: number): Yawed => ({ x: (x0 + x1) / 2, y: top - thick / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: thick / 2, hz: (z1 - z0) / 2, yaw: 0 });
/** The lid's floor as it was, thinner, with the hole in it: under the Foundry's paving, y 65 */
export const LID: readonly Yawed[] = [
  { x: -60.38, y: 64.97, z: 109.23, hx: 3.88, hy: 0.03, hz: 2.33, yaw: -83.339 * Math.PI / 180 }, flat(-62.03, HOLE.x[0], 113.3, 121.4, 65, 0.06), flat(-58.8, HOLE.x[0], 105, 121.4, 65, 0.06),
  flat(HOLE.x[0], -55.5, 105, HOLE.z[0], 65, 0.06), flat(HOLE.x[1], -55.4, HOLE.z[0], HOLE.z[1], 65, 0.06), flat(HOLE.x[0], -55.35, HOLE.z[1], 121.4, 65, 0.06),
];
/** steps, landings and the lid as floors; the railings as walls out of his reach */
export function climbSolids(): { floors: Yawed[]; walls: Yawed[] } {
  const floors: Yawed[] = [...LID], walls: Yawed[] = [];
  for (const f of FLIGHTS) { const { d, l } = way(f), deep = l / f.n, rise = (f.to[1] - f.from[1]) / f.n, along = Math.abs(d[0]) > 0.5; for (let i = 0; i < f.n; i++) { const [x, , z] = on(f, (i + 0.5) / f.n), top = f.from[1] + rise * (i + 1); floors.push({ x, y: top - 0.15, z, hx: along ? deep / 2 + 0.005 : f.wide / 2, hy: 0.15, hz: along ? f.wide / 2 : deep / 2 + 0.005, yaw: 0 }); } }
  for (const { x, z, y } of LANDINGS) floors.push(flat(x[0], x[1], z[0], z[1], y, 0.3));
  for (const line of edges()) for (let i = 0; i + 1 < line.length; i++) { const a = line[i]!, b = line[i + 1]!, y0 = Math.min(a[1], b[1]), y1 = Math.min(Math.max(a[1], b[1]) + 2.2, 66.1), dx = b[0] - a[0], dz = b[2] - a[2]; walls.push({ x: (a[0] + b[0]) / 2, y: (y0 + y1) / 2, z: (a[2] + b[2]) / 2, hx: Math.abs(dx) / 2 + 0.03, hy: (y1 - y0) / 2, hz: Math.abs(dz) / 2 + 0.03, yaw: 0 }); }
  return { floors, walls };
}
