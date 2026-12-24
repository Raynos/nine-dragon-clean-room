// The bells: glass ones on poles over the way and on masts like trees, a row of brass ones, and the great one in its frame. A strip of paper hangs from each glass bell, and the wind pulls at that.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dyed, plain, turned, type RGB } from '../../look/things/make';
import type { Block } from '../../look/kit/block';
import { ARCH, BELL, OVEN, POLES, ROW, TREES, WALL, Y } from './where';

const CANE: Paint = { scan: 'wood-planks', tint: [1.1, 1, .5], wet: .1, grime: .3 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.9, 1.2, .9], wet: .1, grime: .3 }, CORD = dyed([.3, .24, .16]), RED: Paint = { scan: 'wood-dark', tint: [3.4, .7, .5], wet: .1, grime: .3 }, BRASS = plain([.62, .42, .16], { metal: 1, wet: .55 }), BRONZE = plain([.34, .27, .16], { metal: 1, wet: .4 }), GREEN = plain([.2, .36, .28], { metal: .6, wet: .3 });
const GLASS: readonly RGB[] = [[.35, .8, .78], [.95, .62, .24], [.9, .36, .4], [.45, .75, .36], [.5, .6, .95], [.9, .86, .74]];
const dice = (a: number, b: number): number => { const v = Math.sin(a * 91.7 + b * 251.3) * 43758.5453; return v - Math.floor(v); };

