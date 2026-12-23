// The city as it is seen from far off, at night, in missions 18 and 20: houses with all that hangs on them and stands on their roofs (src/look/towers), signs down their
// fronts, and lit lanes between them; all of it in one draw. What this file adds is that it can go out: how many windows are lit, and how far shops, signs and lamps are
// up, may differ from storey to storey and change while one looks.
//
//   town(houses, { line, seed, lit: float(1.2).mul(stays), power: stays })      `stays`: a node, 0 to 1, out of `STOREY`, `HERE` and uniforms
import * as THREE from 'three/webgpu';
import { hourAt, toSun } from '../../look/light/hours';
import { clothe, FRONTS, GLOW, HOMES, PLAIN, type P3, type Piece } from '../../look/towers/clothe';
import { towers, type Lamp } from '../../look/towers/mesh';
import { positionLocal } from 'three/tsl';
import { float, floor, uniform } from '../../look/tsl';

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- as everywhere in src/look/towers: the types of the shading language know less than it can */
type N = any;
/** a storey (m): the towers' floors lie at whole times this, so whatever moves such a town up or down moves it by whole storeys */
export const FLOOR = 3;
/** where on the town a dot is, in the town's own frame (m); and the floor of its storey: by that a window is out whole, and never cut in two */
export const HERE: N = positionLocal, STOREY: N = floor((positionLocal as N).y.div(FLOOR)).mul(FLOOR);
export interface TownLook {
  /** where eyes are (m), in the town's own frame. What none of them can see isn't made */ line: readonly P3[]; seed: string; clock: number;
  /** how many homes have a lamp on, and how far shops, signs and lanes are up */ lit: N; power: N; /** what is done to every colour */ far?: (c: N) => N;
  /** so near a house has small things on it, and so far off it has any */ near?: number; reach?: number; /** nothing comes nearer to the eyes than this (m) */ clear?: number; /** times the sky's light */ sky?: number;
}
const DARK: P3 = [0.1, 0.095, 0.1], IRON: P3 = [0.3, 0.3, 0.31], SIGNS: readonly P3[] = [[1, 0.16, 0.12], [1, 0.16, 0.12], [0.1, 0.9, 0.62], [1, 0.62, 0.2], [0.35, 0.75, 1], [1, 0.24, 0.5]];
/** dice that fall the same every time */
export const dice = (seed: number): (() => number) => { let q = seed; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; };
export const hueOf = (die: () => number): P3 => FRONTS[Math.floor(die() * FRONTS.length)]!;
/** a box from here to there as a house, or as something plain */
export const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hue: P3, kind: Piece['kind'] = HOMES): Piece => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, hue, kind });
/** something in a house's own frame: `u` and `w` from its middle */
const on = (b: Piece, u: number, y: number, w: number, hx: number, hy: number, hz: number, hue: P3, kind: Piece['kind'] = PLAIN): Piece => { const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0); return { x: b.x + u * c - w * s, y, z: b.z + u * s + w * c, hx, hy, hz, yaw: b.yaw ?? 0, hue, kind, added: true }; };
/** A sign down a front, three to six characters long. `face`: which of its sides, 'x' or 'z', and to which end. From here a character is two strokes across a lit field */
export function sign(b: Piece, face: 'x' | 'z', end: 1 | -1, die: () => number): Piece[] {
  const many = 3 + Math.floor(die() * 4), k = 0.7 + 0.5 * die(), hue = SIGNS[Math.floor(die() * SIGNS.length)]!, half = face === 'x' ? b.hz : b.hx, edge = (face === 'x' ? b.hx : b.hz) + 0.35, a = (die() * 2 - 1) * Math.max(0, half - 1.2), top = b.y + b.hy - 2 - die() * Math.min(14, b.hy * 0.7), long = many * 1.35 * k;
  const put = (along: number, y: number, out: number, wide: number, high: number, deep: number, dye: P3, kind: Piece['kind']): Piece => (face === 'x' ? on(b, end * (edge + out), y, along, deep, high, wide, dye, kind) : on(b, along, y, end * (edge + out), wide, high, deep, dye, kind)), all = [put(a, top - long / 2, 0, 0.72 * k, long / 2 + 0.15, 0.14, DARK, PLAIN)];
  for (let i = 0; i < many; i++) { const y = top - (i + 0.5) * 1.35 * k; all.push(put(a, y, 0.16, 0.5 * k, 0.5 * k, 0.05, hue, GLOW), put(a, y + (0.1 + 0.16 * die()) * k, 0.23, 0.5 * k, 0.075 * k, 0.04, DARK, PLAIN), put(a + (die() - 0.5) * 0.4 * k, y - 0.12 * k, 0.23, 0.07 * k, 0.4 * k, 0.04, DARK, PLAIN)); }
  return all;
}
/** what stands on a roof too far off for the builder of small things: a hut, a tank on legs, a rod or two. By these an edge against the sky is a city's */
export function crown(b: Piece, die: () => number): Piece[] {
  const top = b.y + b.hy, at = (k: number): [number, number] => [(die() * 2 - 1) * k * b.hx, (die() * 2 - 1) * k * b.hz], all: Piece[] = []; { const [u, w] = at(0.5); all.push(on(b, u, top + 1.4, w, b.hx * 0.28, 1.4, b.hz * 0.24, b.hue ?? IRON)); }
  if (die() < 0.6) { const [u, w] = at(0.7), h = 1.4 + 1.6 * die(); for (const e of [-1, 1]) all.push(on(b, u, top + h / 2, w + e * 0.9, 0.16, h / 2, 0.16, DARK)); all.push(on(b, u, top + h + 1.2, w, 1.4, 1.2, 1.5, IRON)); }
  for (let n = Math.floor(die() * 3); n > 0; n--) { const [u, w] = at(0.85), h = 1.6 + 3 * die(); all.push(on(b, u, top + h, w, 0.14, h, 0.14, DARK)); } return all;
}
/** All of it as one thing. Nothing without a browser */
export function town(houses: readonly Piece[], look: TownLook, extra: readonly Piece[] = []): THREE.Object3D[] {
  if (typeof document === 'undefined') return [];
  const h = hourAt(look.clock), k = (2 / Math.PI) * (look.sky ?? 2.2), v = (c: readonly number[], by: number): N => uniform(new THREE.Vector3(c[0]! * by, c[1]! * by, c[2]! * by)), { line, seed, near = 62, reach = 195, clear = 12 } = look;
  // (a sign lights the wall it hangs on)
  const lamps: Lamp[] = extra.filter((b) => b.kind === GLOW).map((b) => ({ x: b.x, y: b.y, z: b.z, hy: b.hy, hue: b.hue! })), all = [...houses, ...extra, ...clothe(houses, line, { near, reach, clear, seed, down: 235 })];
  const mesh = towers(all, { line, lamps, place: (at, own) => own.add(at.xyz), far: look.far ?? ((c) => c), air: { lit: float(1).mul(look.lit), power: float(1).mul(look.power), sky: v(h.sky, k), ground: v(h.ground, k), sun: v(h.sun, k), way: v(toSun(h), 1), rim: uniform(30) } }); mesh.name = seed; mesh.userData.pieces = all.length; return [mesh];
}
