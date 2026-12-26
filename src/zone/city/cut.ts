// Rooms cut out of what is solid. The houses of the city are full blocks: where one can walk into a shop, a box is hollow (cuts/<city>.json, worked out and checked by
// tools/zone/cuts.mjs), and what is left of every block it touches stands round it in up to six pieces.
//
//   cutRooms(solids, rooms)      in the list itself. A block that is touched stays in it, whole, and its pieces come after it. Both bear the name of the room's group (`room`),
//                                and only one of the two is there: the block while the group is shut, the pieces (`since`) once it is open (Physics.openRoom, `absent`)
//   opened(solids)               the city with every room open: what the walking floors are felt from
//
// So nothing changes, neither to be seen nor to be bumped into, until whoever builds the rooms of a group says that they stand; and both change in one moment. From afar the whole
// blocks are drawn for good (src/far/far.ts): a piece would throw the windows on its walls anew.
import type { BoxCol, Quat } from '../../core/physics';

/** `box`: what is hollow, city metres, turned about the upright only: the room, its walls and the way through the front. `group`: they open together, a district or a cell */
export interface Room { readonly id: string; readonly group: string; readonly box: Pick<BoxCol, 'x' | 'y' | 'z' | 'hx' | 'hy' | 'hz' | 'rot'> }
/** `askew`: turned otherwise than the block by more than a hair. `leans`: a thick block that is not upright. `shaped`: it has a form of its own. `shared`: rooms of two groups in one block */
export type Why = 'askew' | 'leans' | 'shaped' | 'shared';
export interface Told { /** blocks cut, and pieces left of them */ cut: number; pieces: number; /** and what could not be: these rooms must not be opened */ left: { room: string; why: Why; at: BoxCol; /** degrees, for one that is askew */ turn?: number }[] }
type Block = BoxCol & { near?: true };
interface Hole { room: Room; x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }

/** m: less than this is no piece and no touch */ const LEAST = 0.02;
/** m: what is thinner both ways, half, is a bar: it is cut across, however it leans */ const BAR = 0.13;
/** m: the squares the rooms are sorted into */ const S = 16;
const key = (i: number, k: number): number => (i + 512) * 2048 + k + 512, of = (v: number): number => Math.floor(v / S);
/** the turn about the upright; null: it leans */
const yawOf = (q: Quat | undefined): number | null => (!q ? 0 : Math.abs(q.x) + Math.abs(q.z) > 1e-4 ? null : 2 * Math.atan2(q.y, q.w));
/** the box's own three axes in the city */
const axes = ({ x, y, z, w }: Quat): number[][] => [[1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]];
const still: Quat = { x: 0, y: 0, z: 0, w: 1 }, dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;

/** Do they overlap by more than a hair, whichever way they are turned? (no plane between them along any of the fifteen ways there are) */
export function overlap(a: Pick<BoxCol, 'x' | 'y' | 'z' | 'hx' | 'hy' | 'hz' | 'rot'>, b: typeof a): boolean {
  const A = axes(a.rot ?? still), B = axes(b.rot ?? still), ha = [a.hx, a.hy, a.hz], hb = [b.hx, b.hy, b.hz], d = [b.x - a.x, b.y - a.y, b.z - a.z];
  const apart = (n: number[]): boolean => { const l = Math.hypot(n[0]!, n[1]!, n[2]!); return l > 1e-6 && Math.abs(dot(n, d)) / l > (A.reduce((s, u, i) => s + ha[i]! * Math.abs(dot(u, n)), 0) + B.reduce((s, u, i) => s + hb[i]! * Math.abs(dot(u, n)), 0)) / l - LEAST; };
  if ([...A, ...B].some(apart)) return false;
  for (const u of A) for (const v of B) if (apart([u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!])) return false;
  return true;
}
/** what a bar has left outside the hole: both ends, one, or nothing */
function ends<T extends BoxCol>(b: T, h: Hole): T[] {
  const A = axes(b.rot ?? still), long = [b.hx, b.hy, b.hz].reduce((m, v, i, all) => (v > all[m]! ? i : m), 0), half = [b.hx, b.hy, b.hz][long]!, u = A[long]!, c = Math.cos(h.yaw), s = Math.sin(h.yaw);
  const turned = (x: number, y: number, z: number): number[] => [x * c - z * s, y, x * s + z * c], p = turned(b.x - h.x, b.y - h.y, b.z - h.z), d = turned(u[0]!, u[1]!, u[2]!); let t0 = -half, t1 = half;
  for (const [i, r] of [h.hx, h.hy, h.hz].entries()) { if (Math.abs(d[i]!) < 1e-6) { if (Math.abs(p[i]!) > r) return [b]; continue; } const m = (-r - p[i]!) / d[i]!, n = (r - p[i]!) / d[i]!; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); }
  if (t1 - t0 < LEAST) return [b];
  return [[-half, t0], [t1, half]].filter(([p0, p1]) => p1! - p0! > LEAST).map(([p0, p1]) => { const m = (p0! + p1!) / 2, k = (p1! - p0!) / 2; return { ...b, x: b.x + u[0]! * m, y: b.y + u[1]! * m, z: b.z + u[2]! * m, ...(long === 0 ? { hx: k } : long === 1 ? { hy: k } : { hz: k }) }; });
}
/** what is left of an upright block without the hole. Which way it could not be cut: a word */
function without<T extends BoxCol>(b: T, h: Hole): T[] | { why: Why; turn?: number } {
  const slim = [b.hx, b.hy, b.hz].sort((p, q) => p - q)[1]! <= BAR; if (slim && !b.hull) return ends(b, h);
  if (b.hull) return { why: 'shaped' }; const yaw = yawOf(b.rot); if (yaw === null) return { why: 'leans' };
  const quarter = Math.PI / 2, q = Math.round((h.yaw - yaw) / quarter), off = h.yaw - yaw - q * quarter; if (Math.abs(off) * Math.max(h.hx, h.hz) > LEAST) return { why: 'askew', turn: (off * 180) / Math.PI };
  const c = Math.cos(yaw), s = Math.sin(yaw), dx = h.x - b.x, dz = h.z - b.z, m = [dx * c - dz * s, h.y - b.y, dx * s + dz * c], r = q % 2 ? [h.hz, h.hy, h.hx] : [h.hx, h.hy, h.hz], [X, Y, Z] = [b.hx, b.hy, b.hz], out: T[] = [];
  // (a hair that would be left over goes with the hole)
  const snap = (v: number, to: number): number => (Math.abs(v - to) < LEAST ? to : v), lo = [X, Y, Z].map((e, i) => snap(Math.max(-e, m[i]! - r[i]!), -e)), hi = [X, Y, Z].map((e, i) => snap(Math.min(e, m[i]! + r[i]!), e)), [ax, ay, az] = lo as [number, number, number], [ex, ey, ez] = hi as [number, number, number];
  const piece = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => { if (Math.min(x1 - x0, y1 - y0, z1 - z0) <= 0) return; const x = (x0 + x1) / 2, z = (z0 + z1) / 2; out.push({ ...b, x: b.x + x * c + z * s, y: b.y + (y0 + y1) / 2, z: b.z - x * s + z * c, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 }); };
  piece(-X, X, -Y, ay, -Z, Z); piece(-X, X, ey, Y, -Z, Z); piece(-X, ax, ay, ey, -Z, Z); piece(ex, X, ay, ey, -Z, Z); piece(ax, ex, ay, ey, -Z, az); piece(ax, ex, ay, ey, ez, Z); return out;
}

