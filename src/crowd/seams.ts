// Where a garment ends, and where it has been worn. Clothes of one colour from edge to edge look like clay: what tells cloth from clay are its hems, its seams
// and its rubbed places. Reckoned once for each body, in the worker that cuts it (cut.ts), and kept in what its points carry already: nothing more is loaded or drawn.
import type { Cut } from './cut';

/** m from a hem beyond which nobody asks any more */
export const FAR = 0.12;
/** how much narrower the hem of a small piece is */
const SMALL = 2.4;
/** a place in the spare uv that says "no hem here", and one that is never drawn past ten metres (near.ts, INNER) */
const INNER = -9;

/** For every point of cloth and wool, how far it is (m) from the nearest edge of its own piece: a hem, a cuff, the end of a collar, the side of a pocket or a placket. It goes into the spare uv, which means something else on hair and faces only.
 *  An edge is where cloth ends or is turned back on itself, and not where a tube was closed */
export function hems(c: Cut, from: number, to: number, /** m: at the belt a coat's two halves end under one another, and nobody sees it */ waist: number): void {
  const n = c.mat.length, cloth = (v: number): boolean => (v < from || v >= to) && c.mat[v] < 1.5, { pos: p, idx } = c;
  // (points that lie on one another are one, or every tube would have an edge down its front)
  const first = new Map<string, number>(), one = new Int32Array(n);
  for (let v = 0; v < n; v++) { const k = `${Math.round(p[v * 3] * 1e4)} ${Math.round(p[v * 3 + 1] * 1e4)} ${Math.round(p[v * 3 + 2] * 1e4)}`, i = first.get(k); one[v] = i ?? v; if (i === undefined) first.set(k, v); }
  // (which piece a point belongs to: what hangs together by triangles)
  const piece = Int32Array.from({ length: n }, (_, v) => v), root = (v: number): number => { while (piece[v] !== v) v = piece[v] = piece[piece[v]]; return v; };
  for (let t = 0; t < idx.length; t += 3) { const a = root(idx[t]); piece[root(idx[t + 1])] = a; piece[root(idx[t + 2])] = a; }
  interface Edge { a: number; b: number; n: readonly [number, number, number]; sharp: boolean; many: number }
  const edges = new Map<number, Edge>();
  for (let t = 0; t < idx.length; t += 3) {
    if (!cloth(idx[t]) || !cloth(idx[t + 1]) || !cloth(idx[t + 2])) continue;
    const q = [idx[t], idx[t + 1], idx[t + 2]], at = (v: number, k: number): number => p[q[v] * 3 + k], u = [0, 1, 2].map((k) => at(1, k) - at(0, k)), w = [0, 1, 2].map((k) => at(2, k) - at(0, k));
    const x = u[1] * w[2] - u[2] * w[1], y = u[2] * w[0] - u[0] * w[2], z = u[0] * w[1] - u[1] * w[0], l = Math.hypot(x, y, z); if (l < 1e-12) continue;
    const face = [x / l, y / l, z / l] as const;
    for (let k = 0; k < 3; k++) {
      const a = q[k], b = q[(k + 1) % 3], i = Math.min(one[a], one[b]), j = Math.max(one[a], one[b]); if (i === j) continue;
      const had = edges.get(i * n + j); if (!had) { edges.set(i * n + j, { a, b, n: face, sharp: false, many: 1 }); continue; }
      had.many++; if (had.n[0] * face[0] + had.n[1] * face[1] + had.n[2] * face[2] < 0.15) had.sharp = true;
    }
  }
  const lines = new Map<number, number[]>();
  for (const e of edges.values()) if ((e.many === 1 || e.sharp) && Math.abs(p[e.a * 3 + 1] - waist) > 0.095) for (const r of new Set([root(e.a), root(e.b)])) { const l = lines.get(r) ?? []; if (!l.length) lines.set(r, l); l.push(p[e.a * 3], p[e.a * 3 + 1], p[e.a * 3 + 2], p[e.b * 3], p[e.b * 3 + 1], p[e.b * 3 + 2]); }
  // (how far it is along the cloth: a coat's front lies over its other half, and that one's edge is a finger's breadth behind it and a hand's breadth from it)
  const along = new Float32Array(n).fill(9), steps: number[] = [], long: number[] = [];
  for (const e of edges.values()) { const a = one[e.a], b = one[e.b]; steps.push(a, b); long.push(Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2])); if ((e.many === 1 || e.sharp) && Math.abs(p[e.a * 3 + 1] - waist) > 0.095) along[a] = along[b] = 0; }
  for (let more = true, r = 0; more && r < 40; r++) { more = false; for (let i = 0; i < long.length; i++) { const a = steps[i * 2], b = steps[i * 2 + 1], l = long[i]; if (along[a] + l < along[b] - 1e-6 && along[a] + l < 0.3) { along[b] = along[a] + l; more = true; } else if (along[b] + l < along[a] - 1e-6 && along[b] + l < 0.3) { along[a] = along[b] + l; more = true; } } }
  const most = new Map<number, number>();
  for (let v = 0; v < n; v++) {
    if (!cloth(v) || c.uv1[v * 2] === INNER) continue;
    const of = root(v), l = lines.get(of), x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; let least = FAR * FAR;
    if (l) for (let i = 0; i < l.length; i += 6) {
      const ux = l[i + 3] - l[i], uy = l[i + 4] - l[i + 1], uz = l[i + 5] - l[i + 2], wx = x - l[i], wy = y - l[i + 1], wz = z - l[i + 2], k = Math.min(1, Math.max(0, (wx * ux + wy * uy + wz * uz) / (ux * ux + uy * uy + uz * uz || 1)));
      const d = (wx - ux * k) ** 2 + (wy - uy * k) ** 2 + (wz - uz * k) ** 2; if (d < least) least = d;
    }
    const air = Math.sqrt(least), way = along[one[v]], d = way > 1.6 * air + 0.012 ? Math.min(FAR, way * 0.9) : air; c.uv1[v * 2] = d; most.set(of, Math.max(most.get(of) ?? 0, d));
  }
  // (a pocket or a band has a narrow hem, or it is a frame within a frame)
  for (let v = 0; v < n; v++) if (cloth(v) && c.uv1[v * 2] !== INNER && most.get(root(v))! < 0.075) c.uv1[v * 2] = Math.min(FAR, c.uv1[v * 2] * SMALL);
}

