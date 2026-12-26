// Where his line holds in the big city, found by a rule and not set by hand (tools/zone/hooks.mjs). A house, a deck, a bridge or a beam has an iron on its
// upper edge, one every 12 to 18 m, where there is free air before and below it, room to stand behind it, and somewhere to throw the line from.
// A district adds some or takes some away in its own file, src/districts/<id>/hooks.ts.
import places from '../../../pages/city/places.json';
import { builtCity, type Packed } from '../../page/city-file';
import { hookOf, rowOf, type Hook, type Row } from '../hooks';
import { EVERY, type Box } from './district';
import { hollowed } from './cuts-now';
import { undress } from './undress';

export interface Block { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { x: number; y: number; z: number; w: number } }
/** m: between two irons; the ring over the edge and out from it; where he lands behind it; free air under the ring; his line; how wide and high he is */
export const RULE = { every: 15, apart: 9, over: 1.35, out: 0.3, behind: [1.05, 0.75], under: 5, line: 14.2, near: 3.5, wide: 0.38, high: 1.85, eye: 1.5, least: 2 } as const;
const CELL = 8;

/** the solid boxes by where they are, so that asking about one spot asks only those near it */
export class Solids {
  private readonly cells = new Map<string, Block[]>(); private readonly turn = new Map<Block, readonly [cos: number, sin: number]>();
  constructor(all: readonly Block[]) {
    for (const b of all) {
      const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, c = Math.cos(yaw), s = Math.sin(yaw), rx = Math.abs(b.hx * c) + Math.abs(b.hz * s), rz = Math.abs(b.hx * s) + Math.abs(b.hz * c); this.turn.set(b, [c, s]);
      for (let i = Math.floor((b.x - rx - 0.5) / CELL); i <= Math.floor((b.x + rx + 0.5) / CELL); i++) for (let k = Math.floor((b.z - rz - 0.5) / CELL); k <= Math.floor((b.z + rz + 0.5) / CELL); k++) { const id = `${i},${k}`, l = this.cells.get(id); if (l) l.push(b); else this.cells.set(id, [b]); }
    }
  }
  way(b: Block): readonly [number, number] { return this.turn.get(b)!; }
  /** somebody or something so wide, from y0 to y1, touches a solid here */
  full(x: number, z: number, y0: number, y1: number, r: number): boolean {
    for (const b of this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
      if (b.y + b.hy <= y0 || b.y - b.hy >= y1) continue; const [c, s] = this.turn.get(b)!, dx = x - b.x, dz = z - b.z;
      if (Math.abs(dx * c - dz * s) < b.hx + r && Math.abs(dx * s + dz * c) < b.hz + r) return true;
    }
    return false;
  }
  /** the highest floor not above y and not further below it than `deep`; null: none */
  floor(x: number, z: number, y: number, deep: number): number | null {
    let top = -Infinity; for (const b of this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
      const t = b.y + b.hy; if (t > y + 0.01 || t <= top || t < y - deep) continue; const [c, s] = this.turn.get(b)!, dx = x - b.x, dz = z - b.z; if (Math.abs(dx * c - dz * s) < b.hx && Math.abs(dx * s + dz * c) < b.hz) top = t;
    }
    return top > -Infinity ? top : null;
  }
  clear(a: readonly [number, number, number], b: readonly [number, number, number]): boolean { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.3); for (let i = 1; i < n; i++) { const t = i / n, y = a[1] + (b[1] - a[1]) * t; if (this.full(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, y - 0.05, y + 0.05, 0.05)) return false; } return true; }
}

