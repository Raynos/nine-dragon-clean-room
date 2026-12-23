// Which of the square's slabs have a colour of their own: the deck is cool slate; a way of paler, trodden ones, about 4 m wide, leads from the gate and from the
// travel stop past the stone lotus to the tea house and on along the opening; and a few in terracotta lie about. Each is one slab of the scan, from joint to joint.
import type { Puddle } from '../../look/water';
import { DECK, isHole } from './plan';

/** the scan `paving-slabs` repeats every 3 m, in three rows. For each: where it begins and ends in the picture, and where its slabs do (m; the last one runs on into the next repeat) */
const REPEAT = 3, ROWS = [{ from: .03, to: 1.035, joints: [.207, 1.328, 2.11, 3.207] }, { from: 1.035, to: 2.031, joints: [.258, 1.195, 2.18, 3.258] }, { from: 2.031, to: 3.03, joints: [.02, 1.016, 1.887, 3.02] }] as const;
/** where people have walked for fifty years */
const WAYS = [[[13, 83.4], [1.6, 89], [-5, 94.4], [-11.4, 99.6], [-11.5, 127]], [[-9.2, 82.8], [-7.6, 88], [-5, 94.4]]] as const, HALF = 2.1;
/** where last night's rain still stands: before the lit shops and stalls, so that their light lies in it, and none where people fight (RING) */
export const PUDDLES: readonly Puddle[] = [[-7.3, 91.4, 1.25, .75, 25], [-13.4, 88.7, 1.4, .7, 5], [-4.4, 99.2, 1.1, .6, 160], [3.4, 90.6, 1.0, .65, 40], [-4.6, 87.4, .95, .5, 110], [5.6, 98.9, 1.2, .6, 75], [-12.1, 104.6, 1.1, .6, 88], [14.2, 109.4, 1.2, .65, 95], [-2.2, 127.8, 1.5, .8, 10], [12.6, 88.2, 1.0, .55, 60]];
export type SlabKind = 'way' | 'clay';
export interface Slab { x0: number; x1: number; z0: number; z1: number; kind: SlabKind; /** 0 to 1: a little darker or lighter than its neighbours */ tone: number }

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
    const way = fromWay(x, z), tone = dice(x, z); if (way < HALF + dice(z, x) * .35) out.push({ x0, x1, z0, z1, kind: 'way', tone }); else if (way < 14 && dice(x + 7, z - 3) < .05) out.push({ x0, x1, z0, z1, kind: 'clay', tone });
  }
  return out;
}
