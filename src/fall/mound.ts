// What a house leaves for good: one heap of a fixed shape, worked out beforehand from the volume that falls, the same on every device.
// The pieces that fall end inside it, so where they happen to roll changes nothing that he can stand on, and nothing in a save.
// And the way over it: steps low enough to walk, laid on top.
import type { Quat } from '../core/physics';

/** Heights on a grid that is turned with the house: cm over `base`, null where nothing lies. `u`, `v`: the first point, from the middle at `x`, `z`; `turn` in degrees */
export interface Mound { x: number; z: number; turn: number; base: number; cell: number; u: number; v: number; nu: number; nv: number; h: readonly (number | null)[]; /** the way over it: at this `u`, from `from` to `to`, `wide` (m) */ way?: { u: number; from: number; to: number; wide: number }; /** a way in */ mouth?: Mouth }
/** An opening in the heap, between grid lines `u0`, `u1`, `v0`, `v1`. From `v0` its floor goes down towards greater v, `fall` m for each metre, and is roofed over from `v1` on; `deep` m in it ends. What lies behind is a place of its own */
export interface Mouth { u0: number; u1: number; v0: number; v1: number; deep: number; fall: number; high: number }
export interface Step { x: number; y: number; z: number; hx: number; hy: number; hz: number; q: Quat }
/** how high a step of the way is (m) */
export const RISE = .3;

const world = (m: Mound, u: number, v: number): [number, number] => { const a = m.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [m.x + u * c + v * s, m.z - u * s + v * c]; };
/** how high the heap is at a place of its own, over the sea; null: nothing lies there */
function height(m: Mound, u: number, v: number): number | null {
  const a = (u - m.u) / m.cell, b = (v - m.v) / m.cell, i = Math.floor(a), k = Math.floor(b); if (i < 0 || k < 0 || i + 1 >= m.nu || k + 1 >= m.nv) return null; const p = a - i, q = b - k, at = (x: number, y: number): number | null => m.h[y * m.nu + x], h = [at(i, k), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1)];
  // (as the two triangles below have it, so that nothing stands in the air or under the surface)
  if (h.some((x) => x === null)) return null; const [o, x, y, xy] = h as number[]; return m.base + (p + q <= 1 ? o + (x - o) * p + (y - o) * q : xy + (y - xy) * (1 - p) + (x - xy) * (1 - q)) / 100;
}
export function top(m: Mound, x: number, z: number): number | null { const a = m.turn * Math.PI / 180, dx = x - m.x, dz = z - m.z; return height(m, dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)); }

/** its surface, as triangles that look up */
export function surface(m: Mound): { verts: Float32Array; idx: Uint32Array } {
  const n = new Int32Array(m.h.length).fill(-1), verts: number[] = [], idx: number[] = [];
  m.h.forEach((h, j) => { if (h === null) return; n[j] = verts.length / 3; const [x, z] = world(m, m.u + (j % m.nu) * m.cell, m.v + Math.floor(j / m.nu) * m.cell); verts.push(x, m.base + h / 100, z); });
  const o_ = m.mouth, inside = (i: number, k: number): boolean => { if (!o_) return false; const u = m.u + (i + .5) * m.cell, v = m.v + (k + .5) * m.cell; return u > o_.u0 && u < o_.u1 && v > o_.v0 && v < o_.v1; };
  for (let k = 0; k + 1 < m.nv; k++) for (let i = 0; i + 1 < m.nu; i++) { if (inside(i, k)) continue; const o = k * m.nu + i, [a, b, c, d] = [n[o], n[o + 1], n[o + m.nu], n[o + m.nu + 1]]; if (a < 0 || b < 0 || c < 0 || d < 0) continue; idx.push(a, c, b, b, c, d); }
  return { verts: Float32Array.from(verts), idx: Uint32Array.from(idx) };
}

/** The steps of the way: each RISE higher than the one before, as long as the heap takes to rise that much, and never lower than the heap */
export function steps(m: Mound): Step[] {
  const w = m.way; if (!w) return []; const out: Step[] = [], a = m.turn * Math.PI / 360, q: Quat = { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, dir = Math.sign(w.to - w.from), D = .05, count = Math.floor(Math.abs(w.to - w.from) / D);
  // the highest the heap gets across the width of the way
  const at = (v: number): number | null => { let y: number | null = null; for (const s of [-1, -.5, 0, .5, 1]) { const h = height(m, w.u + s * w.wide / 2, v); if (h !== null) y = Math.max(y ?? -Infinity, h); } return y; };
  let level: number | null = null, begun = w.from; const lay = (to: number): void => { if (level === null) return; const v = (begun + to) / 2, [x, z] = world(m, w.u, v); out.push({ x, y: level - RISE, z, hx: w.wide / 2, hy: RISE, hz: Math.abs(to - begun) / 2 + .02, q }); };
  for (let i = 0; i <= count; i++) { const v = w.from + dir * i * D, y = at(v); if (y === null || y < m.base + .02) continue; const n = m.base + Math.ceil((y - m.base) / RISE - 1e-6) * RISE; if (level === null) { level = n; begun = v; } else if (n > level + 1e-6) { lay(v); level = level + RISE; begun = v; } }
  lay(w.to); return out;
}

/** is this place, or one within `off` m of it, over the way in? No rubble may lie there */
export function atMouth(m: Mound, x: number, z: number, off = 0): boolean { const o = m.mouth; if (!o) return false; const a = m.turn * Math.PI / 180, dx = x - m.x, dz = z - m.z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); return u > o.u0 - off && u < o.u1 + off && v > o.v0 - off && v < o.v1 + off; }

