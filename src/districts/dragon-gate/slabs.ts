// Which of the square's slabs have a colour of their own: the deck is cool slate; a way of paler, trodden ones, 3 m wide between two lines of brass, leads from the gate and from the
// travel stop past the stone lotus to the tea house and on along the opening; and a few in terracotta lie about. Each of those is one slab of the scan, from joint to joint; the way is cut out of them.
import type { Lamp } from '../../look/parts/shape';
import { DECK, isHole } from './plan';

/** the scan `paving-slabs` repeats every 3 m, in three rows. For each: where it begins and ends in the picture, and where its slabs do (m; the last one runs on into the next repeat) */
const REPEAT = 3, ROWS = [{ from: .03, to: 1.035, joints: [.207, 1.328, 2.11, 3.207] }, { from: 1.035, to: 2.031, joints: [.258, 1.195, 2.18, 3.258] }, { from: 2.031, to: 3.03, joints: [.02, 1.016, 1.887, 3.02] }] as const;
/** where people have walked for fifty years */
const WAYS = [[[13, 83.4], [1.6, 89], [-5, 94.4], [-11.4, 99.6], [-11.5, 127]], [[-9.2, 82.8], [-7.6, 88], [-5.59, 92.95]]] as const, HALF = 1.5, BRASS = .035;
/** Worn slabs where the last rain still stands, each before something that shines in it: the tea house, the pharmacy's neon, the clock and the tree, the lanterns by the opening. Nobody fights on the square */
export const LEFTOVER = [[-4.7, 89.2, 1.5], [-1.9, 85.7, 1.3], [1.9, 91, 1.5], [6.4, 96.8, 1.4], [-9.2, 90, 1.3]] as const;
/** The lamps whose light lies in the damp paving as long coloured lines: those before the deck's north half, the coloured ones first, no two within 2.5 m */
export function shines(lamps: readonly Lamp[], most = 16): (Lamp & { wide: number })[] {
  const colour = (l: Lamp): number => { const [r, g, b] = l.colour; return (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b); }, out: Lamp[] = [];
  const all = lamps.filter((l) => l.kind !== 'room' && l.at[1] > 251.6 && l.at[1] < 256 && l.at[0] > -18.6 && l.at[0] < 14 && l.at[2] > 85 && l.at[2] < 105 && l.power >= 20).sort((a, b) => colour(b) * Math.sqrt(b.power) - colour(a) * Math.sqrt(a.power));
  for (const l of all) if (out.length < most && out.every((q) => Math.hypot(q.at[0] - l.at[0], q.at[2] - l.at[2]) > 2.5)) out.push(l);
  return out.map((l) => ({ ...l, /* (their full strength lay over the slabs' own colours) */ power: l.power * .6, wide: l.kind === 'sign' ? .7 : .25 }));
}
type P2 = readonly [x: number, z: number];
/** The way in pieces of about 3 m, mitred at its bends: its two sides from one end of a piece to the other, and the same for the brass on both edges */
export function wayPieces(): { of: 'way' | 'brass'; at: readonly [P2, P2, P2, P2] }[] {
  const out: { of: 'way' | 'brass'; at: readonly [P2, P2, P2, P2] }[] = [];
  for (const way of WAYS) {
    const dir = way.slice(1).map(([x, z], i): P2 => { const [a, b] = way[i]!, l = Math.hypot(x - a, z - b); return [(x - a) / l, (z - b) / l]; });
    /** the point `off` metres beside bend `i` */ const side = (i: number, off: number): P2 => { const a = dir[Math.max(0, i - 1)]!, b = dir[Math.min(dir.length - 1, i)]!, n: P2 = [-(a[1] + b[1]), a[0] + b[0]], l = Math.hypot(...n), k = off / ((n[0] * -b[1] + n[1] * b[0]) / l); return [way[i]![0] + n[0] / l * k, way[i]![1] + n[1] / l * k]; };
    for (let i = 0; i < dir.length; i++) { const n = Math.max(1, Math.round(Math.hypot(way[i + 1]![0] - way[i]![0], way[i + 1]![1] - way[i]![1]) / 3)), on = (off: number, t: number): P2 => { const a = side(i, off), b = side(i + 1, off); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
      for (let k = 0; k < n; k++) for (const [of, lo, hi] of [['way', -HALF, HALF], ['brass', -HALF - BRASS, -HALF], ['brass', HALF, HALF + BRASS]] as const) out.push({ of, at: [on(lo, k / n), on(hi, k / n), on(hi, (k + 1) / n), on(lo, (k + 1) / n)] }); }
  }
  return out;
}
/** a slab in terracotta */
export interface Slab { x0: number; x1: number; z0: number; z1: number; /** 0 to 1: a little darker or lighter than its neighbours */ tone: number }

function fromWay(x: number, z: number): number {
  let best = Infinity;
  for (const way of WAYS) for (let i = 0; i + 1 < way.length; i++) { const [ax, az] = way[i]!, [bx, bz] = way[i + 1]!, dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
  return best;
}
const dice = (a: number, b: number): number => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** The picture lies on the deck with its left to the west and its top to the south: its height runs against z */
export function slabs(): Slab[] {
  const out: Slab[] = [], [X0, X1, Z0, Z1] = DECK;
  for (let up = Math.floor(-Z1 / REPEAT) - 1; up <= Math.ceil(-Z0 / REPEAT); up++) for (const { from, to, joints } of ROWS) for (let k = Math.floor(X0 / REPEAT) - 1; k <= Math.ceil(X1 / REPEAT); k++) for (let i = 0; i < 3; i++) {
    const x0 = k * REPEAT + joints[i]!, x1 = k * REPEAT + joints[i + 1]!, z1 = -(up * REPEAT + from), z0 = -(up * REPEAT + to), x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    if (x0 < X0 || x1 > X1 || z0 < Z0 || z1 > Z1 || [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].some(([a, c]) => isHole(a!, c!))) continue;
    const way = fromWay(x, z), tone = dice(x, z); if (way > HALF + 1.4 && way < 14 && dice(x + 7, z - 3) < .035) out.push({ x0, x1, z0, z1, tone });
  }
  return out;
}
