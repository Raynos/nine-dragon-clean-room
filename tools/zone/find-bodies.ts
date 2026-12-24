// Bodies for what is only drawn: a shop's table, a stall, an altar that he walks through. Each piece that hangs together in what a district draws gets the smallest upright box round it, at its
// own angle, if that box is as good as the thing: something drawn on nearly all of its sides, or he would run into nothing. tests/zone/bounds.test.ts asks it (BAKE=1) and writes
// src/zone/city/bodies/<city>/<id>.json, which every look gets on its way (looksOf, src/zone/city/district.ts).
import { ConvexHull } from 'three/examples/jsm/math/ConvexHull.js';
import { Vector3 } from 'three/webgpu';
import type { Vec } from '../../src/core/hook';
import type { Physics } from '../../src/core/physics';
import type { Row } from '../../src/zone/city/bodies';

export interface Piece { row: Row; /** what drew it */ name: string; /** a corner every so far, x, y, z after one another */ points: number[]; /** and of a large one its triangles, nine numbers each */ tris: number[] }
type P2 = readonly [number, number];
/** m: what is lower he steps over; a thing is at least so long; corners so close are one */
const LOW = .45, LONG = .35, SAME = .004;
/** the smallest box round these points from above: x, z, half, half, degrees */
function around(points: readonly P2[]): readonly [number, number, number, number, number] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list: readonly P2[]): P2[] => { const h: P2[] = []; for (const q of list) { while (h.length > 1) { const [a, b] = [h.at(-2)!, h.at(-1)!]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break; h.pop(); } h.push(q); } return h.slice(0, -1); };
  const hull = [...half(p), ...half([...p].reverse())]; let best: readonly [number, number, number, number, number] = [0, 0, 1e9, 1e9, 0];
  for (let i = 0; i < hull.length; i++) {
    const [a, b] = [hull[i]!, hull[(i + 1) % hull.length]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [x, z] of hull) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const hu = (u1 - u0) / 2, hv = (v1 - v0) / 2, mu = (u0 + u1) / 2, mv = (v0 + v1) / 2; if (hu * hv < best[2] * best[3] - 1e-6) best = [mu * ux - mv * uz, mu * uz + mv * ux, hu, hv, Math.atan2(-uz, ux) * 180 / Math.PI];
  }
  return best;
}
/** the pieces of one mesh that hang together, each as its box. `verts`: in the city's metres */
export function piecesOf(verts: Float32Array, idx: ArrayLike<number>, name: string): Piece[] {
  const n = verts.length / 3, one = new Map<string, number>(), up = new Int32Array(n), root = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i; };
  for (let i = 0; i < n; i++) { const k = `${Math.round(verts[i * 3]! / SAME)},${Math.round(verts[i * 3 + 1]! / SAME)},${Math.round(verts[i * 3 + 2]! / SAME)}`, was = one.get(k); up[i] = was ?? i; if (was === undefined) one.set(k, i); }
  const used = new Uint8Array(n); for (let t = 0; t + 2 < idx.length; t += 3) { const a = root(idx[t]!), b = root(idx[t + 1]!), c = root(idx[t + 2]!); up[b] = a; up[root(c)] = a; used[idx[t]!] = used[idx[t + 1]!] = used[idx[t + 2]!] = 1; }
  const of = new Map<number, { lo: number; hi: number; at: P2[]; ys: number[] }>();
  for (let i = 0; i < n; i++) { if (!used[i]) continue; const r = root(i), y = verts[i * 3 + 1]!, q = of.get(r) ?? { lo: 1e9, hi: -1e9, at: [], ys: [] }; q.lo = Math.min(q.lo, y); q.hi = Math.max(q.hi, y); q.at.push([verts[i * 3]!, verts[i * 3 + 2]!]); q.ys.push(y); of.set(r, q); }
  const out: Piece[] = [], roots: number[] = []; for (const [r, { lo, hi, at, ys }] of of) { if (hi - lo < .06) continue; const [x, z, hu, hv, deg] = around(at); if (hu < 1e8 && Math.max(hu, hv, (hi - lo) / 2) > LONG / 2) { out.push({ row: [x, (lo + hi) / 2, z, hu, (hi - lo) / 2, hv, deg], name, points: at.length > 4 ? at.flatMap(([px, pz], i) => [px, ys[i]!, pz]) : [], tris: [] }); roots.push(r); } }
  // (triangles only for what is large: a district has 15,000 pieces)
  const large = new Map(out.flatMap((q, i) => (Math.max(q.row[3], q.row[4], q.row[5]) > .5 ? [[roots[i]!, q] as const] : []))); for (let t = 0; t + 2 < idx.length; t += 3) { const q = large.get(root(idx[t]!)); if (q) for (const e of [0, 1, 2]) { const i = idx[t + e]! * 3; q.tris.push(verts[i]!, verts[i + 1]!, verts[i + 2]!); } }
  return out;
}
/** points on the four sides of a box, a hand's breadth apart, between two heights */
function sides([x, y, z, hx, hy, hz, deg]: Row, from: number, to: number): Vec[] {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), out: Vec[] = [], lo = Math.max(from, y - hy + .05), hi = Math.min(to, y + hy - .05), put = (u: number, v: number, h: number): void => { out.push({ x: x + u * c + v * s, y: h, z: z - u * s + v * c }); };
  const steps = (h: number, by: number): number[] => { const n = Math.max(1, Math.round(2 * h / by)); return Array.from({ length: n }, (_, i) => -h + (i + .5) * 2 * h / n); };
  for (let h = lo; h <= Math.max(lo, hi); h += .3) { for (const u of steps(hx, .35)) { put(u, hz, h); put(u, -hz, h); } for (const v of steps(hz, .35)) { put(hx, v, h); put(-hx, v, h); } } return out;
}
const share = (all: readonly Vec[], f: (p: Vec) => boolean): number => (all.length ? all.filter(f).length / all.length : 0);
/** The convex shape round a thing, of 26 corners at most, and points on its skin: for roofs, rocks and what leans. Null: it is flat, or has no body to speak of */
function skinOf({ row: [x, y, z], points: q }: Piece): { hull: number[]; skin: Vec[] } | null {
  if (q.length < 24) return null; const far: Vector3[] = [], have = new Set<number>();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { if (!i && !j && !k) continue; let best = 0, most = -1e9; for (let n = 0; n < q.length; n += 3) { const d = q[n]! * i + q[n + 1]! * j + q[n + 2]! * k; if (d > most) { most = d; best = n; } } if (!have.has(best)) { have.add(best); far.push(new Vector3(q[best]! - x, q[best + 1]! - y, q[best + 2]! - z)); } }
  if (far.length < 5) return null; let hull: ConvexHull; try { hull = new ConvexHull().setFromPoints(far); } catch { return null; } const skin: Vec[] = [];
  for (const f of hull.faces) { const c: Vector3[] = []; let e = f.edge; do { c.push(e.head().point); e = e.next; } while (e !== f.edge); for (let t = 1; t + 1 < c.length; t++) { const [a, b, d] = [c[0]!, c[t]!, c[t + 1]!], n = Math.max(1, Math.min(24, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(d), b.distanceTo(d)) / .6))); for (let u = 0; u < n; u++) for (let v = 0; v < n - u; v++) { const p = (u + 1 / 3) / n, r = (v + 1 / 3) / n; skin.push({ x: x + a.x * (1 - p - r) + b.x * p + d.x * r, y: y + a.y * (1 - p - r) + b.y * p + d.y * r, z: z + a.z * (1 - p - r) + b.z * p + d.z * r }); } } }
  return skin.length ? { hull: far.flatMap((p) => [p.x, p.y, p.z].map((v) => Math.round(v * 100) / 100)), skin } : null;
}
/** how far a point is from a box, to the side; 1e9 if it is over or under him who stands there */
export function beside([x, y, z, hx, hy, hz, deg]: Row, p: Vec, low = LOW, tall = 1.65): number {
  if (y + hy < p.y + low || y - hy > p.y + tall) return 1e9; const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = p.x - x, dz = p.z - z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - hx), Math.max(0, Math.abs(dx * s + dz * c) - hz));
}
/** m: a face is at least so wide, and a plate so thick; m2 */ const FACE = .45, THICK = .08, AREA = .6;
/** The flat faces of a thing that has neither a box nor a round shape (a frame, a curved roof), each a plate as it lies: the way it faces, its corners */
function platesOf({ tris: t }: Piece): { row: Row; skin: Vec[] }[] {
  const by = new Map<string, { n: Vector3; m2: number; p: Vector3[] }>(), a = new Vector3(), b = new Vector3(), c = new Vector3(), e = new Vector3(), f = new Vector3();
  for (let i = 0; i + 8 < t.length; i += 9) { a.set(t[i]!, t[i + 1]!, t[i + 2]!); b.set(t[i + 3]!, t[i + 4]!, t[i + 5]!); c.set(t[i + 6]!, t[i + 7]!, t[i + 8]!); const n = e.subVectors(b, a).cross(f.subVectors(c, a)).clone(), m = n.length(); if (m < 1e-5) continue; n.divideScalar(m); const k = [n.x, n.y, n.z].map((v) => Math.round(v * 12)).join() + `/${Math.round(n.dot(a) * 8)}`, q = by.get(k) ?? { n, m2: 0, p: [] }; q.m2 += m / 2; q.p.push(a.clone(), b.clone(), c.clone()); by.set(k, q); }
  const out: { row: Row; skin: Vec[] }[] = [];
  for (const { n, m2, p } of by.values()) {
    if (m2 < AREA) continue;
    if (Math.abs(n.y) < .05) {
      const l = Math.hypot(n.x, n.z), ux = -n.z / l, uz = n.x / l, us = p.map((q) => q.x * ux + q.z * uz), ys = p.map((q) => q.y), u0 = Math.min(...us), u1 = Math.max(...us), y0 = Math.min(...ys), y1 = Math.max(...ys), w = (u1 - u0) / 2, h = (y1 - y0) / 2; if (Math.min(w, h) * 2 < FACE || m2 < .7 * 4 * w * h) continue;
      const off = p[0]!.x * n.x / l + p[0]!.z * n.z / l - THICK / 2, mu = (u0 + u1) / 2, row: Row = [mu * ux + off * n.x / l, (y0 + y1) / 2, mu * uz + off * n.z / l, w, h, THICK / 2, Math.atan2(-uz, ux) * 180 / Math.PI]; out.push({ row, skin: sides(row, -1e9, 1e9) }); continue;
    }
    const u = Math.abs(n.y) > .95 ? new Vector3(1, 0, 0) : new Vector3(-n.z, 0, n.x).normalize(), v = new Vector3().crossVectors(n, u).normalize(); u.crossVectors(v, n); const o = p[0]!, flat = around(p.map((q): P2 => [e.subVectors(q, o).dot(u), e.dot(v)])), [cu, cv, hu, hv, deg] = flat; if (Math.min(hu, hv) * 2 < FACE || m2 < .7 * 4 * hu * hv) continue;
    const s = deg * Math.PI / 180, lu = Math.cos(s), lv = -Math.sin(s), d = p.reduce((most, q) => Math.max(most, e.subVectors(q, o).dot(n)), -1e9), at = (i: number, j: number, w: number): Vector3 => o.clone().addScaledVector(u, cu + i * lu - j * lv).addScaledVector(v, cv + i * lv + j * lu).addScaledVector(n, d - w), mid = at(0, 0, THICK / 2), hull: number[] = [], skin: Vec[] = [];
    let hx = 0, hy = 0, hz = 0; for (const i of [-hu, hu]) for (const j of [-hv, hv]) for (const w of [0, THICK]) { const q = at(i, j, w).sub(mid); hull.push(...[q.x, q.y, q.z].map((g) => Math.round(g * 100) / 100)); hx = Math.max(hx, Math.abs(q.x)); hy = Math.max(hy, Math.abs(q.y)); hz = Math.max(hz, Math.abs(q.z)); }
    const nu = Math.max(1, Math.min(30, Math.round(hu / .3))), nv = Math.max(1, Math.min(30, Math.round(hv / .3))); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) skin.push(at(-hu + (i + .5) * 2 * hu / nu, -hv + (j + .5) * 2 * hv / nv, 0)); out.push({ row: [mid.x, mid.y, mid.z, hx, hy, hz, 0, hull], skin });
  }
  return out;
}
export interface Found { rows: Row[]; /** in his way, but its box would be mostly air, or somebody stands in it */ left: { row: Row; name: string; why: string }[] }
/** `floors`: wherever one may stand; `keeps`: places that must stay free (people, spots, finds). `W` is what is solid, `D` what is drawn */
export function bodiesFor(all: readonly Piece[], floors: readonly Vec[], keeps: readonly Vec[], W: Physics, D: Physics): Found {
  const cell = (x: number, z: number): string => `${Math.floor(x / 4)},${Math.floor(z / 4)}`, at = new Map<string, Vec[]>(); for (const f of floors) { const k = cell(f.x, f.z), q = at.get(k); if (q) q.push(f); else at.set(k, [f]); }
  const near = (r: Row, by: number): Vec | null => { const e = Math.hypot(r[3], r[5]) + by; for (let i = Math.floor((r[0] - e) / 4); i <= Math.floor((r[0] + e) / 4); i++) for (let k = Math.floor((r[2] - e) / 4); k <= Math.floor((r[2] + e) / 4); k++) for (const f of at.get(`${i},${k}`) ?? []) if (beside(r, f) < by) return f; return null; };
  const rows: Row[] = [], left: Found['left'] = [], big = [...all].sort((a, b) => b.row[3] * b.row[4] * b.row[5] - a.row[3] * a.row[4] * a.row[5]);
  for (const piece of big) {
    const { row, name } = piece, [x, y, z, hx, hy, hz] = row, wide = Math.max(hx, hz) * 2, thin = Math.min(hx, hz) * 2; if (wide < LONG || (hy * 2 < .3 && thin < .3)) continue; const f = near(row, 1.4);
    // by a floor a table counts, elsewhere only what is as large as a man; paving, sheets and beams under a roof never
    if (!f && !(hy > .5 && wide > 1.2 && thin > .4)) continue; if (f && y + hy < f.y + LOW + .1) continue;
    const pts = sides(row, -1e9, 1e9), say = (why: string): void => { left.push({ row, name, why }); }; if (!pts.length || share(pts, (p) => W.holds(.3, p)) > .65) continue;
    const box = share(pts, (p) => D.holds(.22, p)) >= .8, round = box ? null : skinOf(piece);
    const free = (r: Row): Vec | undefined => keeps.find((k) => beside(r, k, .1) < .3), solid = (skin: readonly Vec[]): boolean => share(skin, (p) => W.holds(.3, p)) > .65;
    if (!box && (!round || Math.min(wide, hy * 2) < .5 || share(round.skin, (p) => D.holds(.3, p)) < .8)) {
      const plates = platesOf(piece).filter((q) => !solid(q.skin) && !free(q.row)); if (plates.length) rows.push(...plates.map((q) => q.row)); else if (piece.tris.length) say('mostly air'); continue;
    }
    if (round && solid(round.skin)) continue;
    const him = free(row); if (him) { say(`somebody at ${him.x.toFixed(1)}, ${him.y.toFixed(1)}, ${him.z.toFixed(1)}`); continue; }
    // (what lies in one that is in already adds nothing)
    if (rows.some((r) => !r[7] && pts.every((p) => beside(r, { ...p, y: p.y - .8 }, .75, .85) < .06))) continue; const far = (k: number): number => round!.hull.reduce((m, v, i) => (i % 3 === k ? Math.max(m, Math.abs(v)) : m), 0); /* (its corners lie as the city does, so its half sizes must too) */ rows.push(round ? [x, y, z, far(0), far(1), far(2), 0, round.hull] : row);
  }
  return { rows, left };
}
