// What is round the street and across from it. The tower's own walls, stairs and bridges come out of the loaded city (well.json, tools/zone/well.py)
// and are clothed here; the other homes of the ring and of the two rings below get windows. And the middle is no round hole: over the
// crooked bridges hang huts, trusses cross at three heights, sails lie over and under each other. Only Mrs Yiu's column stays free.
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { COLD, TEAL, WARM, lantern, shutFront, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Set4 } from './own';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { house, outlook } from './house';
import { block, shade } from './street';
import { ENDS, LIFT, RAD, RING, on, round, braced } from './where';
import well from './well.json';
import { line as washing } from '../../look/green/washing';

type Rows = readonly (readonly (number | readonly number[])[])[];
const degOf = (x: number, z: number): number => Math.atan2(x, z) / RAD;
const DECK: Paint = { ...P.planks, tint: [0.62, 0.52, 0.42] }, TIN: Paint = { ...P.roof, tint: [0.5, 0.42, 0.38] };

/** One of the great legs that carry the square: a steel pipe in old red lead, a flange every few metres, its ends well inside what they stand on */
function strut(s: Set4, a: V3, b: V3, r: number): void {
  const { shape } = s, long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), at = (d: number): V3 => [a[0] + ((b[0] - a[0]) * d) / long, a[1] + ((b[1] - a[1]) * d) / long, a[2] + ((b[2] - a[2]) * d) / long], lead: Paint = { scan: 'concrete-plain', tint: [0.46, 0.145, 0.1], grime: 1, wet: 0.45 }, rust: Paint = { scan: 'metal-flaking', tint: [0.7, 0.4, 0.3], grime: 0.9, wet: 0.2 };
  shape.tube([at(-r * 1.5), at(long + r)], r * 0.86, lead, 20); const n = Math.max(2, Math.round(long / 3.2)); for (let k = 0; k <= n; k++) { const d = 0.9 + ((long - 1.8) * k) / n; shape.tube([at(d - 0.07), at(d + 0.07)], r, P.iron, 20, true); if (r > 0.9) for (const [q, w] of [[-1, 0.2 + hash2(k, 7) * 0.25], [1, 0.12 + hash2(k, 8) * 0.2]] as const) shape.tube([at(d + q * 0.05), at(d + q * (0.07 + w))], r * 0.872, rust, 20, true); }
  // (rust only where water stands, at the flanges; between them old paint and the welder's seam. Patches as wide as the pipe made it look like cloth)
  if (r > 0.9) { const flat = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / long, dy = (b[1] - a[1]) / long, dz = (b[2] - a[2]) / long, up: V3 = [-dy * dx * long / flat, flat / long, -dy * dz * long / flat], seam = (d: number): V3 => { const c = at(d), q = r * 0.86; return [c[0] + up[0] * q, c[1] + up[1] * q, c[2] + up[2] * q]; }; shape.tube([seam(0), seam(long)], 0.022, { ...lead, grime: 0.9 }, 5); }
}
/** The wall at the rim, 2.6 m high: old paint up to the hip, a worn line over it, a coping of tiles; at its ends too, where a bridge comes in */
function rim(s: Set4, l: number, w: number): void {
  const { shape } = s, y = -1.3, tone: Paint = { ...P.teal, tint: [0.44, 0.58, 0.55] }; for (const side of [1, -1]) { const z = (side * w) / 2; shape.box([-l / 2 - 0.02, y, Math.min(z, z + side * 0.03)], [l / 2 + 0.02, y + 1.15, Math.max(z, z + side * 0.03)], tone); shape.box([-l / 2 - 0.03, y + 1.15, Math.min(z, z + side * 0.045)], [l / 2 + 0.03, y + 1.21, Math.max(z, z + side * 0.045)], P.red); const x = (side * l) / 2; shape.box([Math.min(x, x + side * 0.03), y, -w / 2], [Math.max(x, x + side * 0.03), y + 1.15, w / 2], tone); shape.box([Math.min(x, x + side * 0.045), y + 1.15, -w / 2], [Math.max(x, x + side * 0.045), y + 1.21, w / 2], P.red); shape.at([x + side * 0.05, 0, 0], side * 90, () => { shape.bill(side > 0 ? 3 : 8, [-1.2, -0.35, 0.02], 0.62); shape.bill(side > 0 ? 7 : 1, [-0.3, -0.2, 0.02], 0.7); }); }
  shape.box([-l / 2 - 0.1, 1.3, -w / 2 - 0.12], [l / 2 + 0.1, 1.42, w / 2 + 0.12], P.tiles, { bevel: 0.02 });
}
/** the city's own walls, rings, struts, stairs and bridges. They are solid already */
export function walls(s: Set4): void {
  const { shape } = s;
  for (const [x, y, z, l, h, w, deg, arch] of well.boxes as Rows as readonly [number, number, number, number, number, number, number, (readonly number[])?][]) {
    const r = Math.hypot(x, z), top = y + h / 2, slab = l > 9 && l < 9.4 && w > 13, bridge = r < 45 && Math.abs(h - 1.1) < 0.01 && w === 2.4, low = y < -2, roof = h < 0.2 && w > 8;
    const paint: Paint = roof ? TIN : bridge ? DECK : slab ? (low ? { ...P.paving, tint: [0.74, 0.72, 0.68] } : { ...P.cast, tint: [0.66, 0.64, 0.6], wet: 0.3 }) : { scan: low ? 'concrete-stained' : 'concrete-dark', tint: low ? [0.66, 0.63, 0.57] : [0.78, 0.75, 0.69], grime: 0.85, wet: 0.25 };
    shape.at([x, y, z], deg, () => {
      if (!arch) { shape.box([-l / 2, -h / 2, -w / 2], [l / 2, h / 2, w / 2], paint, h > 1 && r < 40 && y > -4 ? { bevel: 0.03 } : undefined); if (l > 9.8 && h < 2.7 && h > 2.5) rim(s, l, w); /* (the outer walls of the rings below: blank, they were one black drum from every street across) */ if (r > 46 && l > 9.8 && h > 4) shape.at([0, 0, w / 2], 0, () => outlook(shape, [-l / 2 + 0.4, l / 2 - 0.4], [-h / 2 + 1.1, h / 2 - 0.4], Math.round(deg * 3 + y))); return; }
      const [half, tall] = arch as readonly [number, number]; shape.box([-l / 2, -h / 2, -w / 2], [-half, h / 2, w / 2], paint); shape.box([half, -h / 2, -w / 2], [l / 2, h / 2, w / 2], paint); shape.box([-half, -h / 2 + tall, -w / 2], [half, h / 2, w / 2], paint);
    });
    if (l * w > 12 && (h > 2 || top < 8)) s.light.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, yaw: deg * RAD });
  }
  for (const [ax, ay, az, bx, by, bz, n, deep, wide] of well.flights as unknown as number[][]) {
    const deg = Math.atan2(bx! - ax!, bz! - az!) / RAD, rise = (by! - ay!) / (n! - 1);
    for (let i = 0; i < n!; i++) { const k = i / (n! - 1); shape.at([ax! + (bx! - ax!) * k, ay! + (by! - ay!) * k, az! + (bz! - az!) * k], deg, () => shape.box([-wide! / 2, -Math.max(rise, 0.1), -deep! / 2 - 0.02], [wide! / 2, 0, deep! / 2 + 0.02], P.stone)); }
  }
  for (const [ax, ay, az, bx, by, bz, high, thick] of well.rails as unknown as number[][]) {
    if (braced([ax!, ay!, az!, bx!, by!, bz!, high!, thick!])) continue;
    if (thick! > 1) { strut(s, [ax!, ay!, az!], [bx!, by!, bz!], thick! / 2); continue; }
    if (thick! > 0.25) { shape.tube([[ax!, ay!, az!], [bx!, by!, bz!]], thick! / 2, P.iron, 8); continue; }
    const up = high! / 2 - 0.03; for (const d of [up, 0]) shape.tube([[ax!, ay! + d, az!], [bx!, by! + d, bz!]], 0.022, P.iron, 5); for (let k = 0; k <= 4; k++) { const f = k / 4, x = ax! + (bx! - ax!) * f, y = ay! + (by! - ay!) * f, z = az! + (bz! - az!) * f; shape.tube([[x, y - up - 0.05, z], [x, y + up, z]], 0.016, P.iron, 4); }
  }
}
/** the rest of the ring: somebody lives in every bay but those where a bridge arrives. `built`: where the city has a block already */
export function across(s: Set4): void {
  const built = new Map((well.homes as unknown as number[][]).filter(([x, y, z, , h]) => Math.hypot(x!, z!) < 43 && y! - h! / 2 > -0.5).map(([x, , z, , h]) => [Math.round(degOf(x!, z!) / RING.bay - 0.5), h!]));
  for (let k = -16; k < 16; k++) {
    const deg = (k + 0.5) * RING.bay, high = built.get(k) ?? [6.6, 9.8, 7.4, 12.9, 6.2, 9.4][Math.floor(hash2(k + 40, 5) * 6)]!; if (deg < ENDS[0] && deg > ENDS[1] || Math.abs(deg - 90) < 9) continue;
    const [x, z] = round(deg, RING.front), deep = built.has(k) ? 7.9 : 5.2, r = (n: number): number => hash2(k + 90, n); s.shape.at([x, 0, z], deg + 180, () => house(s.shape, { wide: 6.8, high, deep, seed: 40 + k, below: r(1) < 0.55 ? 'shop' : 'shut', room: [ROOMS.goods, ROOMS.herbs, ROOMS.noodleShop, ROOMS.roast][Math.floor(r(2) * 4)]!, word: r(3) < 0.3 ? ['藥', '押', '茶', '酒'][Math.floor(r(4) * 4)]! : undefined, far: true })); block(s, deg, RING.front + deep / 2 + 0.05, 0, 0, [6.8, high, deep], true);
    if (r(5) < 0.7) { const p = on(deg, RING.front - 1.2, 2.9, r(6) * 4 - 2); s.shape.at(p, deg + 180, () => shade(s, r(7) < 0.75 ? WARM : r(7) < 0.9 ? COLD : TEAL, 12)); }
  }
  // the homes of the two rings below, seen from the rail
  for (const [x, y, z, l, h, w, deg] of well.homes as unknown as [number, number, number, number, number, number, number][]) {
    const r = Math.hypot(x, z), foot = y - h / 2; if (foot > -0.5) continue; const a = degOf(x, z), seed = Math.round(a * 7 + foot); if (r > 43) continue;
    s.shape.at([...pair(a, r - w / 2, foot)], a + 180, () => front(s, l, h, w, seed)); if (hash2(seed, 3) < 0.5) s.shape.at([...pair(a, r - w / 2 - 1.3, foot + 2.7)], a + 180, () => shade(s, hash2(seed, 4) < 0.7 ? WARM : TEAL, 14)); void deg;
  }
}
const pair = (deg: number, r: number, y: number): V3 => { const [x, z] = round(deg, r); return [x, y, z]; };
/** a front far below: a wall, its windows, a shop's light at its foot */
function front(s: Set4, wide: number, high: number, deep: number, seed: number): void {
  const { shape } = s, w = wide / 2, r = (k: number): number => hash2(seed + 1500, k), holes: Hole[] = [[-w + 0.6, 0, w - 0.6, 2.6]], rooms = [ROOMS.living, ROOMS.kitchen, ROOMS.bedroom, ROOMS.workshop]; for (let y = 3.6; y + 1.7 < high; y += 3) for (const x of [-2, 0, 2]) if (r(y * 3 + x) < 0.8) holes.push([x - 0.75, y, x + 0.75, y + 1.4]);
  wallWith(shape, [-w, 0, w, high], holes, [P.plaster, P.cast, P.teal, P.pink][Math.floor(r(1) * 4)]!, 0.25);
  // (whoever has shut for the evening has let his shutter down: an unlit room behind five metres of glass was a black hole, and the stair up passes right by it)
  const awake = r(3) < 0.65; if (!awake) shutFront(shape, { wide: wide - 1.2, high: 2.6, tint: r(6) < 0.5 ? [0.42, 0.56, 0.54] : [0.66, 0.5, 0.4] });
  holes.forEach(([x0, y0, x1, y1], i) => { if (i || awake) shape.pane({ at: [x0, y0, -0.18], wide: x1 - x0, tall: y1 - y0, room: i ? rooms[Math.floor(r(i + 20) * 4)]! : r(2) < 0.5 ? ROOMS.goods : ROOMS.noodleShop, lit: i ? (r(i + 40) < 0.5 ? 0.8 : 0) : 0.8 }); });
  if (r(5) < 0.6) { shape.quad([-w, 2.7, 1.3], [w, 2.7, 1.3], [w, 3.1, 0], [-w, 3.1, 0], TIN); shape.quad([w, 2.68, 1.3], [-w, 2.68, 1.3], [-w, 3.08, 0], [w, 3.08, 0], TIN); } shape.box([-w, 0, -deep], [w, high, -0.3], { ...P.cast, tint: [0.5, 0.48, 0.45] });
}