/** How a garment has aged at a place, as a share of its colour: paler where it rubs (elbow, knee, seat, shoulder), greyer towards the street, and in no two hand's breadths quite the same. `limbs`: the bones on either side of an elbow or a knee */
export function worn(c: Cut, from: number, to: number, limbs: readonly (readonly [number, number])[], tall: number, seed: number): (v: number) => number {
  const { pos: p, bones, weights } = c, bend = (v: number): number => { let most = 0; for (const [a, b] of limbs) { let x = 0, y = 0; for (let k = 0; k < 4; k++) { if (bones[v * 4 + k] === a) x += weights[v * 4 + k]; else if (bones[v * 4 + k] === b) y += weights[v * 4 + k]; } most = Math.max(most, 4 * x * y); } return most; };
  return (v) => {
    if ((v >= from && v < to) || c.mat[v] >= 1.5) return 1;
    const x = p[v * 3], y = p[v * 3 + 1] / tall, z = p[v * 3 + 2], q = seed * 1.7;
    const cloud = (Math.sin(x * 23 + y * 17 + q) + Math.sin(y * 41 - z * 19 + q * 2) + Math.sin(z * 31 + x * 13 - y * 9 + q * 3)) / 3, sun = Math.max(0, c.nrm[v * 3 + 1]) * Math.min(1, Math.max(0, (y - 0.72) / 0.08)), low = Math.min(1, Math.max(0, (0.62 - y) / 0.5));
    return (1 + 0.13 * cloud) * (1 + 0.5 * bend(v) + 0.24 * sun - 0.26 * low);
  };
}
