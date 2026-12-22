// Where a sheet lies in the city: its plan's corner, its floor, and which piece of the building each of its places belongs to.
import type { Graph } from '../../fall/graph';
import type { Building, Plan } from '../plan';
import type { Sheet } from './sheet';

export interface Laid {
  sheet: Sheet; b: Building; /** metres: along x and z, a letter along each, and a storey */ w: number; d: number; tx: number; tz: number; high: number; /** the height of its lowest floor */ y0: number;
  nx: number; nz: number; rows: string[][][]; /** its pieces, as [storey over the lowest][bay k][bay i] */ pieces: number[][][];
  /** a place on the plan, in the world. In a ring the plan bends with it, and `grow` is how much wider things get outward */ put: (x: number, z: number) => { x: number; z: number; yaw: number; grow: number };
}
/** the letter at a place on the plan. Outside it: '' */
export const at = (l: Laid, x: number, z: number, floor: number): string => l.rows[floor]?.[Math.floor(z / l.tz)]?.[Math.floor(x / l.tx)] ?? '';
/** the piece a place on the plan belongs to */
export function pieceAt(l: Laid, x: number, z: number, floor: number): number { const p = l.pieces[Math.max(0, Math.min(l.pieces.length - 1, floor))], k = Math.max(0, Math.min(p.length - 1, Math.floor(z / l.d * p.length))), i = Math.max(0, Math.min(p[k].length - 1, Math.floor(x / l.w * p[k].length))); return p[k][i]; }

/** pieces by name: '<building>/<storey>/<i>,<k>' */
export const names = (g: Graph): Map<string, number> => new Map(g.pieces.map((p, n) => [p.id, n]));
export function lay(s: Sheet, plan: Plan, g: Graph, find: Map<string, number>): Laid | string {
  const b = plan.buildings.find((q) => q.id === s.in), [i0, k0, i1, k1] = s.bays; if (!b) return `is in ${s.in}, which is not there`;
  if (!(i1 > i0 && k1 > k0 && s.plan.length && Number.isInteger(s.storey))) return 'has no bays';
  const pieces: number[][][] = []; for (let f = 0; f < s.plan.length; f++) { const l: number[][] = []; for (let k = k0; k < k1; k++) { const r: number[] = []; for (let i = i0; i < i1; i++) { const n = find.get(`${s.in}/${s.storey + f}/${i},${k}`); if (n === undefined) return `bay ${i},${k} of storey ${s.storey + f} is not in ${s.in}`; r.push(n); } l.push(r); } pieces.push(l); }
  const p = g.pieces[pieces[0][0][0]], bays = [i1 - i0, k1 - k0], d = bays[1] * 2 * p.hz, rows = s.plan.map((t) => t.split('\n').map((q) => [...q])), nz = rows[0].length, nx = rows[0][0].length;
  if (rows.some((r) => r.length !== nz || r.some((q) => q.length !== nx))) return 'the lines of its plans are not all as long';
  if (rows.some((r) => r.some((q) => q.some((c) => /[^A-Za-z#.]/.test(c))))) return 'its plan has a sign in it that means nothing';
  let w = bays[0] * 2 * p.hx, put: Laid['put'];
  if (b.ring) {
    const { mid, in: r0, around } = b.ring, turn = 2 * Math.PI / around, from = r0 + k0 * 2 * p.hz, rm = from + d / 2; w = bays[0] * turn * rm;
    put = (x, z) => { const a = -(i0 * turn + x / rm), r = from + z; return { x: mid[0] + r * Math.cos(a), z: mid[1] + r * Math.sin(a), yaw: Math.PI / 2 - a, grow: r / rm }; };
  } else { const c = Math.cos(p.yaw), q = Math.sin(p.yaw); put = (x, z) => { const u = x - p.hx, v = z - p.hz; return { x: p.x + u * c + v * q, z: p.z - u * q + v * c, yaw: p.yaw, grow: 1 }; }; }
  const tx = w / nx, tz = d / nz; if (tx < .85 || tx > 1.15 || tz < .85 || tz > 1.15) return `its plan is ${nx} by ${nz} letters for ${w.toFixed(1)} by ${d.toFixed(1)} m: a letter is about a metre`;
  return { sheet: s, b, w, d, tx, tz, high: 2 * p.hy, y0: p.y - p.hy, nx, nz, rows, pieces, put };
}
/** how high a street is beside a place, and how far off its middle line is */
export function streetAt(plan: Plan, g: Graph, id: string, x: number, z: number): { y: number; off: number; wide: number } | null {
  const s = plan.streets.find((q) => q.id === id); if (!s) return null; let off = Infinity, y = g.levels.get(id) ?? 0;
  for (let i = 0; i + 1 < s.line.length; i++) {
    const [ax, az, ay] = s.line[i], [bx, bz, by] = s.line[i + 1], l2 = (bx - ax) ** 2 + (bz - az) ** 2; if (!l2) continue; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2)), far = Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z);
    if (far < off) { off = far; if (s.on === 'ground') { const a = ay ?? plan.ground(ax, az), b = by ?? plan.ground(bx, bz); y = a + (b - a) * t; } }
  }
  return { y, off, wide: s.wide };
}