/** a hut of tin and boards that hangs from ropes over a bridge or under a truss; `at`: the middle of its floor */
function hut(s: Set4, at: V3, turn: number, seed: number, ropes = 4.5): void {
  const { shape } = s, r = (k: number): number => hash2(seed + 900, k), lit = r(1) < 0.75 ? 0.8 : 0, holes: Hole[] = [[-1.5, 0.95, -0.2, 1.95], [0.5, 0.95, 1.5, 1.95]]; shape.at(at, turn, () => {
    shape.box([-2.2, -0.16, -1.4], [2.2, 0, 1.4], P.planks); for (const deg of [0, 180]) shape.at([0, 0, 0], deg, () => shape.at([0, 0, 1.3], 0, () => { wallWith(shape, [-2.1, 0, 2.1, 2.5], holes, r(2) < 0.5 ? P.brick : { ...P.roof, tint: r(3) < 0.5 ? [0.34, 0.5, 0.5] : [0.66, 0.5, 0.4] }, 0.12); for (const [x0, y0, x1, y1] of holes) window(shape, { at: [x0, y0], wide: x1 - x0, tall: y1 - y0, lit, room: r(4) < 0.5 ? ROOMS.workshop : ROOMS.living, panes: 2 }); }));
    for (const x of [-2.1, 2.1]) shape.box([x - 0.05, 0, -1.3], [x + 0.05, 2.5, 1.3], P.brick); shape.box([-2.4, 2.5, -1.7], [2.4, 2.58, 1.7], TIN); if (ropes) for (const x of [-2, 2]) for (const z of [-1.3, 1.3]) shape.tube([[x, 2.58, z], [x * 0.3, 2.58 + ropes, z * 0.2]], 0.018, P.iron, 5);
    shape.at([1.8, -0.35, 1.5], 0, () => lantern(shape, { size: 0.26, colour: seed % 2 ? [1, 0.4, 0.14] : [0.2, 0.9, 0.8] })); if (lit) shape.lamp({ at: [0, 1.6, 2.1], colour: WARM, power: 11, reach: 7, kind: 'room' });
  });
}
/** a truss from wall to wall: its two ends by angle, its height. None comes near the lift's column */
interface Truss { a: number; b: number; y: number; hut?: number; wash?: boolean }
export const TRUSSES: readonly Truss[] = [{ a: -2, b: -118, y: 6.3, wash: true }, { a: 22, b: 118, y: 7.4, hut: 0.35 }, { a: 170, b: 70, y: 12.2, hut: 0.6, wash: true }, { a: -68, b: -172, y: 11, hut: 0.55 }, { a: -40, b: 48, y: -6.5, hut: 0.62, wash: true }, { a: -128, b: 142, y: -8.2, hut: 0.4 }];
function trusses(s: Set4): void {
  const { shape } = s; TRUSSES.forEach(({ a, b, y, hut: at, wash }, i) => {
    const up = y > 0 ? RING.front + 0.3 : RING.edge, [ax, az] = round(a, up), [bx, bz] = round(b, up), long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax) / RAD, r = (k: number): number => hash2(i + 800, k), h = long / 2;
    s.place([(ax + bx) / 2, y, (az + bz) / 2], turn, () => {
      for (const q of [0, 0.8]) shape.box([-h, q, -0.13], [h, q + 0.1, 0.13], P.iron); const n = Math.round(h / 0.75); for (let k = 0; k < n; k++) shape.tube([[-h + (long * k) / n, k % 2 ? 0.8 : 0.1, 0], [-h + (long * (k + 1)) / n, k % 2 ? 0.1 : 0.8, 0]], 0.035, P.iron, 5);
      const line = (t: number): V3 => [-h * 0.8 + t * h * 0.95, -0.25 - Math.sin(t * Math.PI) * 0.8, 0.25]; if (wash) { washing(s.wash, shape, line(0), line(1), { seed: 90 + i, near: 0, smooth: 0.4 }); return; } shape.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(line), 0.008, P.black, 4);
      for (let k = 1; k < 14; k++) { const [x, q, z] = line(k / 14); if (k % 3 === 0) shape.at([x, q - 0.25, z], 0, () => shade(s, k % 2 ? WARM : i % 2 ? TEAL : COLD, 12)); }
    });
    if (at !== undefined) hut(s, [ax + (bx - ax) * at, y - 3.6, az + (bz - az) * at], turn, i, 1.3);
  });
}
/** one stretch of canvas between four points, sagging, seen from both sides */
export function sail(s: Set4, a: V3, b: V3, c: V3, d: V3, tint: readonly [number, number, number], sag: number): void {
  const paint: Paint = { ...P.cloth, tint, wet: 0.2 }, n = 7, at = (u: number, v: number): V3 => { const m = (k: 0 | 1 | 2): number => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v; return [m(0), m(1) - Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * sag, m(2)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [at(i / n, j / n), at((i + 1) / n, j / n), at((i + 1) / n, (j + 1) / n), at(i / n, (j + 1) / n)] as const, seam: Paint = j % 3 === 2 ? { ...paint, tint: [tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.8] } : paint; s.shape.quad(q[0], q[1], q[2], q[3], seam); s.shape.quad(q[3], q[2], q[1], q[0], seam); }
}
/** by the angles of the edge it hangs on, how far in it reaches, its height there and at its inner side. Below the street none hangs over the stairs (-36 to -77, 103 to 144) */
const SAILS: readonly (readonly [from: number, to: number, r: number, inner: number, y: number, dy: number, tint: readonly [number, number, number]])[] = [
  [-70, -100, 40, 25, 8.4, -1.6, [0.44, 0.17, 0.1]], [-7, -23, 37, 27, 11.6, -1.2, [0.4, 0.33, 0.2]], [24, 50, 36, 25, 12.4, -1.4, [0.12, 0.25, 0.26]], [100, 138, 33, 15, 9, -1.8, [0.42, 0.27, 0.09]], [-130, -166, 33, 14, 7.2, 1.6, [0.3, 0.28, 0.22]], [165, 194, 33, 13, 4.6, 0.8, [0.36, 0.12, 0.09]],
  [14, 38, 32, 15, -5.4, -1, [0.24, 0.26, 0.24]], [-120, -160, 32, 15, -4.2, -1.4, [0.33, 0.22, 0.12]], [58, 98, 32, 14, -6, 0.9, [0.14, 0.2, 0.24]], [148, 184, 32, 17, -9.5, 0.5, [0.36, 0.2, 0.1]],
];
function sails(s: Set4): void { for (const [from, to, r, inner, y, dy, tint] of SAILS) { const mid = (from + to) / 2, [a, b, c, d] = [pair(from, r, y), pair(to, r, y + 0.7), pair(mid + (to - mid) * 1.25, inner, y + dy), pair(mid + (from - mid) * 1.25, inner, y + dy - 0.5)]; sail(s, a, b, c, d, tint, 1.9); for (const [p, deg] of [[a, from], [b, to]] as const) s.shape.tube([p, pair(deg, y > 0 ? RING.front : RING.edge, p[1] + 0.8)], 0.018, P.black, 4); } }
/** the lift's four guides from top to bottom, and the head they hang in: two trusses side by side and the great sheaves */
function guides(s: Set4): void {
  const { shape } = s, q = LIFT.half; for (const x of [-q, q]) for (const z of [-q, q]) shape.tube([[x, 13.6, z], [x, -34, z]], 0.035, P.iron, 5);
  for (const z of [-q, q]) { const h = Math.sqrt(RING.front ** 2 - q * q); for (const y of [13.6, 14.9]) shape.box([-h, y, z - 0.16], [h, y + 0.16, z + 0.16], P.iron); const n = 44; for (let k = 0; k < n; k++) shape.tube([[-h + (2 * h * k) / n, k % 2 ? 14.9 : 13.76, z], [-h + (2 * h * (k + 1)) / n, k % 2 ? 13.76 : 14.9, z]], 0.05, P.iron, 5); for (const x of [-h, h]) shape.box([x - 0.3, 6, z - 0.3], [x + 0.3, 13.6, z + 0.3], P.iron); }
  for (const x of [-1.2, 1.2]) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, b = ((k + 1) / 24) * Math.PI * 2; shape.tube([[x, 16 + Math.sin(a) * 1.1, Math.cos(a) * 1.1], [x, 16 + Math.sin(b) * 1.1, Math.cos(b) * 1.1]], 0.09, P.iron, 6); if (k % 4 === 0) shape.tube([[x, 16, 0], [x, 16 + Math.sin(a) * 1.05, Math.cos(a) * 1.05]], 0.035, P.iron, 5); }
  shape.box([-2.2, 15.05, -4.9], [2.2, 15.2, 4.9], P.planks); for (const x of [-3, 3]) shape.at([x, 13.4, 0], 0, () => shade(s, COLD, 20));
}
export function middle(s: Set4): void {
  walls(s); across(s); trusses(s); sails(s); guides(s);
  for (const [i, [x, y, z, , h, , deg]] of (well.huts as unknown as number[][]).entries()) hut(s, [x!, y! - h! / 2, z!], deg!, 20 + i, 0);
}
