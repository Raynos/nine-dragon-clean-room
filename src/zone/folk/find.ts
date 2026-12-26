// Finds places for people on the bare floors of the city: lines to walk along, and spots by a railing or a wall to stand at. For the tool that bakes them (tools/zone/folk.mjs), never on the page.
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { DIRS, PITCH } from '../../ground/flat-nav';
import type { Floors } from './floors';

/** by a railing one looks out over the drop, by a wall one has it behind them */ export type Edge = 'rail' | 'wall';
export interface Spot { at: Vec; /** rad, 0 looks along +z */ facing: number; by: Edge; seen: number }
export interface Line { along: Vec[]; /** m */ long: number; /** how well he sees it, 0 to 1 */ seen: number }
export interface Found { lines: Line[]; spots: Spot[] }
/** what a ray hits: how far off (m), and which way that side looks */ export type Sees = (from: Vec, x: number, z: number, most: number) => { t: number; nx: number; nz: number } | null;

/** m: a line is so long at most; so wide a strip beside it counts as walked; its points lie so far apart */
const LONG = 46, STRIP = 2.6, EVERY = 2, /** that much of a line is ground nobody walks yet */ NEW = 0.6;
/** m: from one group to the next, and how far from an edge somebody stands */ const APART = 5.5, STANDS = [0.5, 1.05] as const, /** so far from every edge is the middle of the way beside them */ ROOM = 1.5;
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