const within = (x: number, y: number, z: number, boxes: readonly Box[]): boolean => boxes.some(({ min, max }) => x >= min.x && x <= max.x && y >= min.y && y <= max.y && z >= min.z && z <= max.z);
/** an iron on this side of that solid, so far along it; null if it is no good there */
function iron(all: Solids, b: Block, side: number, along: number): Omit<Hook, 'id'> | null {
  const { over, out, behind, under, wide, high, line, near, eye } = RULE, [c, s] = all.way(b), top = b.y + b.hy, half = side % 2 ? b.hz : b.hx, sign = side < 2 ? 1 : -1;
  // (local to the world: the way out of the wall, and the way along it)
  const ox = side % 2 ? s * sign : c * sign, oz = side % 2 ? c * sign : -s * sign, ax = side % 2 ? c : s, az = side % 2 ? -s : c, ex = b.x + ox * half + ax * along, ez = b.z + oz * half + az * along, x = ex + ox * out, z = ez + oz * out, y = top + over;
  if (all.full(x, z, top - under, y + 0.4, 0.22) || all.full(x + ox * 1.1, z + oz * 1.1, top - under, y + 0.4, 0.5)) return null;
  const back = behind.find((d) => { const lx = ex - ox * d, lz = ez - oz * d, f = all.floor(lx, lz, top + 0.05, 0.3); return f !== null && Math.abs(f - top) < 0.06 && !all.full(lx, lz, top + 0.08, top + high, wide) && all.clear([x, y + 0.3, z], [lx, top + 1.3, lz]); }); if (back === undefined) return null;
  // somewhere to throw from: before the wall, lower down
  let from = 0; for (const d of [3, 5, 7, 9, 11]) for (const q of [-6, -3, 0, 3, 6]) {
    const px = ex + ox * d + ax * q, pz = ez + oz * d + az * q; if (from > 2) break; const f = all.floor(px, pz, top - 2, line); if (f === null || all.full(px, pz, f + 0.08, f + high, wide)) continue;
    const e = [px, f + eye, pz] as const, r = Math.hypot(e[0] - x, e[1] - y, e[2] - z); if (r <= line && r >= near && all.clear(e, [x, y, z])) from++;
  }
  if (from < 3) return null; const n = (v: number): number => Math.round(v * 100) / 100; return { at: [n(x), n(y), n(z)], turn: Math.round(Math.atan2(-ox, -oz) * 180 / Math.PI), floor: n(top), in: n(back + out) };
}
/** all of them inside these boxes, the largest tops first, none too near to another at about its height */
export function findHooks(blocks: readonly Block[], boxes: readonly Box[], more: readonly Block[] = [], /** there already */ had: readonly Hook[] = []): Hook[] {
  const all = new Solids([...blocks, ...more]), out: Hook[] = [], { every, apart, least } = RULE, tops = blocks.filter((b) => Math.min(b.hx, b.hz) * 2 >= least && within(b.x, Math.min(b.y + b.hy, 1e4), b.z, boxes) && (!b.rot || Math.hypot(b.rot.x, b.rot.z) < 0.01)).sort((a, b) => b.hx * b.hz - a.hx * a.hz || a.x - b.x || a.z - b.z || a.y - b.y);
  for (const b of tops) for (let side = 0; side < 4; side++) {
    const long = 2 * (side % 2 ? b.hx : b.hz), n = Math.max(1, Math.round(long / every)); if (long < 1.6) continue;
    for (let i = 0; i < n; i++) { const mid = ((i + 0.5) / n - 0.5) * long; for (const shift of [0, 1.5, -1.5, 3, -3]) {
      const q = mid + shift; if (Math.abs(q) > long / 2 - 0.7) continue; const h = iron(all, b, side, q); if (!h || !within(h.at[0], h.floor, h.at[2], boxes) || !within(h.at[0] + Math.sin(h.turn * Math.PI / 180) * h.in!, h.floor + 0.1, h.at[2] + Math.cos(h.turn * Math.PI / 180) * h.in!, boxes)) continue;
      if (![...had, ...out].some((o) => Math.hypot(o.at[0] - h.at[0], (o.at[1] - h.at[1]) * 2.2, o.at[2] - h.at[2]) < apart)) out.push({ id: `${out.length}`, ...h }); break;
    } }
  }
  return out;
}
/** those of every district that has a card, only where he may walk there */
export function bakeHooks(file: Packed): { rows: Row[]; each: Record<string, number> } {
  undress(file, EVERY); const solids = hollowed(builtCity(file, places).geo.solids), rows: Row[] = [], each: Record<string, number> = {};
  for (const { id, walk, box } of EVERY) { const found = findHooks(solids, walk ?? [box], [], rows.map(hookOf)); each[id] = found.length; rows.push(...found.map(rowOf)); }
  return { rows, each };
}
