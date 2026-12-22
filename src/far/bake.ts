// Looks round from every place in the city and writes down which cells show (seen.ts). For the build and tests, never on the page:
// everything solid has to be in `phys`. First rays all round, then rays aimed at the walls of every cell that has not shown yet,
// because even rays go past a chink between two towers. missed() looks from other points and says what is still not on the list.
import type { Vec } from '../core/hook';
import type { BoxCol, Physics } from '../core/physics';
import type { CellId } from '../core/space';
import { M } from '../metrics';
import { loadedIndex } from './cells-of';
import { cellIndex, HALF, PLACE, PLACES, placeOf, Seen } from './seen';

/** points looked from in a place, along each side; rays all round from each; and rays from the place at each cell that has not shown */
export const ALONG = 3, RAYS = 500, AIMED = 400, FIRST = 120;
const FAR = 900, GOLDEN = Math.PI * (3 - Math.sqrt(5)), KEEP = 256;
export const dice = (seed: number) => (): number => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

/** directions spread evenly, turned a little for each point so that together they are far finer */
function ray(n: number, of: number, turn: number, out: Vec): Vec { const y = 1 - (2 * (n + .5)) / of, r = Math.sqrt(1 - y * y), a = GOLDEN * n + turn; out.x = r * Math.cos(a); out.y = y; out.z = r * Math.sin(a); return out; }

/** points on the faces of what is in a cell, more on the larger ones: what somebody would see of it */
export function pointsOn(boxes: readonly BoxCol[], rnd: () => number): Float32Array {
  const size = boxes.map((b) => b.hx * b.hy + b.hy * b.hz + b.hz * b.hx), all = size.reduce((a, b) => a + b, 0), sum: number[] = []; let s = 0; for (const a of size) sum.push(s += a / all);
  const out = new Float32Array(boxes.length ? KEEP * 3 : 0);
  for (let n = 0; n < out.length; n += 3) {
    const r = rnd(); let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < r) lo = m + 1; else hi = m; }
    const b = boxes[lo], f = rnd() * size[lo], ax = f < b.hx * b.hy ? 2 : f < b.hx * b.hy + b.hy * b.hz ? 0 : 1, l = [0, 1, 2].map((a) => (a === ax ? (rnd() < .5 ? -1.001 : 1.001) : rnd() * 2 - 1) * [b.hx, b.hy, b.hz][a]), q = b.rot;
    if (q) { const tx = 2 * (q.y * l[2] - q.z * l[1]), ty = 2 * (q.z * l[0] - q.x * l[2]), tz = 2 * (q.x * l[1] - q.y * l[0]); const [x, y, z] = l; l[0] = x + q.w * tx + q.y * tz - q.z * ty; l[1] = y + q.w * ty + q.z * tx - q.x * tz; l[2] = z + q.w * tz + q.x * ty - q.y * tx; }
    out[n] = b.x + l[0]; out[n + 1] = b.y + l[1]; out[n + 2] = b.z + l[2];
  }
  return out;
}

export interface Look { from?: number; to?: number; rays?: number; aimed?: number }
/** `from`, `to`: places, so that several processes can share the work */
export function bakeSeen(phys: Physics, cells: Iterable<[CellId, readonly BoxCol[]]>, { from = 0, to = PLACES ** 3, rays = RAYS, aimed = AIMED }: Look = {}): Seen {
  const seen = Seen.empty(), of = loadedIndex(phys), d = { x: 0, y: 0, z: 0 }, rnd = dice(77), aims = [...cells].map(([id, boxes]) => [cellIndex(id), pointsOn(boxes, rnd)] as const).filter(([, p]) => p.length), step = PLACE / ALONG;
  for (let p = from; p < to; p++) {
    const px = Math.floor(p / PLACES ** 2) * PLACE - HALF, py = (Math.floor(p / PLACES) % PLACES) * PLACE, pz = (p % PLACES) * PLACE - HALF, eyes: Vec[] = [];
    /** how far the ray went (m) */
    const hit = (e: Vec, x: number, y: number, z: number): number => { const h = phys.cast(e.x, e.y, e.z, x, y, z, FAR); if (!h) return FAR; const c = of(h.collider); if (c >= 0) seen.mark(p, c); return h.t; };
    for (let a = 0; a < ALONG ** 3; a++) {
      const e = { x: px + (a % ALONG + rnd()) * step, y: py + (Math.floor(a / ALONG) % ALONG + rnd()) * step, z: pz + (Math.floor(a / ALONG ** 2) + rnd()) * step }; if (phys.holds(.15, e)) continue; // (in a wall)
      eyes.push(e); for (let n = 0; n < rays; n++) { ray(n, rays, a * 1.7, d); hit(e, d.x, d.y, d.z); }
    }
    if (eyes.length) for (const [c, pts] of aims) for (let n = 0, close = false; n < aimed && !seen.has(p, c); n++) {
      if (n === FIRST && !close) break; // (none came anywhere near it: there are towers between, not a chink)
      const e = eyes[Math.floor(rnd() * eyes.length)], q = Math.floor(rnd() * KEEP) * 3, x = pts[q] - e.x, y = pts[q + 1] - e.y, z = pts[q + 2] - e.z, l = Math.hypot(x, y, z) || 1; if (hit(e, x / l, y / l, z / l) > l - 2 * M.cellSize) close = true;
    }
  }
  return seen;
}

/** Look from other points and count what shows that is not on the list and is not near either (those cells are in whatever the list
 *  says): the share of all that is seen, and the worst point's share of all round him */
export function missed(phys: Physics, seen: Seen, eyes: readonly Vec[], rays = 20_000): { share: number; worst: number; at: Vec | null } {
  const of = loadedIndex(phys), d = { x: 0, y: 0, z: 0 }; let all = 0, lost = 0, worst = 0, at: Vec | null = null;
  for (const [i, e] of eyes.entries()) {
    const p = placeOf(e); let hits = 0, not = 0;
    for (let n = 0; n < rays; n++) { ray(n, rays, i * .77 + .3, d); const h = phys.cast(e.x, e.y, e.z, d.x, d.y, d.z, FAR), c = h ? of(h.collider) : -1; if (c < 0) continue; hits++; if (!seen.has(p, c) && h!.t > M.streamNear) not++; }
    all += hits; lost += not; if (hits && not / rays > worst) { worst = not / rays; at = e; }
  }
  return { share: all ? lost / all : 0, worst, at };
}