/** one glass bell on its cord, `long` m under its pole; `n` gives it colour and size, and how the wind has its strip */
function glass(s: Shape, x: number, y: number, z: number, long: number, n: number): void {
  const k = .95 + .6 * dice(n, 1), c = GLASS[n % GLASS.length]!, low = y - long - .16 * k, a = dice(n, 3) * Math.PI, dx = Math.cos(a) * .035 * k, dz = Math.sin(a) * .035 * k, blown = .05 + .07 * dice(n, 4); s.tube([[x, y, z], [x, y - long, z]], .004, CORD, 4);
  turned(s, [x, low, z], [[.088 * k, 0], [.106 * k, .045 * k], [.1 * k, .1 * k], [.062 * k, .15 * k], [0, .165 * k]], plain(c, { wet: 1, glow: .11 }), 10); turned(s, [x, low, z], [[.09 * k, -.004], [.093 * k, .008]], plain([.95, .95, .9], { wet: 1, glow: .1 }), 10);
  const a0: V3 = [x - dx + blown, low - .3 * k, z - dz], b0: V3 = [x + dx + blown, low - .3 * k, z + dz], b1: V3 = [x + dx, low - .06, z + dz], a1: V3 = [x - dx, low - .06, z - dz], paper = dyed(n % 3 ? [.82, .76, .6] : [.76, .2, .12]); s.quad(a0, b0, b1, a1, paper); s.quad(a1, b1, b0, a0, paper);
}
/** a pole over the way, from a cane to the pier's wall */
function pole(s: Shape, z: number, many: number, n: number): void {
  const x0 = 207.7, x1 = 213.3, y = Y + 3.5; /* (its other end lies in the pier's wall: the way there is narrow) */ s.tube([[x0, Y, z], [x0, y + .3, z]], .055, CANE, 7); s.tube([[x0 - .3, y, z], [(x0 + x1) / 2, y - .05, z], [x1 + .6, y, z]], .045, CANE, 7);
  for (let i = 0; i < many; i++) glass(s, x0 + .5 + (x1 - x0 - 1) * i / (many - 1), y - .04, z + .03, .12 + .34 * dice(n, i), n * 9 + i); if (n % 2 === 0) s.lamp({ at: [(x0 + x1) / 2, y - .9, z + .5], colour: n % 4 ? [1, .78, .5] : [.7, .95, 1], power: 17, reach: 7, kind: 'lamp' });
}
/** the yard wall in the north with its opening, and bells on a cane over that; and the red frame in the arch */
function gates(s: Shape): void {
  const [a, b] = WALL.open, stone: Paint = { scan: 'concrete-stained', tint: [.85, .8, .72], wet: .15, grime: .6 }, cap: Paint = { scan: 'roof-tiles', tint: [.6, .9, .8], wet: .4, grime: .4 };
  s.at([WALL.x, Y, WALL.z], WALL.turn, () => {
    for (const [from, to] of [[-WALL.half, a], [b, WALL.half]] as const) { s.box([from, 0, -.2], [to, 2.8, .2], stone, { bevel: .02 }); s.box([from - .1, 2.8, -.42], [to + .1, 2.98, .42], cap, { bevel: .05 }); }
    for (const x of [a + .1, b - .1]) s.tube([[x, 0, 0], [x, 3.5, 0]], .08, RED, 8); s.tube([[a - .4, 3.4, 0], [b + .4, 3.4, 0]], .06, CANE, 7); for (let i = 0; i < 7; i++) glass(s, a + .4 + (b - a - .8) * i / 6, 3.36, 0, .12 + .2 * dice(77, i), 700 + i); s.lamp({ at: [(a + b) / 2, 2.7, .6], colour: [1, .8, .55], power: 18, reach: 8, kind: 'lamp' });
  });
  const z0 = ARCH.z0 - .06, z1 = ARCH.z1 + .06; for (const [x0, x1] of [[ARCH.x0, ARCH.x0 + .1], [ARCH.x1 - .1, ARCH.x1]] as const) s.box([x0, Y, z0], [x1, Y + ARCH.high, z1], RED, { bevel: .01 }); s.box([ARCH.x0 - .15, Y + ARCH.high - .14, z0 - .04], [ARCH.x1 + .15, Y + ARCH.high + .06, z1 + .04], RED, { bevel: .01 });
}
/** a mast with three wheels of canes, each smaller than the one below, and bells on all of them */
function tree(s: Shape, high: number, n: number): void {
  s.tube([[0, 0, 0], [0, high, 0]], .07, CANE, 8); turned(s, [0, 0, 0], [[.34, 0], [.34, .1], [.12, .16], [.1, .3], [0, .31]], { scan: 'concrete-stained', tint: [.8, .75, .7], grime: .5 }, 12);
  [[1.45, high - 1.7, 5], [1.05, high - .95, 4], [.6, high - .3, 3]].forEach(([r, y, spokes], w) => { for (let i = 0; i < spokes!; i++) { const a = i / spokes! * Math.PI + w * .4, x = Math.cos(a) * r!, z = Math.sin(a) * r!; s.tube([[-x, y!, -z], [x, y!, z]], .02, CANE, 5); for (const e of [-1, 1]) { glass(s, x * e, y!, z * e, .1 + .2 * dice(n + w, i), n * 40 + w * 11 + i * 2 + e); } } });
  s.lamp({ at: [0, high - 1.9, .5], colour: [1, .82, .6], power: 20, reach: 7.5, kind: 'lamp' });
}
/** the great bell, as wide as a man is tall, in a red frame under a little roof */
function great(s: Shape): void {
  for (const x of [-1.75, 1.75]) for (const z of [-.7, .7]) { s.tube([[x, 0, z * 1.25], [x * .93, 4.3, z * .8]], .13, RED, 9); s.box([x - .24, 0, z * 1.25 - .24], [x + .24, .16, z * 1.25 + .24], { scan: 'concrete-cast', tint: [.9, .85, .8], grime: .4 }, { bevel: .03 }); }
  for (const z of [-.56, .56]) s.box([-2.1, 4.14, z - .09], [2.1, 4.36, z + .09], RED, { bevel: .02 }); for (const x of [-1.64, 1.64]) for (const y of [1.0, 3.5]) s.box([x - .05, y, -.8], [x + .05, y + .14, .8], RED, { bevel: .01 }); s.box([-1.9, 4.36, -.13], [1.9, 4.62, .13], WOOD, { bevel: .02 });
  const tile: Paint = { scan: 'roof-tiles', tint: [.6, .9, .8], wet: .4, grime: .4 }; for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const y = (k: number): number => 5.5 - .9 * (k / 6) ** .75, z = (k: number): number => e * 1.55 * k / 6, l = (k: number): number => 2.2 + .5 * k / 6; const a: V3 = [-l(i), y(i), z(i)], b: V3 = [l(i), y(i), z(i)], c: V3 = [l(i + 1), y(i + 1), z(i + 1)], d: V3 = [-l(i + 1), y(i + 1), z(i + 1)]; if (e > 0) { s.quad(d, c, b, a, tile); s.quad(a, b, c, d, WOOD); } else { s.quad(a, b, c, d, tile); s.quad(d, c, b, a, WOOD); } } s.tube([[-2.3, 5.54, 0], [2.3, 5.54, 0]], .09, GREEN, 8, true);
  turned(s, [0, 1.15, 0], [[.8, 0], [.93, .02], [.95, .12], [.88, .3], [.84, .34], [.8, .9], [.78, 1.3], [.72, 1.72], [.55, 2.06], [.3, 2.22], [0, 2.26]], BRONZE, 28); turned(s, [0, 1.15, 0], [[0, 1.9], [.5, 1.8], [.72, 1.2], [.8, 0]], plain([.08, .07, .05]), 20); for (const y of [.42, 1.0, 1.62]) turned(s, [0, 1.15 + y, 0], [[.79, -.03], [.87 - y * .04, 0], [.79, .03]], GREEN, 28);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, d = .795 - r * .01; turned(s, [Math.cos(a) * d, 2.32 + r * .14, Math.sin(a) * d], [[.035, -.03], [.035, .02], [0, .045]], GREEN, 6); } s.tube([[-.12, 3.36, 0], [-.12, 3.66, 0], [.12, 3.66, 0], [.12, 3.36, 0]], .06, BRONZE, 7); s.tube([[0, 3.6, 0], [0, 4.4, 0]], .05, plain([.2, .18, .16], { metal: 1 }), 7);
  // the beam that strikes it, on two ropes
  s.tube([[0, 2.05, 1.05], [0, 2.05, 2.75]], .1, WOOD, 10, true); s.tube([[0, 2.14, 1.4], [0, 4.2, .62]], .014, CORD, 5); s.tube([[0, 2.14, 2.4], [0, 4.55, 1.35]], .014, CORD, 5); s.lamp({ at: [0, 3.2, 2.3], colour: [1, .8, .55], power: 34, reach: 10, kind: 'lamp' }); s.lamp({ at: [0, 1, 0], colour: [1, .66, .34], power: 12, reach: 5, kind: 'lamp' });
}
/** the glass maker's oven with its red mouth, a pipe with a drop of glass on it, and a board of bells that cool */
function oven(s: Shape): void {
  const brick: Paint = { scan: 'tile-brown', tint: [.9, .7, .6], wet: .1, grime: .6 }; turned(s, [0, 0, 0], [[.72, 0], [.74, .5], [.7, 1], [.5, 1.35], [.2, 1.5], [.17, 2.7], [.2, 2.76], [0, 2.77]], brick, 14); s.box([-.24, .62, .52], [.24, 1.02, .74], plain([1, .42, .1], { glow: .5 }), { bevel: .05 }); s.box([-.36, .54, .5], [.36, .62, .86], { scan: 'metal-flaking', tint: [.5, .45, .42], grime: .6 }); s.lamp({ at: [0, .95, 1.3], colour: [1, .5, .18], power: 26, reach: 7, kind: 'lamp' });
  s.tube([[.2, .86, .7], [1.1, 1.05, 1.5]], .016, plain([.4, .4, .4], { metal: 1 }), 6); s.box([1.2, .8, -.2], [3, .86, .4], { scan: 'wood-planks', tint: [1.2, .95, .7], grime: .5 }); for (const x of [1.3, 2.9]) for (const z of [-.12, .32]) s.box([x - .03, 0, z - .03], [x + .03, .8, z + .03], WOOD);
  for (let i = 0; i < 10; i++) { const c = GLASS[(i * 5) % 6]!; turned(s, [1.36 + (i % 5) * .36, .865, -.04 + (i > 4 ? .28 : 0)], [[.09, 0], [.108, .045], [.1, .1], [.06, .15], [0, .165]], plain(c, { wet: 1, glow: .09 }), 10); }
}
export function bells(b: Block): void {
  const s = b.walls; gates(s); POLES.forEach(([z, many], i) => { pole(s, z, many, i); }); TREES.forEach(([x, z, high], i) => { s.at([x, Y + .02, z], i * 25, () => { tree(s, high, i + 3); }); }); s.at([BELL.x, Y + .02, BELL.z], BELL.turn + 180, () => { great(s); }); s.at([OVEN.x, Y + .02, OVEN.z], 0, () => { oven(s); });
  // the bar for the row of brass bells: what hangs on it is drawn by the round itself (src/life/rivets-look.ts)
  const { x0, x1, z, y } = ROW; for (const x of [x0 - .5, (x0 + x1) / 2, x1 + .5]) { s.tube([[x, Y, z - .35], [x, Y + y + .42, z], [x, Y, z + .35]], .035, CANE, 6); } s.tube([[x0 - .7, Y + y + .34, z], [x1 + .7, Y + y + .34, z]], .04, CANE, 7, true); for (let i = 0; i < 11; i++) { const x = x0 + (x1 - x0) * i / 10; s.tube([[x, Y + y + .34, z], [x, Y + y + .09, z]], .005, CORD, 4); } s.lamp({ at: [(x0 + x1) / 2, Y + 2.6, z + 1.2], colour: [1, .8, .52], power: 26, reach: 9, kind: 'lamp' });
  // a rack of finished brass bells beside the stall
  s.at([213, Y + .02, -147.4], -90, () => { for (const x of [-.8, .8]) s.tube([[x, 0, 0], [x, 1.9, 0]], .03, CANE, 6); for (const [k, y2] of [.8, 1.3, 1.8].entries()) { s.tube([[-.9, y2, 0], [.9, y2, 0]], .02, CANE, 5); for (let i = 0; i < 6; i++) turned(s, [-.68 + i * .27, y2 - .26, 0], [[.07, 0], [.075, .02], [.055, .1], [.04, .15], [0, .17]], (i + k) % 4 ? BRASS : GREEN, 9); } });
}
