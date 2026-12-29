// The gorge that the seven black streets lie in, both banks of it, under the arches of the river street: the city's own pieces (gorge.json, taken out by
// tools/zone/gorge.py) in this district's surfaces and light, since the plain city's own light knows no place where none gets in. Seen across the river
// or from a stair; only the first street has rooms and things (homes.ts, left.ts).
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, dot, float, mix, normalize, positionWorld, sin, smoothstep, time, transformNormalToView, vec2, vec3 } from 'three/tsl';
import { hash2 } from '../../core/rng';
import { arch } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { CLIMB } from './climb';
import gorge from './gorge.json';
import { SINKER } from './sump';
import { returnWall, sinkerRow } from './sinkers';
import { ABOVE, BAYS, FLOOR, GORGE, WATER } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type Frame = readonly [x: number, z: number, turn: number];
const RAD = Math.PI / 180, BACK = -4.2, SLAB = 0.6, SPRING = 53, p = (scan: string, tint: V3, wet: number, grime: number): Paint => ({ scan, tint, wet, grime });
const PIER = p('concrete-stained', [0.6, 0.67, 0.8], 0.5, 1), STONE = p('paving-granite', [1, 0.97, 0.92], 0.9, 0.6), UNDER = p('concrete-dark', [0.8, 0.8, 0.8], 0.5, 1), WALL = p('concrete-cast', [0.64, 0.7, 0.82], 0.35, 0.9), IRON = p('metal-flaking', [1.4, 0.7, 0.55], 0.8, 0.4), ROCK = p('rock-dark', [0.5, 0.52, 0.56], 0.7, 1), HOLE: Paint = { scan: 'plain', tint: [0.016, 0.017, 0.02], wet: 0.35 };
const LIME: readonly Paint[] = [p('plaster-mossy', [1.2, 1.15, 1.05], 0.2, 0.8), p('plaster-teal', [1.05, 1.2, 1.1], 0.2, 0.8), p('plaster-pink', [1.15, 1, 0.95], 0.2, 0.8), p('concrete-boards', [1, 0.95, 0.9], 0.2, 0.9)], DOORS: readonly Paint[] = [p('wood-planks', [0.6, 0.45, 0.35], 0.2, 0.7), p('metal-green', [0.8, 0.9, 0.8], 0.3, 0.7), p('wood-dark', [0.9, 0.5, 0.4], 0.2, 0.7)];
/** the foot of that rock, from its corner at the first bay upstream: seen from the river, left to right */
const GATE: readonly (readonly [x: number, z: number])[] = [[-85.6, 84.2], [-93.2, 84.2], [-93.2, 77], [-89.2, 77], [-88.25, 76.9], [-88.25, 66.5], [-89.2, 66.4], [-89.2, 44]], /** (z 66.5 to 76.9 stands further out: the city's rock under the stair comes that far, and looked through the wall like a white sail) */ OUT = (z: number): number => (z > 66 ? -88.25 : -89.2), /** (its third side has the way out of the stair in it, up to here) */ DOOR_TOP = 15.5;
/** What hangs in the first arch upstream and in the last one down: sheets of iron, let down into the water when the street was shut. Beyond them lie the open hole before the station and the river's way out, and their daylight */
const SHEETS = { n: 19, foot: WATER - 1.2 } as const, ENDS = ((a) => [a[0]!, a[a.length - 1]!])([...gorge.arches as unknown as number[][]].sort((a, b) => a[2]! - b[2]!));
/** in a frame of a bank, whose +z looks over the river: x along the street, `on` the way in which the arches are counted */
const put = ([x, z, t]: Frame, a: number, out: number, y: number): V3 => { const c = Math.cos(t * RAD), s = Math.sin(t * RAD); return [x + a * c + out * s, y, z - a * s + out * c]; };
interface Bank { frames: readonly Frame[]; on: 1 | -1; first: number; east: boolean }
const BANKS: readonly Bank[] = [{ frames: gorge.east as unknown as Frame[], on: 1, first: gorge.first.east, east: true }, { frames: (gorge.west as unknown as Frame[]).map(([x, z, t]): Frame => [x, z, t + 180]), on: -1, first: gorge.first.west, east: false }];
const tops = gorge.rows, ceiling = (j: number): number => (tops[j + 1] ?? SPRING + SLAB) - SLAB;
/** is that bay part of the first street or the one above it, which have fronts of their own? */
const ours = (b: Bank, i: number, j: number): boolean => b.east && (j === 1 || (ABOVE && j === 2)) && (BAYS as readonly number[]).includes(b.first + i);
/** four corners of the bay after a frame, edge and back, from left to right as one sees it from the river */
function corners(b: Bank, i: number, y: number): { e0: V3; e1: V3; b0: V3; b1: V3 } { const [f, g] = b.east ? [b.frames[i]!, b.frames[i + 1]!] : [b.frames[i + 1]!, b.frames[i]!], o = 2; return { e0: put(f, -o, 1, y), e1: put(g, -o, 1, y), b0: put(f, -o, BACK, y), b1: put(g, -o, BACK, y) }; }
const by = (v: V3, y: number): V3 => [v[0], y, v[2]];
const face = (s: Shape, a: V3, c: V3, y0: number, y1: number, paint: Paint): void => s.quad(by(a, y0), by(c, y0), by(c, y1), by(a, y1), paint);

