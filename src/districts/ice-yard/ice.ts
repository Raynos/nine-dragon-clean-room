// What is made of ice in the yard: the stacks, the carp that leaps out of them, the children's rink, three blocks with something frozen in them, and lanterns with a candle inside. Beside it the saw and the cold pipes.
import { lantern as paper } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dyed, plain, turned, type RGB } from '../../look/things/make';
import type { Block } from '../../look/kit/block';
import { CARP, LIGHTS, RINK, SAW, SHOWN, STACKS, Y } from './where';

const ICE = plain([.42, .66, .76], { wet: 1, glow: .02 }), DEEP = plain([.12, .3, .4], { wet: 1, glow: .02 }), PALE = plain([.62, .8, .86], { wet: .9, glow: .03 }), FROST = plain([.74, .82, .85], { wet: .3 });
const WOOD: Paint = { scan: 'wood-dark', tint: [1.7, 1.3, 1], wet: .3, grime: .4 }, BOARD: Paint = { scan: 'wood-planks', tint: [1.3, 1.05, .8], wet: .3, grime: .5 }, IRON: Paint = { scan: 'metal-flaking', tint: [.55, .6, .6], wet: .4, grime: .6 }, STEEL = plain([.5, .52, .54], { metal: 1, wet: .6 }), STRAW = dyed([.46, .36, .16]);
const dice = (a: number, b: number): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** one block, a little out of line, white where the saw went */
function block(s: Shape, x: number, y: number, z: number, wide: number, high: number, deep: number, n: number): void { const a = (dice(n, 1) - .5) * .05, b = (dice(n, 2) - .5) * .06; s.box([x + .012 + a, y, z + .012 + b], [x + wide - .012 + a, y + high - .012, z + deep - .012 + b], n % 4 === 1 ? PALE : n % 5 === 2 ? DEEP : ICE, { bevel: .03, top: FROST }); }
function stack(s: Shape, wide: number, high: number, deep: number, seed: number): void {
  s.box([-wide / 2 - .1, 0, -deep / 4 - .1], [wide / 2 + .1, .08, deep / 4 + .1], BOARD); const last = high - 1;
  for (let j = 0; j < high; j++) for (let k = 0; k < deep; k++) { const shift = j % 2 ? .5 : 0, n = wide - (shift ? 1 : 0); if (shift) for (const e of [0, 1]) block(s, -wide / 2 + e * (wide - .5), .08 + j * .5, -deep / 4 + k * .5, .5, .5, .5, seed + j * 7 + k * 3 + e); for (let i = 0; i < n; i++) if (j < last || dice(seed + i, k) > .35) block(s, -wide / 2 + shift + i, .08 + j * .5, -deep / 4 + k * .5, 1, .5, .5, seed + i * 5 + j * 11 + k * 17); }
  // sawdust and straw round its foot
  for (let i = 0; i < 9; i++) { const x = -wide / 2 + wide * i / 8, z = deep / 4 + .16 + .1 * dice(seed, i); s.quad([x - .3, .024 + i * .0004, z + .2], [x + .3, .024 + i * .0004, z + .14], [x + .24, .024 + i * .0004, z - .22], [x - .26, .024 + i * .0004, z - .2], STRAW); }
}
/** a leaf out of ice, seen from both sides */ const leaf = (s: Shape, a: V3, b: V3, c: V3, d: V3, paint: Paint): void => { s.quad(a, b, c, d, paint); s.quad(d, c, b, a, paint); };
/** the carp: a body of eleven rings along a leap, cut in flat faces, with fins, scales and two whiskers */
function carp(s: Shape): void {
  const line: readonly (readonly [x: number, y: number, h: number])[] = [[-1.15, .55, .1], [-1.12, .85, .15], [-1, 1.2, .25], [-.78, 1.52, .36], [-.46, 1.8, .45], [-.08, 1.98, .5], [.32, 2.03, .49], [.68, 1.94, .43], [.96, 1.78, .34], [1.18, 1.58, .22], [1.3, 1.44, .1]], M = 10;
  const ring = line.map(([x, y, h], i) => { const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as const; return Array.from({ length: M }, (_, j): V3 => { const t = j / M * Math.PI * 2; return [x + n[0] * Math.cos(t) * h, y + n[1] * Math.cos(t) * h, Math.sin(t) * h * .62]; }); });
  for (let i = 0; i + 1 < ring.length; i++) for (let j = 0; j < M; j++) { const k = (j + 1) % M, side = j % 5; s.quad(ring[i]![j]!, ring[i]![k]!, ring[i + 1]![k]!, ring[i + 1]![j]!, side === 0 || side === 4 ? PALE : (i + j) % 3 ? ICE : FROST); }
  leaf(s, [-1.15, .62, 0], [-1.62, .3, .12], [-1.98, .62, .2], [-1.3, .76, 0], PALE); leaf(s, [-1.15, .6, 0], [-1.22, .06, -.1], [-.7, -.02, -.2], [-1.02, .72, 0], PALE);
  for (let i = 3; i < 8; i++) { const [x, y, h] = line[i]!, [u, v, g] = line[i + 1]!; leaf(s, [x - .12, y + h * .95, 0], [u - .06, v + g * .95, 0], [u - .34, v + g + .26 - (i - 3) * .03, 0], [x - .42, y + h + .22, 0], i % 2 ? FROST : PALE); }
  for (const e of [-1, 1]) { leaf(s, [.66, 1.62, e * .22], [.44, 1.52, e * .24], [.02, 1.1, e * .72], [.42, 1.22, e * .66], PALE); leaf(s, [-.3, 1.42, e * .18], [-.5, 1.3, e * .18], [-.72, .98, e * .44], [-.42, 1.06, e * .42], FROST); s.tube([[1.22, 1.46, e * .08], [1.42, 1.32, e * .16], [1.5, 1.08, e * .18]], .018, FROST, 5); s.box([.98, 1.84, e * .2 - .03], [1.06, 1.92, e * .2 + .03], DEEP); }
  // the wave it leaps out of
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = .82 + .16 * dice(i, 5), h = .34 + .3 * dice(i, 6), x = -.4 + Math.cos(a) * r, z = Math.sin(a) * r * .7, u = a + .5; leaf(s, [x, 0, z], [-.4 + Math.cos(u) * r, 0, Math.sin(u) * r * .7], [-.4 + Math.cos(u) * r * 1.16, h * .9, Math.sin(u) * r * .84], [x * 1.12, h, z * 1.2], i % 2 ? PALE : FROST); }
}
/** a colour cut out of a flat thing: a fan of points round its middle */
function cut(s: Shape, z: number, points: readonly (readonly [number, number])[], c: RGB): void { const paint = dyed(c, { wet: .9 }), [mx, my] = points.reduce(([a, b], [x, y]) => [a + x / points.length, b + y / points.length], [0, 0]); for (let i = 0; i < points.length; i += 2) { const a = points[i]!, b = points[(i + 1) % points.length]!, d = points[(i + 2) % points.length]!; s.quad([mx, my, z], [a[0], a[1], z], [b[0], b[1], z], [d[0], d[1], z], paint); } }
const round = (x: number, y: number, r: number, wide = 1): (readonly [number, number])[] => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [x + Math.cos(a) * r * wide, y + Math.sin(a) * r] as const; });
function shown(s: Shape): void {
  s.box([-1.9, .72, -.32], [1.9, .8, .32], BOARD, { bevel: .01 }); for (const x of [-1.7, 0, 1.7]) for (const z of [-.24, .24]) s.box([x - .04, 0, z - .04], [x + .04, .72, z + .04], WOOD);
  for (const i of [-1, 0, 1]) s.at([i * 1.24, .8, 0], i * -4, () => { s.box([-.54, 0, -.2], [.54, .78, .14], DEEP, { bevel: .035, top: FROST }); s.box([-.54, 0, .14], [-.47, .78, .17], PALE); s.box([.47, 0, .14], [.54, .78, .17], PALE);
    if (i < 0) { cut(s, .155, round(.04, .4, .15, 1.9), [.86, .16, .05]); cut(s, .157, [[-.2, .4], [-.42, .56], [-.36, .4], [-.42, .24]], [.9, .3, .08]); cut(s, .159, round(.2, .44, .025), [.02, .02, .02]); cut(s, .158, round(-.02, .42, .06, 1.6), [.93, .86, .76]); }
    else if (i) { s.at([0, 0, 0], 0, () => { cut(s, .155, [[-.12, .12], [.12, .12], [.12, .42], [.05, .52], [.05, .64], [-.05, .64], [-.05, .52], [-.12, .42]], [.08, .34, .16]); cut(s, .158, [[-.05, .18], [.05, .18], [.05, .42], [-.05, .42]], [.86, .78, .58]); }); }
    else { for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; cut(s, .155 + (k % 2) * .001, round(Math.cos(a) * .17, .4 + Math.sin(a) * .17, .085), k % 2 ? [.92, .62, .1] : [.84, .46, .06]); } cut(s, .158, round(0, .4, .09), [.5, .2, .04]); } });
}
/** a small tower of ice with a candle in it */
function lantern(s: Shape): void {
  s.box([-.3, 0, -.3], [.3, .34, .3], ICE, { bevel: .03 }); s.box([-.17, .34, -.17], [.17, .8, .17], plain([1, .62, .28], { glow: .16 }), { bevel: .02 }); for (const x of [-.2, .2]) for (const z of [-.2, .2]) s.box([x - .04, .34, z - .04], [x + .04, .82, z + .04], PALE);
  s.box([-.36, .82, -.36], [.36, .92, .36], FROST, { bevel: .03 }); s.box([-.24, .92, -.24], [.24, 1.04, .24], ICE, { bevel: .03 }); s.box([-.09, 1.04, -.09], [.09, 1.24, .09], PALE, { bevel: .03 }); s.lamp({ at: [0, 1.35, 0], colour: [1, .66, .36], power: 11, reach: 6.5, kind: 'lamp' });
}
export function ice(b: Block): void {
  const s = b.walls; STACKS.forEach(([x, z, turn, wide, high, deep], i) => { s.at([x, Y, z], turn, () => { stack(s, wide, high, deep, i * 31 + 3); }); });
  // the carp stands on two steps of blocks, a lamp in the upper one
  s.at([CARP.x, Y, CARP.z], CARP.turn, () => { for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) block(s, -1.5 + i, 0, -1 + k * .5, 1, .4, .5, i * 3 + k); s.box([-1.1, .4, -.66], [1.1, .74, .66], PALE, { bevel: .04, top: FROST }); s.at([0, .74, 0], 0, () => { carp(s); }); for (const e of [-1, 1]) s.lamp({ at: [.1, 1.1, e * 1.5], colour: [.55, .84, 1], power: 24, reach: 8, kind: 'lamp' }); });
  // the rink: a skin of ice, white where they slide, planks round it
  const { x0, x1, z0, z1 } = RINK, up = Y + .034; s.quad([x0, up, z1], [x1, up, z1], [x1, up, z0], [x0, up, z0], plain([.3, .48, .56], { wet: 1, glow: .006 })); for (let i = 0; i < 9; i++) { const z = z0 + .5 + i * (z1 - z0 - 1) / 8, a = x0 + .4 + 2 * dice(i, 1), b2 = x1 - .4 - 2 * dice(i, 2), lean = .5 * (dice(i, 3) - .5); s.quad([a, up + .003, z + .035], [b2, up + .003, z + lean + .035], [b2, up + .003, z + lean], [a, up + .003, z], FROST); }
  for (const z of [z0, z1]) s.box([x0 - .1, Y + .02, z - .06], [x1 + .1, Y + .1, z + .06], BOARD); for (const x of [x0, x1]) s.box([x - .06, Y + .02, z0], [x + .06, Y + .1, z1], BOARD); s.lamp({ at: [(x0 + x1) / 2, Y + 3.4, (z0 + z1) / 2], colour: [.66, .88, 1], power: 22, reach: 8, kind: 'lamp' });
  // two horses, the block on them half sawn through, and the saw in the cut
  s.at([SAW.x, Y, SAW.z], SAW.turn, () => { for (const x of [-.5, .5]) { s.box([x - .05, .56, -.4], [x + .05, .64, .4], WOOD); for (const z of [-.34, .34]) s.tube([[x, .58, z * .8], [x, .02, z * 1.2]], .035, WOOD, 6); } s.box([-.95, .64, -.27], [.14, 1.14, .27], ICE, { bevel: .03, top: FROST }); s.box([.16, .64, -.27], [.95, 1.14, .27], PALE, { bevel: .03, top: FROST }); s.box([.142, .84, -.95], [.158, 1.06, .95], STEEL); for (const z of [-1, 1]) s.tube([[.15, .9, z], [.15, 1.24, z]], .02, WOOD, 6); for (let i = 0; i < 7; i++) s.quad([-.5 + .1 * i, .025 + i * .0004, .5], [.1 + .1 * i, .025 + i * .0004, .4], [.2 + .08 * i, .025 + i * .0004, -.5], [-.4 + .1 * i, .025 + i * .0004, -.4], FROST); });
  s.at([SHOWN.x, Y, SHOWN.z], SHOWN.turn, () => { shown(s); s.lamp({ at: [0, 2.1, 1.2], colour: [.8, .92, 1], power: 13, reach: 5, kind: 'lamp' }); });
  // the cold pipes on the house's wall, white with frost, and the tank they come from
  const wall = (z: number): number => 56.33 + .078 * (z - 121.35); for (let i = 0; i < 8; i++) s.tube([[wall(121.9), Y + .5 + i * .32, 121.9], [wall(129.8), Y + .5 + i * .32, 129.8]], .05, i % 3 === 1 ? PALE : FROST, 7); for (const z of [121.9, 129.8]) s.tube([[wall(z), Y + .2, z], [wall(z), Y + 3.1, z]], .07, IRON, 7); s.tube([[wall(121.9), Y + .6, 121.9], [55.9, Y + .6, 121.2], [55.7, Y + 1, 120.6]], .06, FROST, 7);
  s.at([55.6, Y, 120.5], 0, () => { turned(s, [0, 0, 0], [[.4, 0], [.44, .06], [.44, 1.5], [.3, 1.72], [.08, 1.8], [0, 1.8]], IRON, 14); turned(s, [0, .9, 0], [[.45, 0], [.46, .05], [.45, .1]], FROST, 14); });
  // a paper lantern over each stall, on an iron out of the wall
  for (const [wx, wz, lx, lz] of [[57.1, 107.4, 55.3, 107.6], [56.6, 111.5, 54.8, 111.7]] as const) { s.tube([[wx, Y + 2, wz], [(wx + lx) / 2, Y + 3, (wz + lz) / 2], [lx, Y + 3.1, lz]], .02, IRON, 5); s.at([lx, Y + 2.62, lz], 0, () => { paper(s, { size: .2, colour: [.9, .4, .12] }); }); s.lamp({ at: [lx - .1, Y + 2.36, lz], colour: [1, .7, .4], power: 22, reach: 8, kind: 'lamp' }); }
  for (const [x, z] of LIGHTS) s.at([x, Y + .02, z], (x * 7 + z * 3) % 40, () => { lantern(s); });
}