/** how much room he needs over a step (m), how long the free places in front of the first step and of the way in are, and how finely a slope is cut */
const ROOM = 2.2, FORE = 2, FINE = .25;
/** Where nothing may lie, or he can't get past: before the first step, over every step of the way, from there to the way in beside it, and in that */
export function free(m: Mound): Step[] {
  const o = m.mouth, w = m.way; if (!w) return []; const out = steps(m).map((s) => ({ ...s, y: s.y + s.hy + .02 + ROOM / 2, hy: ROOM / 2 })), a = m.turn * Math.PI / 360, q: Quat = { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) };
  const put = (u0: number, u1: number, v0: number, v1: number, y: number, high: number): void => { const [x, z] = world(m, (u0 + u1) / 2, (v0 + v1) / 2); out.push({ x, y: y + high / 2, z, hx: (u1 - u0) / 2, hy: high / 2, hz: (v1 - v0) / 2, q }); };
  const front = w.from - Math.sign(w.to - w.from) * FORE; put(w.u - w.wide / 2, w.u + w.wide / 2, Math.min(front, w.from), Math.max(front, w.from), m.base + .2, ROOM); if (!o) return out;
  const u0 = Math.min(o.u0, w.u), u1 = Math.max(o.u1, w.u), mid = (o.u0 + o.u1) / 2, begin = height(m, mid, o.v0) ?? m.base;
  for (let v = o.v0 - FORE; v < o.v0 - 1e-6; v += FINE) put(u0, u1, v, v + FINE, Math.max(...[u0, mid, u1].map((u) => height(m, u, v + FINE / 2) ?? m.base)) + .2, ROOM);
  for (let v = o.v0; v < o.v0 + o.deep - 1e-6; v += FINE) put(o.u0, o.u1, v, v + FINE, begin - o.fall * (v + FINE / 2 - o.v0) + .2, o.high - .3);
  return out;
}

const THICK = .3, SLICE = .5;
/** The way in: a floor that goes down, a wall on either side, a slab as its roof, and an end */
export function passage(m: Mound): Step[] {
  const o = m.mouth; if (!o) return []; const mid = (o.u0 + o.u1) / 2, half = (o.u1 - o.u0) / 2, begin = height(m, mid, o.v0) ?? m.base, floor = (v: number): number => begin - o.fall * (v - o.v0), out: Step[] = [], a = m.turn * Math.PI / 360, p = Math.atan(o.fall) / 2, s = Math.hypot(1, o.fall);
  const flat: Quat = { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, down: Quat = { x: Math.cos(a) * Math.sin(p), y: Math.sin(a) * Math.cos(p), z: -Math.sin(a) * Math.sin(p), w: Math.cos(a) * Math.cos(p) };
  const put = (u: number, y: number, v: number, hx: number, hy: number, hz: number, q: Quat): void => { const [x, z] = world(m, u, v); out.push({ x, y, z, hx, hy, hz, q }); };
  // (what is tilted: its middle lies half its thickness below, or above, the line it follows)
  const slab = (from: number, to: number, over: number, side: 1 | -1): void => { const v = (from + to) / 2, t = side * THICK / 2; put(mid, floor(v) + over + t / s, v + t * o.fall / s, half + THICK, THICK / 2, (to - from) / 2 * s, down); };
  slab(o.v0, o.v0 + o.deep, 0, -1); slab(o.v1, o.v0 + o.deep, o.high * 1, 1);
  for (let v = o.v0; v < o.v0 + o.deep - 1e-6; v += SLICE) { const low = floor(v + SLICE) - THICK, roof = v + SLICE / 2 > o.v1, high = roof ? floor(v) + o.high + THICK : Math.min(...[o.u0, o.u1].flatMap((u) => [v, v + SLICE].map((w) => height(m, u, w) ?? begin))); for (const u of [o.u0 - THICK / 2, o.u1 + THICK / 2]) put(u, (low + high) / 2, v + SLICE / 2, THICK / 2, (high - low) / 2, SLICE / 2, flat); }
  const end = o.v0 + o.deep; put(mid, floor(end) + o.high / 2, end + THICK / 2, half + THICK, o.high / 2 + THICK, THICK / 2, flat); return out;
}