/** The stair down to the drains goes through the back wall under the bay after arch 12 (../the-drains): x from, to in that arch's frame, and from which height. One of the city's own walls stood there too */
const STAIR = { n: 12, x0: 3.4, x1: 5.4, y: 14.9 } as const, crosses = (x: number, z: number): boolean => Math.hypot(x + 55.5, z - 149.3) < 0.5;
export function banks(s: Shape, phone = false): void {
  for (const b of BANKS) for (let i = 0; i < b.frames.length; i++) {
    const f = b.frames[i]!, seed = b.first + i + (b.east ? 0 : 100), r = (k: number): number => hash2(seed + 700, k);
    s.at([f[0], 0, f[1]], f[2], () => s.box([-2, WATER - 2, BACK], [2, SPRING, -1], PIER, { bevel: 0.06, skip: 'yY' }));
    // (the city's rock comes forward beside its piers, in the plain city's light: a buttress before it, but not in the first street, whose fronts hide it)
    const n = b.first + i, own = b.east && (BAYS as readonly number[]).some(k => k === n || k + 1 === n);
    // These five returns overlap measured steps or the two real landings.
    // Retain the wide cheek on the other side of the same pier.
    const left = (b.east ? n === 11 || n === 12 || n === SINKER + 1 : n === 25) ? -2 : -3.5;
    const right = b.east && (n === 11 || n === SINKER) ? 2 : 3.5;
    const house = b.east && n === SINKER, neighbour = b.east && n === SINKER + 1;
    s.at([f[0], 0, f[1]], f[2], () => {
      for (const [y0, y1] of own ? [[WATER - 2, FLOOR - SLAB], [tops[ABOVE ? 3 : 2]!, SPRING + 1]] as const : [[WATER - 2, SPRING + 1]] as const)
        s.box([left, y0, BACK], [right, y1, -2.2], WALL, { skip: 'yYz' + (left === -2 ? 'x' : '') + (right === 2 ? 'X' : '') });
      if (house || neighbour) returnWall(s, house ? -1 : 1, phone);
    });
    if (i + 1 >= b.frames.length) continue;
    // (behind the first street's homes there is none: where the street bends it stood before their walls and hid their windows)
    { const { b0, b1 } = corners(b, i, 0); for (const [y0, y1] of b.east && (BAYS as readonly number[]).includes(b.first + i) ? [[WATER - 2, FLOOR - SLAB], [tops[ABOVE ? 3 : 2]!, SPRING + 1]] as const : [[WATER - 2, SPRING + 1]] as const) {
      if (!b.east || b.first + i !== STAIR.n || y0 > STAIR.y || y1 < STAIR.y) { face(s, b0, b1, y0, y1, WALL); continue; }
      const long = Math.hypot(b1[0] - b0[0], b1[2] - b0[2]), on = (x: number): V3 => { const k = (x + 2) / long; return [b0[0] + (b1[0] - b0[0]) * k, 0, b0[2] + (b1[2] - b0[2]) * k]; }, l = on(STAIR.x0), q = on(STAIR.x1); face(s, b0, l, y0, y1, WALL); face(s, q, b1, y0, y1, WALL); face(s, l, q, y0, STAIR.y, WALL);
    } }
    for (let j = 0; j < tops.length; j++) {
      const y = tops[j]!, { e0, e1, b0, b1 } = corners(b, i, y), mine = ours(b, i, j), down: V3 = [0, -1, 0];
      if (!mine) { s.quad(e0, e1, b1, b0, STONE, { normal: [0, 1, 0] }); face(s, e0, e1, y - SLAB, y, PIER); s.quad(by(e0, y - SLAB), by(e1, y - SLAB), by(b1, y - SLAB), by(b0, y - SLAB), UNDER, { normal: down }); }
      if (mine) continue;
      // two homes at the back, a door in the pier: what one sees of a street from the other bank
      const top = ceiling(j), dir = b.on, at: V3 = put(f, dir * 2, BACK + 0.06, y), g = b.frames[i + 1]!, to: V3 = put(g, -dir * 2, BACK + 0.06, y), l = dir > 0 ? at : to, q = dir > 0 ? to : at, turn = Math.atan2(-(q[2] - l[2]), q[0] - l[0]) / RAD, wide = Math.hypot(q[0] - l[0], q[2] - l[2]);
      s.at([(l[0] + q[0]) / 2, y, (l[2] + q[2]) / 2], turn, () => {
        if (house) { sinkerRow(s, j, wide, top - y, phone); return; }
        const w = wide / 2, lime = LIME[Math.floor(r(j * 9) * LIME.length)]!, high = Math.min(5.4, top - y - 0.4); const stair = b.east && b.first + i === STAIR.n && y < STAIR.y && top > STAIR.y, half = (STAIR.x1 - STAIR.x0) / 2, sill = STAIR.y - y;
        if (stair) { s.quad([-w, 0, 0], [w, 0, 0], [w, sill, 0], [-w, sill, 0], lime); for (const [x0, x1] of [[-w, -half], [half, w]] as const) s.quad([x0, sill, 0], [x1, sill, 0], [x1, high, 0], [x0, high, 0], lime); } else s.quad([-w, 0, 0], [w, 0, 0], [w, high, 0], [-w, high, 0], lime);
        for (const e of [-1, 1]) { const x = e * w * 0.5, door = DOORS[Math.floor(r(j * 9 + e + 2) * DOORS.length)]!; s.box([x - 0.5, 0, 0], [x + 0.5, 2.1, 0.05], door, { skip: 'zy' }); s.quad([x - e * 1.15 - 0.4, 1, 0.03], [x - e * 1.15 + 0.4, 1, 0.03], [x - e * 1.15 + 0.4, 2, 0.03], [x - e * 1.15 - 0.4, 2, 0.03], HOLE); if (high > 4.6) s.quad([x - 0.6, 3.3, 0.03], [x + 0.6, 3.3, 0.03], [x + 0.6, 4.4, 0.03], [x - 0.6, 4.4, 0.03], HOLE); }
        if (!stair) s.box([-w, Math.min(2.55, high), 0], [w, Math.min(2.62, high), 0.7], IRON, { skip: 'z' });
      });
      if (!house && !neighbour && r(j * 9 + 5) < 0.75) s.at(put(f, 0, -1, y), f[2], () => { const x = r(j * 9 + 6) < 0.5 ? -0.7 : 0.7; s.box([x - 0.5, 0, 0], [x + 0.5, 2.1, 0.06], DOORS[Math.floor(r(j * 9 + 7) * DOORS.length)]!, { skip: 'zy' }); s.quad([-x - 0.45, 1, 0.02], [-x + 0.45, 1, 0.02], [-x + 0.45, 2, 0.02], [-x - 0.45, 2, 0.02], HOLE); });
    }
  }
  // above the first bay of the west bank there is no street, only the rock that the stair from the gate climbs
  { const y1 = 63.8, c = GATE; for (let i = 0; i + 1 < c.length; i++) { const [ax, az] = c[i]!, [bx, bz] = c[i + 1]!, y0 = i === 2 ? DOOR_TOP : WATER - 2, n = Math.ceil((y1 - y0) / 9); for (let k = 0; k < n; k++) { const a = y0 + ((y1 - y0) * k) / n, b = y0 + ((y1 - y0) * (k + 1)) / n; s.quad([ax, a, az], [bx, a, bz], [bx, b, bz], [ax, b, az], WALL); } } }
  // the arches, and between them the dark underside of the river street
  const over = [...gorge.arches as unknown as number[][]].sort((a, b) => a[2]! - b[2]!);
  over.forEach(([x, y, z, wide, high, deep, turn, half, , rise], i) => {
    s.at([x!, y! - high! / 2, z!], turn!, () => arch(s, { span: half! * 2, rise: rise!, deep: deep! - 0.4, over: high! - rise! - 0.25, foot: wide! / 2 - half!, paint: PIER, steps: 14 }));
    const n = over[i + 1]; if (!n) return; const c = (q: readonly number[], e: number): V3 => { const t = q[6]! * RAD; return [q[0]! + e * 19 * Math.cos(t), 63.7, q[2]! - e * 19 * Math.sin(t)]; }, a = over[i]!, under = (q: V3, v: V3, w: V3, o: V3): void => { s.quad(q, v, w, o, UNDER, { normal: [0, -1, 0] }); s.quad(q, o, w, v, UNDER, { normal: [0, -1, 0] }); };
    // (between the eighth arch and the ninth the way up goes through it: left out from x -63.2 to -55.4, where climb.ts lays a thinner one)
    if (CLIMB && a[2]! < 112 && n[2]! > 112) { const at = (q: readonly number[], x: number): V3 => { const k = (x - c(q, -1)[0]) / (c(q, 1)[0] - c(q, -1)[0]), [e, f] = [c(q, -1), c(q, 1)]; return [x, 63.7, e[2] + (f[2] - e[2]) * k]; }; under(c(a, -1), at(a, -63.2), at(n, -63.2), c(n, -1)); under(at(a, -55.4), c(a, 1), c(n, 1), at(n, -55.4)); } else under(c(a, -1), c(a, 1), c(n, 1), c(n, -1));
  });
}
/** Rock that comes forward from one bank, `wide` m over the water at its broadest: a wall of broken faces, its edge never straight. In a frame whose -z looks upstream; `side` -1 or 1 */
function crag(s: Shape, side: -1 | 1, half: number, wide: number, z: number, seed: number): void {
  const N = 5, M = 13, y0 = WATER - 1, high = (62.5 - y0) / M, r = (i: number, j: number): number => hash2(seed + i * 3, j), at = (i: number, j: number): V3 => {
    const reach = wide * (0.62 + 0.38 * r(9, j)) * (1 + 0.35 * Math.sin(j * 1.1 + seed)) * (j < 2 ? 1.25 : 1), u = i / N; return [side * (half + 1 - (reach + 1) * u), y0 + j * high + (i ? (r(i, j) - 0.5) * high * 0.5 : 0), z + (r(i + 20, j) - 0.5) * 2.2 + u * u * 2.4]; };
  const back = (v: V3): V3 => [v[0] + side * 0.6, v[1], v[2] + 5], quad = (a: V3, b: V3, c: V3, d: V3): void => { if (side > 0) s.quad(a, b, c, d, ROCK); else s.quad(b, a, d, c, ROCK); };
  for (let j = 0; j < M; j++) { for (let i = 0; i < N; i++) quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); quad(at(N, j), back(at(N, j)), back(at(N, j + 1)), at(N, j + 1)); }
}
/** The river's way out, 100 m below the first street: rock from both sides and the city's old pipes before the iron, one behind the other. (The iron alone was one bare flat wall there, as large as a house) */
export function mouth(s: Shape): void {
  const [x, , z, , , , turn, h] = ENDS[1]! as [number, number, number, number, number, number, number, number], pipe = (line: readonly V3[], r: number, k = 0): void => { s.tube(line, r, k % 3 === 1 ? { ...IRON, scan: 'metal-green', tint: [0.55, 0.5, 0.42] } : { ...IRON, tint: [0.8, 0.5, 0.4] }, 9); };
  s.at([x, 0, z], turn, () => {
    crag(s, -1, h, 6.2, -3.5, 3); crag(s, 1, h, 5, -6.5, 8); crag(s, -1, h, 3.4, -15, 14); crag(s, 1, h, 2.8, -20, 21);
    // (they come down out of the arch; some end over the river, broken off, and some go on into it)
    ([[-6.4, -8.5, 0.42, 0], [-5.3, -8.9, 0.2, 21], [-2.1, -5.5, 0.55, 0], [-0.9, -5.8, 0.16, 17], [1.6, -10.5, 0.3, 26], [3.3, -9.6, 0.46, 0], [4.1, -9.9, 0.14, 19], [6.9, -12, 0.36, 15]] as const).forEach(([a, q, r, foot], i) => {
      const y0 = foot || WATER - 1; pipe([[a, 63.5, q], [a, y0, q]], r, i); for (let y = 58 - i * 0.7; y > y0 + 1; y -= 7.4) s.tube([[a, y - 0.11, q], [a, y + 0.11, q]], r * 1.28, IRON, 9, true); if (foot) s.tube([[a, foot - 0.02, q], [a, foot + 0.3, q]], r * 1.2, IRON, 9, true);
    });
    for (const [i, [y, q, r]] of ([[17.2, -7.3, 0.3], [25.5, -11.4, 0.42], [27, -11.2, 0.18], [38, -6.6, 0.5], [47, -13, 0.34]] as const).entries()) { pipe([[-h - 1, y + 0.5, q - 0.8], [-h * 0.3, y, q], [h * 0.4, y - 0.15, q], [h + 1, y + 0.3, q - 0.6]], r, i + 1); for (const e of [-0.55, 0.05, 0.6]) s.tube([[e * h, y, q], [e * h, Math.min(63, y + 9), q]], 0.03, IRON, 4); }
  });
}
/** the stairwells, the ford and the stair from the gate, with their railings */
export function wells(s: Shape): void {
  for (const [x, , z, , , , turn, half, , rise] of ENDS) { const wide = (half! * 2) / SHEETS.n, r = (i: number, k: number): number => hash2(i + 60, k);
    s.at([x!, 0, z!], turn!, () => {
      for (let i = 0; i < SHEETS.n; i++) { const m = -half! + (i + 0.5) * wide, top = 51.8 + rise! * Math.sqrt(Math.max(0, 1 - (m / half!) ** 2)) + 0.5, q = (r(i, 0) - 0.5) * 0.16; let y = SHEETS.foot + r(i, 1) * 0.9; while (y < top) { const to = Math.min(top, y + 5.4 + r(i, y) * 1.6); s.box([m - wide / 2 - 0.03, y, q - 0.02], [m + wide / 2 + 0.03, to, q + 0.02 + (Math.round(y) % 2) * 0.03], r(i, y + 1) < 0.3 ? { ...IRON, tint: [0.8, 0.75, 0.7] } : { ...IRON, scan: 'metal-green', tint: [0.8, 0.55, 0.42] }); if (to === top) break; y = to - 0.12; } }
      for (const y of [16.5, 24, 33, 42, 51]) s.box([-half!, y, 0.16], [half!, y + 0.24, 0.4], IRON);
    }); }
  for (const [x, y, z, l, h, w, t] of gorge.walls as unknown as number[][]) if (!crosses(x!, z!)) s.at([x!, y!, z!], t!, () => s.box([-l! / 2, -h! / 2, -w! / 2], [l! / 2, h! / 2, w! / 2], h! > 2 ? WALL : PIER, { top: STONE }));
  for (const [ax, ay, az, bx, by_, bz, n, deep, wide] of gorge.flights as unknown as number[][]) {
    const turn = Math.atan2(bx! - ax!, bz! - az!) / RAD, rise = (by_! - ay!) / (n! - 1); for (let i = 0; i < n!; i++) { const k = i / (n! - 1); s.at([ax! + (bx! - ax!) * k, ay! + (by_! - ay!) * k, az! + (bz! - az!) * k], turn, () => s.box([-wide! / 2, -Math.abs(rise) - 0.06, -deep! / 2 - 0.02], [wide! / 2, 0, deep! / 2 + 0.02], STONE)); }
  }
  for (const [ax, ay, az, bx, by_, bz, high] of gorge.rails as unknown as number[][]) {
    const up = high! / 2 - 0.03, near = Math.abs(ay! - FLOOR) < 7 && az! < 160, a = (d: number): V3 => [ax!, ay! + d, az!], b = (d: number): V3 => [bx!, by_! + d, bz!]; for (const d of near ? [up, 0] : [up]) s.tube([a(d), b(d)], 0.024, IRON, near ? 6 : 3);
    for (const k of near ? [0, 0.5, 1] : [0, 1]) { const x = ax! + (bx! - ax!) * k, y = ay! + (by_! - ay!) * k, z = az! + (bz! - az!) * k; s.tube([[x, y - up - 0.05, z], [x, y + up, z]], 0.018, IRON, near ? 5 : 3); }
  }
}
interface Yawed { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
/** the same as boxes, for the light: hidden pieces of the city are out of its way, so what is drawn here has to be told anew */
export function gorgeSolids(): Yawed[] {
  const out: Yawed[] = [], add = ([x, , z]: V3, y0: number, y1: number, hx: number, hz: number, turn: number): void => { out.push({ x, y: (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz, yaw: turn * RAD }); };
  for (const b of BANKS) b.frames.forEach((f, i) => {
    add(put(f, 0, (BACK - 1) / 2, 0), WATER - 2, SPRING, 2, (-1 - BACK) / 2, f[2]); const g = b.frames[i + 1]; if (!g) return;
    const t = (f[2] + g[2]) / 2, m: V3 = [(f[0] + g[0]) / 2, 0, (f[1] + g[1]) / 2], c: Frame = [m[0], m[2], t], half = Math.hypot(g[0] - f[0], g[1] - f[1]) / 2; if (!b.east || b.first + i !== STAIR.n) add(put(c, 0, BACK - 1.6, 0), WATER - 2, SPRING + 11, half + 1, 1.5, t); else { const l = STAIR.x0 - half, q = STAIR.x1 - half; add(put(c, (l - half - 1) / 2, BACK - 1.6, 0), WATER - 2, SPRING + 11, (l + half + 1) / 2, 1.5, t); add(put(c, (q + half + 1) / 2, BACK - 1.6, 0), WATER - 2, SPRING + 11, (half + 1 - q) / 2, 1.5, t); add(put(c, (l + q) / 2, BACK - 1.6, 0), FLOOR, SPRING + 11, (q - l) / 2, 1.5, t); } for (const y of tops) add(put(c, 0, (BACK + 1) / 2, 0), y - SLAB, y, half + 0.1, (1 - BACK) / 2, t);
  });
  // the rock round the gate's stair and round the open hole before the station: the light does not know the city's land, and the sun would come straight through it
  for (const [x, , z, , , , turn, half] of ENDS) { add([x!, 0, z!], WATER - 2, 60, half!, 0.2, turn!); }
  GATE.slice(1).forEach(([bx, bz], i) => { if (i === 2) return; const [ax, az] = GATE[i]!, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), turn = Math.atan2(-dz, dx) / RAD, [ox, oz] = [dz / l, -dx / l]; add([(ax + bx) / 2 + ox * 1.6, 0, (az + bz) / 2 + oz * 1.6], WATER - 2, 64, l / 2 + 1.5, 1.5, turn); });
  for (const [x, z, hx, hz] of [[-97, 25, 3, 20], [-62, 25, 3, 16]] as const) add([x, 0, z], WATER - 2, 64, hx, hz, 0);
  for (const [x, y, z, l, h, w, t] of gorge.walls as unknown as number[][]) if (l! * h! * w! > 1 && !crosses(x!, z!)) out.push({ x: x!, y: y!, z: z!, hx: l! / 2, hy: h! / 2, hz: w! / 2, yaw: t! * RAD });
  return out;
}

/** The river between the banks: black, and wherever a lamp stands over it a long broken streak of its light. One draw, no picture */
export function river(): THREE.Mesh {
  const pos: number[] = [], along: number[] = [], idx: number[] = [], [east, west] = BANKS as [Bank, Bank]; let run = 0; const n0 = west.first, n = Math.min(east.first + east.frames.length, west.first + west.frames.length);
  // (it goes in under the arches to their back walls: the sky shone through beside a narrower one. Upstream of the first bay it is wider, and it comes from the open hole before the station)
  const line = (a: V3, b: V3, on: number): void => { const i = pos.length / 6; if (i) run += on; pos.push(a[0], WATER, a[2], b[0], WATER, b[2]); along.push(run, 0, run, 20); if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } };
  for (const [x0, x1, z] of [[-96, -64, 9], [-96, -64, 27], [-99, -64, 45]] as const) line([x0, 0, z], [x1, 0, z], 18); for (let k = east.first; k < n0; k++) { const e = put(east.frames[k - east.first]!, 0, BACK, 0); line([-99, 0, e[2] + 4], e, 9.3); }
  for (let k = n0; k < n; k++) { const a = put(west.frames[k - west.first]!, 0, BACK, 0), b = put(east.frames[k - east.first]!, 0, BACK, 0); line(a, b, 9.3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('stream', new THREE.Float32BufferAttribute(along, 2)); g.setIndex(idx);
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.2, metalness: 0, side: THREE.DoubleSide }), s: N = attribute('stream', 'vec2'), t: N = time; let lean: N = vec2(0, 0);
  for (const [x, z, long, pace, tall] of [[0.94, 0.34, 2.9, 0.9, 1], [0.8, -0.6, 1.5, 1.2, 0.8], [0.99, 0.12, 0.74, 1.5, 0.55], [0.5, 0.86, 0.41, 1.1, 0.4]] as const) lean = lean.add(vec2(x, z).mul(sin(dot(s, vec2(x, z)).sub(t.mul(pace)).div(long).mul(6.283).add(sin(s.y.mul(0.9 / long).add(s.x.mul(0.17))).mul(1.6))).mul(tall * 0.06)));
  const off: N = cameraPosition.sub(positionWorld), far: N = smoothstep(80, 8, off.length()), k: N = lean.mul(far.mul(0.75).add(0.25)); m.normalNode = normalize(transformNormalToView(normalize(vec3(k.y, 1, k.x)))); m.colorNode = mix(vec3(0.012, 0.018, 0.02), vec3(0.03, 0.04, 0.042), float(1).sub(normalize(off).y.abs())); m.name = 'Black river';
  const mesh = new THREE.Mesh(g, m); mesh.name = 'black river'; mesh.receiveShadow = true; void GORGE; return mesh;
}

