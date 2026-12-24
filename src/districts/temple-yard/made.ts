// What only the brass yard has: boards over its crack, bells on a line above the way to the lift, the lift's landing, the gallows it hangs on, and below the bars round its foot.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape } from '../../look/parts/shape';
import { GOLD, RED, WARM } from '../quarter';
import { CAGE, CRACK, FOOT, GATE, HEAD, LOW, SILL, Y } from './where';

const IRON: Paint = { scan: 'metal-green', tint: [.3, .42, .38], wet: .7, grime: .7 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.8, .64, .46], wet: .4, grime: .6 }, BRASS: Paint = { scan: 'plaster-pink', tint: [1.35, .86, .26], wet: .9, grime: .25 };
/** m that the boards lie over the crack's sides, and over the ground */ const LAP = .4, UP = .05;
const at = (z: number): { west: number; east: number } => { const i = Math.max(1, CRACK.findIndex((c) => c[0] >= z)), a = CRACK[i - 1]!, b = CRACK[i]!, t = (z - a[0]) / (b[0] - a[0]); return { west: a[1] + (b[1] - a[1]) * t - LAP, east: a[2] + (b[2] - a[2]) * t + LAP }; };
/** the boards over it, each .6 m: from the lane's rim to the yard's */
const Z0 = CRACK[0]![0], Z1 = CRACK.at(-1)![0], N = Math.round((Z1 - Z0) / .6), SLICE = (Z1 - Z0) / N;
/** the bells: over the way from the lane to the lift, from post to post, and how high */ export const BELLS = [[-180, 82.6, -172.8, 91.6, 3.5], [-176.6, 75.6, -167.2, 78.4, 3.6]] as const;
/** the corners of the bars round the lift's foot, open to the east */ const F = GATE + .1, BARS = [[FOOT.x + GATE, FOOT.z - 1.04, FOOT.x + GATE, FOOT.z - F], [FOOT.x + GATE, FOOT.z - F, FOOT.x - F, FOOT.z - F], [FOOT.x - F, FOOT.z - F, FOOT.x - F, FOOT.z + F], [FOOT.x - F, FOOT.z + F, FOOT.x + GATE, FOOT.z + F], [FOOT.x + GATE, FOOT.z + F, FOOT.x + GATE, FOOT.z + 1.04]] as const;
/** the gallows' two feet, on the yard beside the landing */ const LEGS = [[-176.45, 90.35], [-173.15, 92.35]] as const, TOP = Y + CAGE.cable + 1;

