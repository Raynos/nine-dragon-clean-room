// What the lens keeps out of in a street, read from what is drawn: roofs over doors, canopies, balconies, cages, boards, whatever a part may be called.
// A list of parts by name (dress.ts, inTheLens) misses the next part, and what hangs over a stair, where the lens is up beside it.
import type { V3 } from '../parts/shape';
import type { Yawed } from './look';
import { onWay, preparedWay, type WayPoint } from './plan';

/** the size of a cell (m); from how high over the way (m): under that he walks; to how high over the highest ground within the arm's reach: on level ground
 *  that is 5.6 over the way, and beside a stair, where he may stand higher up, more, but never over `MOST`; how far from a house's wall it begins: pipes and sills stay out of it */
const CELL = [0.35, 0.3, 0.35] as const, FROM = 2.15, TO = 5.55, REACH = 5.5, MOST = 8.95, OFF = 0.2;
/** so much surface makes a cell full (m²): a wire or a cable has far less. One sample for so much of it */
const FULL = 0.07, EACH = 0.03;
/** so far beside the free way it looks (m), if the street doesn't say more: a yard where he may fight does (plan.ts, yard) */
const ASIDE = 1.6;

/** the highest ground of the way from which a lens may come to that place. It rises with the stair, so that no box ends in a step the lens could jump at */
export function highest(way: readonly WayPoint[], x: number, z: number): number {
  let y = onWay(way, x, z).y;
  for (let i = 0; i + 1 < way.length; i++) { const a = way[i]!.at, b = way[i + 1]!.at, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.5)); for (let k = 0; k <= n; k++) { const t = k / n; if (Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[2] + (b[2] - a[2]) * t - z) < REACH) y = Math.max(y, a[1] + (b[1] - a[1]) * t); } }
  return y;
}
/** what is drawn: walls with all that hangs on them, or the cloth of awnings */
interface Drawn { each(f: (a: V3, b: V3, c: V3) => void): void }
export function overWay(drawn: readonly Drawn[], solids: readonly Yawed[], way: readonly WayPoint[], aside = ASIDE): Yawed[] {
  const project = preparedWay(way);
  const cells = new Map<string, { at: readonly [number, number, number]; full: number; lo: number[]; hi: number[] }>();
  const near = solids.map((s) => ({ s, n: Math.sin(-s.yaw), m: Math.cos(s.yaw), r: Math.hypot(s.hx, s.hz) + OFF }));
  type Near = (typeof near)[number];
  const inWall = (by: readonly Near[], x: number, y: number, z: number): boolean => {
    for (const { s, n, m, r } of by) {
      const dx = x - s.x, dz = z - s.z; if (Math.abs(y - s.y) > s.hy + OFF || Math.abs(dx) > r || Math.abs(dz) > r) continue;
      if (Math.abs(dx * m + dz * n) < s.hx + OFF && Math.abs(dz * m - dx * n) < s.hz + OFF) return true;
    }
    return false;
  };
  const peak = Math.max(...way.map((p) => p.at[1])), tops = new Map<number, number>(), top = (x: number, z: number, y: number): number => { if (peak - y < 0.05) return y + TO; const k = Math.round(x * 10) * 65536 + Math.round(z * 10); let h = tops.get(k); if (h === undefined) tops.set(k, (h = highest(way, x, z))); return Math.min(h + TO, y + MOST); };
  // (most of a street is too low or too high for the lens, and that is told without a look at the way)
  const ys = way.map((p) => p.at[1]), low = Math.min(...ys) + FROM, high = Math.max(...ys) + MOST;
  // Nearby triangles usually meet the same few walls. For one starting
  // in a 4 m square and reaching at most 2 m, look 4 m from the centre
  // plus the wall radius. Larger faces still test the whole street.
  const lists = new Map<number, Near[]>();
  const around = (a: V3, size: number): Near[] => {
    if (size > 2) return near;
    const i = Math.floor(a[0] / 4), j = Math.floor(a[2] / 4), key = i * 65536 + j;
    let list = lists.get(key);
    if (!list) {
      list = near.filter(({ s, r }) => Math.abs(s.x - i * 4 - 2) <= r + 4 && Math.abs(s.z - j * 4 - 2) <= r + 4);
      lists.set(key, list);
    }
    return list;
  };
  const by: Near[] = [];
  for (const d of drawn) d.each((a, b, c) => {
    if ((a[1] < low && b[1] < low && c[1] < low) || (a[1] > high && b[1] > high && c[1] > high)) return;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; if (area < 1e-5) return;
    const mid = project((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3), size = Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz)); if (mid.off - size > mid.free / 2 + aside || Math.max(a[1], b[1], c[1]) < mid.y + FROM - size || Math.min(a[1], b[1], c[1]) > mid.y + MOST + size) return;
    const n = Math.max(1, Math.ceil(Math.sqrt(area / EACH)));
    let checked = false;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2 * i + 1; j++) {
      // (the triangle in n rows of small ones, and the middle of each)
      const odd = j % 2, k = (j - odd) / 2, s = (i + (odd ? 1 / 3 : 2 / 3)) / n, t = (k + (odd ? 2 / 3 : 1 / 3)) / n;
      const x = a[0] + ux * (s - t) + vx * t, y = a[1] + uy * (s - t) + vy * t, z = a[2] + uz * (s - t) + vz * t;
      const on = project(x, z);
      if (on.off > on.free / 2 + aside || y < on.y + FROM || (y > on.y + TO && y > top(x, z, on.y))) continue;
      if (!checked) {
        by.length = 0;
        for (const wall of around(a, size)) {
          const { s, r } = wall;
          if (Math.abs(s.x - a[0]) < r + size && Math.abs(s.z - a[2]) < r + size) by.push(wall);
        }
        checked = true;
      }
      if (inWall(by, x, y, z)) continue;
      const cx = Math.floor(x / CELL[0]), cy = Math.floor(y / CELL[1]), cz = Math.floor(z / CELL[2]), key = cx + ',' + cy + ',' + cz;
      let q = cells.get(key);
      if (!q) { q = { at: [cx, cy, cz], full: 0, lo: [x, y, z], hi: [x, y, z] }; cells.set(key, q); }
      q.full += area / (n * n);
      q.lo[0] = Math.min(q.lo[0], x); q.lo[1] = Math.min(q.lo[1], y); q.lo[2] = Math.min(q.lo[2], z);
      q.hi[0] = Math.max(q.hi[0], x); q.hi[1] = Math.max(q.hi[1], y); q.hi[2] = Math.max(q.hi[2], z);
    }
  });
  // full cells beside each other are one box: along the street first, then across, then up
  const full = new Set([...cells].filter(([, q]) => q.full >= FULL).map(([k]) => k)), out: Yawed[] = [];
  for (const [key, { at }] of cells) {
    if (!full.has(key)) continue; const to = [...at], span = (d: number): string[] => { const r: string[] = [], lo = [...at], hi = [...to]; lo[d] = hi[d] = to[d] + 1; for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) r.push([x, y, z].join()); return r; }, mine = [key]; full.delete(key);
    for (const d of [2, 0, 1]) for (let more = span(d); more.every((k) => full.has(k)); more = span(d)) { for (const k of more) { full.delete(k); mine.push(k); } to[d]++; }
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const k of mine) for (const d of [0, 1, 2]) { lo[d] = Math.min(lo[d], cells.get(k)!.lo[d]); hi[d] = Math.max(hi[d], cells.get(k)!.hi[d]); }
    const half = (d: number): number => Math.max(0.03, (hi[d] - lo[d]) / 2); out.push({ x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2, hx: half(0), hy: half(1), hz: half(2), yaw: 0 });
  }
  return out;
}
