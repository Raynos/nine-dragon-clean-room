// Railings one only sees: at an edge of a floor with a drop, a district draws a rail, a rope or a low wall, and nothing solid stands there. Whoever roams is held by no
// unseen edge, so he walks through it and falls. tests/zone/rails-hold.test.ts asks it (node tools/zone/rails.mjs --drawn). Like find-floors.ts it knows the shapes
// that a look gives, and not the single things put there later nor what the city draws itself.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../src/core/hook';
import type { Looks } from '../../src/zone/city/district';

/** m over the floor between which a railing has its bars; how far out from the last floor it may stand; half of the piece of it that is looked at, and in how many cuts; m, thicker is no railing */
const LOW = .4, HIGH = 1.35, OUT = 1.5, /** m: and how far in, before the last floor */ IN = 1.2, HALF = .45, CUTS = 5, THICK = .45, /** m, a cell of the grid */ CELL = 2, /** m: what is lower is a kerb, and he may step over it */ KNEE = .55;
interface Built { triangles: number; build(): THREE.BufferGeometry }
/** all that a look draws, in the city's metres: nine numbers a triangle, and which of them lie in which cell */
export interface Drawn { at: Float32Array; cells: ReadonlyMap<string, readonly number[]> }

export function drawnOf({ look, at = { x: 0, y: 0, z: 0 } }: Pick<Looks, 'look' | 'at'>): Drawn {
  const { shapes = {}, wet, rock } = (look ?? {}) as { shapes?: Readonly<Record<string, Built>>; wet?: Built; rock?: Built }, all: number[] = [], cells = new Map<string, number[]>();
  for (const shape of [...Object.values(shapes), wet, rock]) {
    if (!shape?.triangles || !shape.build) continue; const g = shape.build(), p = g.attributes.position!, index = g.index; if (!index) continue;
    for (let i = 0; i < index.count; i += 3) {
      const q: number[] = []; for (let k = 0; k < 3; k++) { const n = index.getX(i + k); q.push(p.getX(n) + at.x, p.getY(n) + at.y, p.getZ(n) + at.z); }
      // (a wall as high as a house is none, and neither is what lies flat)
      const tall = Math.max(q[1]!, q[4]!, q[7]!) - Math.min(q[1]!, q[4]!, q[7]!); if (tall > 6) continue; const id = all.length; all.push(...q);
      const lo = (k: number): number => Math.floor(Math.min(q[k]!, q[k + 3]!, q[k + 6]!) / CELL), hi = (k: number): number => Math.floor(Math.max(q[k]!, q[k + 3]!, q[k + 6]!) / CELL);
      for (let x = lo(0); x <= hi(0); x++) for (let y = lo(1); y <= hi(1); y++) for (let z = lo(2); z <= hi(2); z++) { const key = `${x},${y},${z}`, had = cells.get(key); if (had) had.push(id); else cells.set(key, [id]); }
    }
  }
  return { at: Float32Array.from(all), cells };
}