function bell(s: Shape, x: number, y: number, z: number, big: number): void { s.tube([[x, y, z], [x, y - big * .5, z]], .008, IRON, 4); s.tube([[x, y - big * .5, z], [x, y - big * .8, z]], big * .28, BRASS, 8, true); s.tube([[x, y - big * .8, z], [x, y - big * 1.15, z]], big * .4, BRASS, 8, true); s.tube([[x, y - big * 1.15, z], [x, y - big * 1.24, z]], big * .5, GOLD, 8, true); }
export function more(b: Block): void {
  const s = b.walls;
  for (let i = 0; i < N; i++) { const z = Z0 + SLICE * (i + .5), { west, east } = at(z), k = ((i * 7) % 5 - 2) * .03; s.box([west + k, Y - .05, z - SLICE / 2 + .015], [east + k, Y + UP - (i % 3) * .008, z + SLICE / 2 - .015], BOARDS, { bevel: .008 }); }
  for (const [ax, az, bx, bz, up] of BELLS) { const n = Math.round(Math.hypot(bx - ax, bz - az) / .55), hang = (t: number): number => Y + up - Math.sin(t * Math.PI) * .45; s.tube(Array.from({ length: 9 }, (_, i) => [ax + (bx - ax) * i / 8, hang(i / 8), az + (bz - az) * i / 8] as [number, number, number]), .012, IRON, 4); for (let i = 1; i < n; i++) { const t = i / n; bell(s, ax + (bx - ax) * t, hang(t), az + (bz - az) * t, .2 + ((i * 5) % 4) * .06); } }
  // the landing: boards out to the lift, a rail on both sides
  const { x0, x1, z1, rim } = SILL; s.box([x0, Y - .1, rim[0] - .3], [x1, HEAD.y, z1], BOARDS, { bevel: .01 }); for (const x of [x0 + .1, x1 - .1]) s.tube([[x, Y - .1, z1 - .1], [x, Y - 2.2, rim[0] - .1]], .07, IRON, 6);
  for (const [x, z] of [[x0 + .05, rim[0]], [x1 - .05, rim[1]]] as const) { for (const y of [.55, 1.08]) s.tube([[x, Y + y, z], [x, Y + y, z1]], .03, RED, 6, true); for (const k of [z, z1]) s.tube([[x, Y - .1, k], [x, Y + 1.08, k]], .03, RED, 6); }
  // the gallows: a leg on each side of the landing, an arm from each out over the shaft, the beam with the wheel, and the two ropes the lift runs on
  const arms = [[HEAD.x - 1.1, HEAD.z + 1.9], [HEAD.x + 1.1, HEAD.z + 1.9]] as const;
  for (const [i, [x, z]] of LEGS.entries()) { s.tube([[x, Y - .1, z], [x, TOP, z]], .11, RED, 8, true); s.box([x - .2, Y - .02, z - .2], [x + .2, Y + .5, z + .2], GOLD, { bevel: .02 }); s.tube([[x, TOP, z], [arms[i]![0], TOP, arms[i]![1]]], .1, RED, 8, true); s.tube([[x, Y + 2.7, z], [x + (arms[i]![0] - x) * .45, TOP, z + (arms[i]![1] - z) * .45]], .06, IRON, 6); }
  s.tube([[LEGS[0][0], TOP, LEGS[0][1]], [LEGS[1][0], TOP, LEGS[1][1]]], .09, RED, 8, true); s.tube([[HEAD.x - 1.5, TOP, HEAD.z], [HEAD.x + 1.5, TOP, HEAD.z]], .1, RED, 8, true); s.tube([[HEAD.x - .09, TOP - .3, HEAD.z], [HEAD.x + .09, TOP - .3, HEAD.z]], .34, IRON, 14, true);
  for (const k of [-1, 1]) s.tube([[HEAD.x + k * .5, TOP, HEAD.z], [FOOT.x + k * .5, LOW, FOOT.z]], .018, IRON, 4); s.lamp({ at: [HEAD.x, Y + 3.2, rim[1] + .4], colour: WARM, power: 26, reach: 9, kind: 'lamp' });
  // below: bars round the foot, as high as the lift, and a lamp
  for (const [ax, az, bx, bz] of BARS) { for (const y of [.12, 1.1, 2.65]) s.tube([[ax, LOW + y, az], [bx, LOW + y, bz]], .035, RED, 6, true); const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / .36)); for (let i = 0; i <= n; i++) s.tube([[ax + (bx - ax) * i / n, LOW - .1, az + (bz - az) * i / n], [ax + (bx - ax) * i / n, LOW + 2.65, az + (bz - az) * i / n]], .016, IRON, 4); }
  s.lamp({ at: [FOOT.x + GATE + .5, LOW + 3.1, FOOT.z], colour: WARM, power: 26, reach: 10, kind: 'lamp' });
}
const flat = (x: number, y: number, z: number, hx: number, hy: number, hz: number, tone: 'floor' | 'wall' = 'wall'): Solid => ({ tone, x, y, z, hx, hy, hz });
export const also = (): Solid[] => [
  ...Array.from({ length: N }, (_, i) => { const z = Z0 + SLICE * (i + .5), { west, east } = at(z); return flat((west + east) / 2, Y + UP - .1, z, (east - west) / 2, .1, SLICE / 2 + .01, 'floor'); }),
  flat((SILL.x0 + SILL.x1) / 2, HEAD.y - .1, (SILL.rim[0] - .3 + SILL.z1) / 2, (SILL.x1 - SILL.x0) / 2, .1, (SILL.z1 - SILL.rim[0] + .3) / 2, 'floor'),
  // (as high as the lift's side: over them there is nothing but the shaft)
  ...([[SILL.x0 + .05, SILL.rim[0]], [SILL.x1 - .05, SILL.rim[1]]] as const).map(([x, z]) => flat(x, Y + 2, (z - .2 + SILL.z1) / 2, .05, 2, (SILL.z1 - z + .2) / 2)),
  ...LEGS.map(([x, z]) => flat(x, Y + 1.8, z, .16, 1.8, .16)), ...BARS.map(([ax, az, bx, bz]) => flat((ax + bx) / 2, LOW + 1.35, (az + bz) / 2, Math.max(.04, Math.abs(bx - ax) / 2), 1.35, Math.max(.04, Math.abs(bz - az) / 2))),
];
/** the gates of its two landings: their middle, half their size */
export const GATES = [{ x: FOOT.x + GATE, y: LOW + 1.35, z: FOOT.z, hx: .04, hy: 1.35, hz: 1.04 }, { x: HEAD.x, y: HEAD.y + 1.35, z: HEAD.z - GATE, hx: GATE + .1, hy: 1.35, hz: .04 }] as const;
