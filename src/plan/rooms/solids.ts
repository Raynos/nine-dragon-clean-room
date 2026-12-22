// A sheet's floors, walls, stairs and furniture as solid boxes: for physics, for the route finder and for a grey picture. Each box
// is cut at the bays and keeps the number of its piece of the building, so what falls takes its walls and tables along.
import type { BoxCol } from '../../core/physics';
import { pieceAt, type Laid } from './lay';
import { things, way, type Way } from './sheet';
import { THINGS } from './things';

/** metres: a wall, the floor you stand on, the ceiling over you (with the floor over that: 0.25), and a step's rise */
export const WALL = .1, FLOOR = .1, CEILING = .15, RISE = .22;
export interface Solid extends BoxCol { piece: number; part: 'floor' | 'ceiling' | 'wall' | 'step' | 'thing'; name?: string }

export function roomSolids(l: Laid): Solid[] {
  const out: Solid[] = [], { sheet: s, nx, nz, tx, tz, high } = l, ways = s.doors.map(way).filter((w): w is Way => !!w), bx = l.w / l.pieces[0][0].length, bz = l.d / l.pieces[0].length;
  const put = (part: Solid['part'], x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, floor: number, name?: string): void => { if (x1 - x0 < .01 || z1 - z0 < .01 || y1 - y0 < .01) return; const x = (x0 + x1) / 2, z = (z0 + z1) / 2, p = l.put(x, z); out.push({ part, name, piece: pieceAt(l, x, z, floor), x: p.x, y: l.y0 + (y0 + y1) / 2, z: p.z, hx: (x1 - x0) / 2 * p.grow, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, ...(Math.abs(p.yaw) < 1e-9 ? {} : { rot: { x: 0, y: Math.sin(p.yaw / 2), z: 0, w: Math.cos(p.yaw / 2) } }) }); };
  /** the same, cut at the bays (and into metres in a ring, where the plan bends) */
  const cut = (lo: number, hi: number, bay: number): [number, number][] => { const r: [number, number][] = [], step = l.b.ring && bay === bx ? bx / Math.ceil(bx) : bay; for (let a = lo; a < hi - 1e-6;) { const b = Math.min(hi, (Math.floor(a / step + 1e-6) + 1) * step); r.push([a, b]); a = b; } return r; };
  const box = (part: Solid['part'], x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, f: number): void => { for (const [a, b] of cut(x0, x1, bx)) for (const [c, d] of cut(z0, z1, bz)) put(part, a, b, c, d, y0, y1, f); };
  /** letters that `is` says yes to, as few rectangles */
  const area = (is: (i: number, k: number) => boolean, each: (x0: number, x1: number, z0: number, z1: number) => void): void => {
    const open = new Map<string, number>(); for (let k = 0; k <= nz; k++) { const now = new Set<string>(); if (k < nz) for (let i = 0; i < nx;) { if (!is(i, k)) { i++; continue; } const a = i; while (i < nx && is(i, k)) i++; now.add(`${a},${i}`); } for (const [r, from] of open) if (!now.has(r)) { const [a, b] = r.split(',').map(Number); each(a * tx, b * tx, from * tz, k * tz); open.delete(r); } for (const r of now) if (!open.has(r)) open.set(r, k); }
  };
  for (let f = 0; f < l.rows.length; f++) {
    const y = f * high, top = y + high, letter = (i: number, k: number): string => l.rows[f][k]?.[i] ?? '';
    area((i, k) => letter(i, k) !== '.', (a, b, c, d) => box('floor', a, b, c, d, y - FLOOR, y, f)); area((i, k) => letter(i, k) === '#', (a, b, c, d) => box('wall', a, b, c, d, y, top - CEILING, f));
    area((i, k) => (l.rows[f + 1]?.[k]?.[i] ?? 'x') !== '.', (a, b, c, d) => box('ceiling', a, b, c, d, top - CEILING, top - FLOOR, f));
    // walls: along every line between two letters that differ, less the doors
    for (const ax of ['x', 'z'] as const) for (let n = 0, lines = ax === 'x' ? nx : nz, long = ax === 'x' ? nz : nx, t = ax === 'x' ? tx : tz, u = ax === 'x' ? tz : tx; n <= lines; n++) {
      const pair = (j: number): [string, string] => ax === 'x' ? [letter(n - 1, j), letter(n, j)] : [letter(j, n - 1), letter(j, n)], edge = n === 0 || n === lines;
      const wall = (j: number): boolean => { const [a, b] = pair(j); return a !== b && a !== '#' && b !== '#' && (edge || a !== '.' && b !== '.'); };
      const side = n === 0 ? [0, WALL] : n === lines ? [-WALL, 0] : [-WALL / 2, WALL / 2], line = n * t, wood = (lo: number, hi: number, y0: number, y1: number): void => ax === 'x' ? box('wall', line + side[0], line + side[1], lo, hi, y0, y1, f) : box('wall', lo, hi, line + side[0], line + side[1], y0, y1, f);
      for (let j = 0; j < long;) {
        if (!wall(j)) { j++; continue; } const from = j; while (j < long && wall(j)) j++; let lo = from * u; const hi = j * u;
        for (const w of ways.filter((q) => q.floor === f && q.ax === ax && Math.abs(q.line - line) < .3 && q.hi > lo && q.lo < hi).sort((a, b) => a.lo - b.lo)) { wood(lo, w.lo, y, top - CEILING); wood(Math.max(lo, w.lo), Math.min(hi, w.hi), y + w.high, top - CEILING); lo = Math.min(hi, w.hi); }
        wood(lo, hi, y, top - CEILING);
      }
    }
  }
  for (const q of s.flights ?? []) { const [ax, az] = q.from, [ex, ez] = q.to, y0 = q.up[0] * high, y1 = q.up[1] * high, n = Math.max(1, Math.ceil((y1 - y0) / RISE)), alongX = Math.abs(ex - ax) > Math.abs(ez - az); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, y = y0 + (y1 - y0) * b, h = q.wide / 2, f = Math.floor(q.up[0]); if (alongX) { const u = ax + (ex - ax) * a, v = ax + (ex - ax) * b; put('step', Math.min(u, v), Math.max(u, v), az - h, az + h, y - .2, y, f); } else { const u = az + (ez - az) * a, v = az + (ez - az) * b; put('step', ax - h, ax + h, Math.min(u, v), Math.max(u, v), y - .2, y, f); } } }
  for (const q of s.landings ?? []) put('step', q.box[0], q.box[2], q.box[1], q.box[3], q.up * high - .2, q.up * high, Math.floor(q.up));
  for (const t of things(s.things, THINGS).all) put('thing', t.x - t.hx, t.x + t.hx, t.z - t.hz, t.z + t.hz, t.floor * high, t.floor * high + t.high, t.floor, t.name);
  return out;
}