/** Cuts them out, in the list itself. What it could not cut is in `left`, and is as it was */
export function cutRooms<T extends Block>(solids: T[], rooms: readonly Room[]): Told {
  const told: Told = { cut: 0, pieces: 0, left: [] }, by = new Map<number, Hole[]>(); let low = Infinity, high = -Infinity;
  for (const room of rooms) {
    const { box } = room, yaw = yawOf(box.rot); if (yaw === null) throw new Error(`the room ${room.id} leans`); const h: Hole = { room, x: box.x, y: box.y, z: box.z, hx: box.hx, hy: box.hy, hz: box.hz, yaw }, r = Math.hypot(h.hx, h.hz); low = Math.min(low, h.y - h.hy); high = Math.max(high, h.y + h.hy);
    for (let i = of(h.x - r); i <= of(h.x + r); i++) for (let k = of(h.z - r); k <= of(h.z + r); k++) { const n = key(i, k), had = by.get(n); if (had) had.push(h); else by.set(n, [h]); }
  }
  for (let n = 0, many = solids.length; n < many; n++) {
    const b = solids[n]!; if (b.edge || b.room) continue; const leans = !!b.rot && yawOf(b.rot) === null, r = leans ? Math.hypot(b.hx, b.hy, b.hz) : Math.hypot(b.hx, b.hz), up = leans ? r : b.hy; if (b.y + up < low || b.y - up > high) continue;
    let holes: Hole[] | null = null;
    for (let i = of(b.x - r); i <= of(b.x + r); i++) for (let k = of(b.z - r); k <= of(b.z + r); k++) for (const h of by.get(key(i, k)) ?? []) if (Math.abs(h.y - b.y) < h.hy + up - LEAST && Math.hypot(h.x - b.x, h.z - b.z) < r + Math.hypot(h.hx, h.hz) && !holes?.includes(h) && overlap(b, h.room.box)) (holes ??= []).push(h);
    if (!holes) continue; let parts: T[] = [b], group: string | null = null;
    for (const h of holes) {
      if (group !== null && h.room.group !== group) { told.left.push({ room: h.room.id, why: 'shared', at: b }); continue; }
      const next: T[] = []; let no: { why: Why; turn?: number } | null = null; for (const p of parts) { if (!overlap(p, h.room.box)) { next.push(p); continue; } const is = without(p, h); if (Array.isArray(is)) next.push(...is); else { no = is; break; } }
      if (no) { told.left.push({ room: h.room.id, ...no, at: b }); continue; } parts = next; group = h.room.group;
    }
    if (group === null) continue; const room = roomOf(group); told.cut++; told.pieces += parts.length; b.room = room; const { x, y, z, hx, hy, hz, rot } = b, was = { x, y, z, hx, hy, hz, ...(rot && { rot }) }; for (const p of parts) solids.push({ ...p, room, since: true, was });
  }
  return told;
}
/** what the blocks of a group are called in the physics */ export const roomOf = (group: string): string => `cut ${group}`;
/** The solids as they are with all rooms open: plain ones from then on. With the group's name still on them a place that nobody opens left them out, and the houses round the rooms held nobody (every test
 *  that sets a district into one; the page lays them without asking) */
export const opened = <T extends BoxCol>(solids: readonly T[]): T[] => solids.filter((b) => b.since || !b.room?.startsWith('cut ')).map((b) => (b.since ? { ...b, room: undefined, since: undefined } : b));
/** and as they are with none */
export const shut = <T extends BoxCol>(solids: readonly T[]): T[] => solids.filter((b) => !b.since);