/** a panel's place: the lower middle of its back, and its turn (degrees) */
export interface Panel { at: V3; turn: number; what: 0 | 1 | 2 | 3 }
/** What one sees across the river from the first street is the backs of houses: panels of 4 by 3.5 m on the piers over there and on the wall before the gate's stair */
export const PANELS: readonly Panel[] = (() => {
  const out: Panel[] = [], b = BANKS[1]!, kind = (a: number, c: number): Panel['what'] => Math.floor(hash2(a + 900, c) * 4) as Panel['what'];
  b.frames.forEach((f, i) => { if (b.first + i > 15) return; for (const [j, y] of [[0, 12.7], [1, 18], [1, 21.5], [2, 26], [3, 32], [3, 35.5]] as const) if (y + 3.5 <= ceiling(j) + 0.2) out.push({ at: put(f, 0, -0.99, y), turn: f[2], what: kind(i, y) }); });
  for (let k = 0; k < 8; k++) for (let j = 0; j < 7; j++) out.push({ at: [OUT(75 - k * 4) + 0.02, 13 + j * 3.5, 75 - k * 4], turn: 90, what: kind(k + 40, j) }); return out;
})();
export interface Glass { at: V3; /** rad */ turn: number }
const DEEP = 0.24;
/** Seven windows in the piers over there, from upstream down, above the street of shops: they light when all forty burn on this side */
export const ACROSS: readonly Glass[] = [6, 7, 8, 9, 10, 11, 12].map((n, i) => { const f = BANKS[1]!.frames[n - gorge.first.west]!; return { at: put(f, i % 3 === 1 ? -0.7 : 0.6, DEEP - 0.99, tops[2 + (i % 2)]! + 1.7), turn: f[2] * RAD }; });
/** and seven more, where somebody has a lamp burning anyway: five in the piers, three of them far down the river, and two in the wall upstream */
export const HOME_LIGHTS: readonly Glass[] = [...([[7, 0.4, 22.9], [10, -0.6, 14.4], [16, 0.5, 14.3], [18, -0.5, 19.7], [20, 0.3, 14.3]] as const).map(([n, x, y]): Glass => { const f = BANKS[1]!.frames[n - gorge.first.west]!; return { at: put(f, x, DEEP - 0.99, y), turn: f[2] * RAD }; }), ...([[18.2, 63.4], [25.3, 70.5]] as const).map(([y, z]): Glass => ({ at: [OUT(z) + DEEP + 0.02, y, z], turn: Math.PI / 2 }))];
/** their frames and bars. The glass is drawn in lamps.ts */
export function bars(s: Shape): void {
  for (const { at, turn } of [...ACROSS, ...HOME_LIGHTS]) s.at(at, turn / RAD, () => {
    for (const x of [-0.46, 0.46]) s.box([x - 0.06, -0.62, -DEEP], [x + 0.06, 0.62, 0.05], PIER); for (const y of [-0.62, 0.52]) s.box([-0.52, y, -DEEP], [0.52, y + 0.1, 0.08], PIER); s.quad([-0.42, -0.54, -0.02], [0.42, -0.54, -0.02], [0.42, 0.54, -0.02], [-0.42, 0.54, -0.02], HOLE);
    for (let i = -2; i <= 2; i++) s.tube([[i * 0.15, -0.56, 0.1], [i * 0.15, 0.56, 0.1]], 0.014, IRON, 4); for (const y of [-0.28, 0.28]) s.tube([[-0.46, y, 0.1], [0.46, y, 0.1]], 0.014, IRON, 4);
  });
}