/** Is a railing drawn before him, whole across the piece he looks at? `p`: the last floor, `out`: towards the drop. How far out it stands and how high it goes, or nothing */
export function railDrawn({ at, cells }: Drawn, p: Vec, [ox, oz]: readonly [number, number]): { off: number; high: number; /** m that its top climbs for each metre along (-oz, ox) */ climbs: number } | null {
  const near = new Set<number>(), c = (v: number): number => Math.floor(v / CELL); for (const t of [-IN, 0, OUT / 2, OUT]) for (const l of [-HALF, 0, HALF]) for (const h of [LOW, HIGH]) for (const id of cells.get(`${c(p.x + ox * t - oz * l)},${c(p.y + h)},${c(p.z + oz * t + ox * l)}`) ?? []) near.add(id);
  /** in each cut across the edge: from where to where something is drawn, outwards, and its top */
  const cuts: { from: number; to: number; top: number }[] = [];
  for (let i = 0; i < CUTS; i++) {
    const l = (i / (CUTS - 1) * 2 - 1) * HALF; let from = Infinity, to = -Infinity, top = -Infinity;
    for (const id of near) {
      const pts: [number, number, number][] = [0, 3, 6].map((k) => { const x = at[id + k]! - p.x, z = at[id + k + 2]! - p.z; return [x * ox + z * oz, at[id + k + 1]! - p.y, -x * oz + z * ox - l]; });
      const on: [number, number][] = []; for (let k = 0; k < 3; k++) { const a = pts[k]!, b = pts[(k + 1) % 3]!; if (a[2] * b[2] > 0 || a[2] === b[2]) continue; const t = a[2] / (a[2] - b[2]); on.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      if (on.length < 2) continue; const [a, b] = on as [[number, number], [number, number]]; if (Math.max(a[1], b[1]) < LOW || Math.min(a[1], b[1]) > HIGH || Math.max(a[0], b[0]) < -IN || Math.min(a[0], b[0]) > OUT) continue;
      from = Math.min(from, a[0], b[0]); to = Math.max(to, a[0], b[0]); top = Math.max(top, a[1], b[1]);
    }
    if (from === Infinity) return null; cuts.push({ from, to, top });
  }
  // (it runs along the edge, thin, and ends at a rail's height: no house, no tree, no heap)
  const mid = (k: 'from' | 'to' | 'top'): number => [...cuts].sort((a, b) => a[k] - b[k])[CUTS >> 1]![k]; if (mid('to') - mid('from') > THICK || mid('top') > HIGH + .3 || mid('top') < KNEE) return null;
  const climbs = (cuts.at(-1)!.top - cuts[0]!.top) / (2 * HALF); return { off: mid('from'), high: mid('top'), climbs: Math.abs(climbs) < .15 || Math.abs(climbs) > STEEP ? 0 : climbs };
}

/** a place where he goes through: the last floor, the way out, how far out the railing stands, how high it goes over the floor */
export interface SeenOnly { p: Vec; out: readonly [number, number]; off: number; high: number; climbs: number }
/** m: how far a point may lie off a piece's line, across it and up and down; between two points of one piece; the shortest piece; half a body's thickness; and the least height it has */
const STRAY = .12, STEP = .2, APART = 1.7, SHORT = .5, HALF_THICK = .05, /** m: how high a body goes over a level floor, and over steps, which drop away under whoever runs down them */ LEVEL = 1.1, SLOPES = 1.4;
/** One long body for each straight piece of such a railing: from a, to b, the floor's height at both, and how high it goes */
/** m a metre: no railing climbs more, those are two storeys, one over the other */
const STEEP = 1.2;
export interface Piece { a: readonly [number, number, number]; b: readonly [number, number, number]; high: number }
/** `runs(p, out)`: is the railing still drawn there? By it a body goes on to the railing's own end */
export function piecesOf(found: readonly SeenOnly[], runs: (p: Vec, out: readonly [number, number]) => boolean = () => false): Piece[] {
  const pts = found.map(({ p, out, off, high, climbs }) => ({ x: p.x + out[0] * off, y: p.y, z: p.z + out[1] * off, high, p, way: out, climbs })), /** m that it goes on from q along (ux, uz) */ on = (q: (typeof pts)[number], ux: number, uz: number, up: number): number => { let m = 0; while (m < 1.6 && runs({ x: q.p.x + ux * (m + .1), y: q.p.y + up * (m + .1), z: q.p.z + uz * (m + .1) }, q.way)) m += .1; return m + HALF; }, left = new Set(pts), out: Piece[] = [];
  /** one find by itself: along the railing it saw, which may climb */
  const alone = (q: (typeof pts)[number], ux: number, uz: number): void => { const m = on(q, ux, uz, q.climbs), n = on(q, -ux, -uz, -q.climbs); out.push({ a: [q.x - ux * n, q.y - q.climbs * n, q.z - uz * n], b: [q.x + ux * m, q.y + q.climbs * m, q.z + uz * m], high: q.climbs ? SLOPES : LEVEL }); };
  while (left.size) {
    // (the longest line through two of them that others lie on, with no wide gap between: taken first)
    let best: typeof pts = []; const all = [...left];
    for (const a of all) for (const b of all) {
      const dx = b.x - a.x, dz = b.z - a.z, long = Math.hypot(dx, dz); if (a === b || long > APART * 2 || long < .3) continue; const ux = dx / long, uz = dz / long, up = (b.y - a.y) / long, t = (q: typeof a): number => (q.x - a.x) * ux + (q.z - a.z) * uz; if (Math.abs(up) > STEEP) continue;
      const on = all.filter((q) => Math.abs((q.x - a.x) * uz - (q.z - a.z) * ux) < STRAY && Math.abs(q.y - a.y - up * t(q)) < STEP).sort((p, q) => t(p) - t(q)), at = on.indexOf(a); let i = at, k = at; while (i > 0 && t(on[i]!) - t(on[i - 1]!) < APART) i--; while (k < on.length - 1 && t(on[k + 1]!) - t(on[k]!) < APART) k++;
      if (k - i + 1 > best.length) best = on.slice(i, k + 1);
    }
    if (best.length < 2) { for (const q of all) { left.delete(q); const ux = -q.way[1], uz = q.way[0]; alone(q, ux, uz); } break; }
    // (where no railing is drawn between two of them somebody is meant to go through: it ends there)
    const cut = best.findIndex((q, i) => { const n = best[i + 1]; return !!n && Math.hypot(n.p.x - q.p.x, n.p.z - q.p.z) > .9 && !runs({ x: (q.p.x + n.p.x) / 2, y: (q.p.y + n.p.y) / 2, z: (q.p.z + n.p.z) / 2 }, q.way); }); if (cut >= 0) best = cut + 1 >= best.length - cut - 1 ? best.slice(0, cut + 1) : best.slice(cut + 1);
    if (best.length < 2) { const q = best[0]!; left.delete(q); alone(q, -q.way[1], q.way[0]); continue; }
    for (const q of best) left.delete(q); const a = best[0]!, b = best.at(-1)!, long = Math.hypot(b.x - a.x, b.z - a.z); if (long < SHORT) continue;
    const high = Math.abs(b.y - a.y) / long > .15 ? SLOPES : LEVEL, ux = (b.x - a.x) / long, uz = (b.z - a.z) / long, up = (b.y - a.y) / long, fore = on(b, ux, uz, up) / long, back = on(a, -ux, -uz, -up) / long, end = (k: number): readonly [number, number, number] => [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k];
    out.push({ a: end(-back), b: end(1 + fore), high });
  }
  return out;
}
/** does q lie along p already? A second body there would hold nothing more */
export const lies = ({ a, b }: Piece, q: Piece): boolean => [q.a, q.b].every((e) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((e[0] - a[0]) * dx + (e[2] - a[2]) * dz) / l)); return Math.hypot(a[0] + dx * t - e[0], a[2] + dz * t - e[2]) < .15 && Math.abs(a[1] + (b[1] - a[1]) * t - e[1]) < .5; });
const round = (v: number): number => Math.round(v * 100) / 100;
/** as src/zone/city/bodies.ts reads it: a box, or for one that climbs its eight corners */
export function rowOf({ a, b, high }: Piece): (number | number[])[] {
  const dx = b[0] - a[0], dz = b[2] - a[2], long = Math.hypot(dx, dz), x = (a[0] + b[0]) / 2, y = (a[1] + b[1] + high) / 2, z = (a[2] + b[2]) / 2, up = Math.abs(b[1] - a[1]), deg = Math.atan2(-dz, dx) * 180 / Math.PI;
  const box = [round(x), round(y), round(z), round(long / 2), round((high + up) / 2), HALF_THICK, round(deg)]; if (up < .1) return box;
  const nx = -dz / long * HALF_THICK, nz = dx / long * HALF_THICK, hull = [a, b].flatMap((q) => [0, high].flatMap((h) => [1, -1].flatMap((s) => [round(q[0] + nx * s - x), round(q[1] + h - y), round(q[2] + nz * s - z)]))); return [...box, hull];
}