/** `open`: may anybody be put on that floor. `seen`: is it one that he looks at from where he often stands, 0 to 1: there they stand closer together */
export function find(F: Floors, open: (f: number) => boolean, sees: Sees, seen: (f: number) => number = () => 0, /** on stairs: closer to the sides, and nobody stands there */ stairs = false): Found {
  const FREE = stairs ? 0.7 : 1, SHORT = stairs ? 9 : 14;
  const n = F.y.length, ok = new Uint8Array(n), used = new Uint8Array(n); for (let f = 0; f < n; f++) ok[f] = open(f) ? 1 : 0;
  const cost = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), lines: Line[] = [];
  /** the way over the floor to everything within `most` m of s, keeping to the middle; what was touched, nearest first */
  const spread = (s: number, most: number): number[] => {
    const rows: number[][] = [[s]], seen: number[] = []; cost[s] = 0; from[s] = -1;
    // (in rows of a quarter metre, which is near enough to the shortest and needs no heap)
    for (let r = 0; r < rows.length; r++) for (const f of rows[r] ?? []) { if (Math.floor(cost[f]! * 4) !== r || used[f]! > 1) continue; used[f]! += 2; seen.push(f);
      for (let e = 0; e < 8; e++) { const g = F.next(f, e); if (g < 0 || !ok[g] || F.clear[g]! < FREE) continue; const c = cost[f]! + (e < 4 ? PITCH : PITCH * Math.SQRT2) * (1 + 0.5 / F.clear[g]! + 0.25 * hash2(g, 11)); if (c < cost[g]! && c < most) { cost[g] = c; from[g] = f; (rows[Math.floor(c * 4)] ??= []).push(g); } } }
    return seen;
  };
  const clean = (seen: readonly number[]): void => { for (const f of seen) used[f]! &= 1; }, wipe = (seen: readonly number[]): void => { for (const f of seen) { for (let e = 0; e < 8; e++) { const g = F.next(f, e); if (g >= 0) { cost[g] = Infinity; from[g] = -1; } } cost[f] = Infinity; from[f] = -1; } };
  const order = Array.from({ length: n }, (_, f) => f).filter((f) => ok[f] && F.clear[f]! >= FREE).sort((a, b) => hash2(a, 3) - hash2(b, 3));
  for (const s of order) {
    if (used[s]) continue; let all = spread(s, 30); const end = all.at(-1)!; clean(all); wipe(all);
    // (from the farthest place back across: so a line begins at an end of the street, not in its middle)
    all = spread(end, LONG * (0.6 + 0.6 * hash2(s, 5))); const to = all.at(-1)!, path: number[] = []; for (let f = to; f >= 0; f = from[f]!) path.push(f); clean(all); wipe(all);
    const pts = path.map((f) => F.at(f)), long = pts.slice(1).reduce((l, p, i) => l + flat(p, pts[i]!), 0); used[s] = 1;
    // (a corner that was left over is no street of its own: its line would run over ground that others walk already)
    if (long < SHORT || path.filter((f) => !(used[f]! & 1)).length < path.length * NEW) continue;
    for (const f of path) { const near = [f], a = F.at(f); used[f] = 1; const in_ = new Set(near); for (const g of near) for (let e = 0; e < 4; e++) { const h = F.next(g, e); if (h >= 0 && !in_.has(h) && flat(F.at(h), a) < STRIP) { in_.add(h); near.push(h); used[h] = 1; } } }
    const smooth = pts.map((p, i) => { const w = pts.slice(Math.max(0, i - 2), i + 3); return { x: w.reduce((v, q) => v + q.x, 0) / w.length, y: p.y, z: w.reduce((v, q) => v + q.z, 0) / w.length }; }), along = [smooth[0]!]; for (const p of smooth) if (flat(p, along.at(-1)!) >= EVERY || Math.abs(p.y - along.at(-1)!.y) > 0.5) along.push(p); lines.push({ along, long, seen: path.reduce((v, f) => v + seen(f), 0) / path.length });
  }
  /** flat for a metre round it, and room to go by: nobody stands on a stair, or in a narrow way */
  const level = (f: number): boolean => { const y = F.y[f]!; let wide = 0; const round = new Set([f]); for (const g of round) { wide = Math.max(wide, F.clear[g]!); if (Math.abs(F.y[g]! - y) > 0.06) return false; for (let e = 0; e < 4; e++) { const h = F.next(g, e); if (h >= 0 && round.size < 40) round.add(h); } } return wide >= ROOM; };
  if (stairs) return { lines, spots: [] };
  /** hardly anybody where nobody would see them */ const DIM = 0.12;
  const spots: Spot[] = [], grid = new Map<string, Vec[]>(), key = (p: Vec, i = 0, k = 0): string => `${Math.floor(p.x / APART) + i},${Math.floor(p.z / APART) + k}`;
  for (const f of Array.from({ length: n }, (_, i) => i).filter((i) => ok[i] && F.clear[i]! >= STANDS[0] && F.clear[i]! <= STANDS[1]).sort((a, b) => hash2(a, 7) - hash2(b, 7))) {
    const at = F.at(f), much = seen(f), many = APART * (0.75 + 0.9 * hash2(f, 9)) * (1 - 0.55 * much) * (much < DIM ? 2.4 : 1); let near = false; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const q of grid.get(key(at, i, k)) ?? []) near ||= Math.abs(q.y - at.y) < 3 && flat(q, at) < many; if (near || !level(f)) continue;
    // the nearest thing in the four straight directions: solid up to the chest is a railing, higher up a wall
    let best: { d: number; e: number; by: Edge; nx: number; nz: number } | null = null; for (let e = 0; e < 4; e++) {
      const [x, z] = DIRS[e]!, low = sees({ ...at, y: at.y + 0.5 }, x, z, 1.3); if (!low || low.t < 0.3 || (best && best.d <= low.t)) continue; const flatly = Math.hypot(low.nx, low.nz); if (flatly < 0.9) continue;
      best = { d: low.t, e, by: sees({ ...at, y: at.y + 1.55 }, x, z, 1.6) ? 'wall' : 'rail', nx: low.nx / flatly, nz: low.nz / flatly };
    }
    if (!best) continue; const [x, z] = DIRS[best.e]!, { nx, nz } = best, off = best.d * -(x * nx + z * nz), inn = off - (best.by === 'rail' ? 0.42 : 0.38), out = best.by === 'rail' ? -1 : 1;
    // (floor beyond it: a table or a low wall in the street, and no edge of anything)
    if (best.by === 'rail') { const g = F.next(f, best.e); if (g >= 0 && F.next(g, best.e) >= 0) continue; }
    const put = { x: at.x - nx * inn, y: at.y, z: at.z - nz * inn }; spots.push({ at: put, facing: Math.atan2(nx * out, nz * out), by: best.by, seen: much }); const l = grid.get(key(at)); if (l) l.push(at); else grid.set(key(at), [at]);
  }
  return { lines, spots };
}
