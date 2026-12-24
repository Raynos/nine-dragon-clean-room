// What is strung in the kite yard: cane masts on the rim, lines from them to the houses with mended kites on them, and the net that hangs out over the gorge and takes what comes down too early. And the
// list of what is of paper, cane and string (../../look/catalogue/kite-roofs.ts): the menders' benches, racks, the stall, and every kite that hangs.
import type { Solid } from '../../core/place';
import { KITE_ROOFS, type KiteRoofsName } from '../../look/catalogue/kite-roofs';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dyed } from '../../look/things/make';
import { BRIDGE, LINES, MAST, MASTS, NET, OUT, PLATFORM, Y, span } from './where';

type Hung = readonly [name: KiteRoofsName, x: number, y: number, z: number, turn: number, /** it hangs, and is not solid; `flat`: on a wall */ hangs?: true | 'flat'];
const CANE: Paint = { scan: 'wood-planks', tint: [1.1, 1, .5], wet: .1, grime: .3 }, CORD = dyed([.42, .34, .2]), HEMP = dyed([.5, .4, .22]), RAGS = [dyed([.8, .16, .08]), dyed([.86, .6, .14]), dyed([.14, .5, .5])] as const;
const luck = (a: number, b: number): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const TIED = ['kite-swallow', 'kite-goldfish', 'kite-hawk', 'kite-butterfly', 'kite-bat', 'kite-eight'] as const, WIDE = KITE_ROOFS;
/** a point of a line, `k` of the way from its mast to the house: it hangs through by a twentieth of its length */
const line = (i: number, k: number): V3 => { const [m, x, z, up] = LINES[i]!, [ax, az] = MASTS[m]!, far = Math.hypot(x - ax, z - az); return [ax + (x - ax) * k, Y + MAST - .1 + (up - MAST) * k - 4 * k * (1 - k) * far * .05, az + (z - az) * k]; };
const kites = (): Hung[] => LINES.flatMap(([m, x, z], i): Hung[] => {
  const [ax, az] = MASTS[m]!, far = Math.hypot(x - ax, z - az), many = Math.floor((far - 2.4) / 2.05), turn = Math.atan2(-(z - az), x - ax) * 180 / Math.PI;
  return Array.from({ length: many }, (_, n): Hung => { const [px, py, pz] = line(i, (1.4 + n * 2.05 + luck(i, n) * .5) / far), name = i % 3 === 1 && n === Math.floor(many / 2) ? 'dragon-kite' : TIED[(i * 5 + n * 7) % TIED.length]!; return [name, px, py - WIDE[name].size[1] - .05, pz, turn + (luck(n, i) - .5) * 34 + (n % 2 ? 180 : 0), true]; });
});
/** what lies in the net: from -1 to 1 along it, and how far out of 1 */ const CAUGHT = [[-.7, .5], [-.36, .72], [.02, .46], [.3, .8], [.66, .55]] as const;
/** a point of the net: `u` along it, 0 to 1, `v` out over the gorge, 0 to 1 */
export const net = (u: number, v: number): V3 => { const z = NET.z0 + (NET.z1 - NET.z0) * u, i = u < .5 ? 0 : 1, k = u * 2 - i, [ax, az] = MASTS[i]!, [bx] = MASTS[i + 1]!; return [ax + (bx - ax) * k + (az + 0) * 0 - NET.out * v - .1, Y + .35 + 1.25 * v * v - .95 * Math.sin(Math.PI * k) * v * (1.15 - v) * 1.6 - .5 * Math.sin(Math.PI * v), z]; };
const along = (name: KiteRoofsName, s: number, q: number, turn: number): Hung => { const [x, z] = span(s, q); return [name, x, BRIDGE, z, turn]; };
/** the city's plain huts by the way, their fronts hung with kites that dry: middle, half its size, how it is turned; and on which front each one hangs, how far along it and how high over the ground */
const HUTS = [
  { x: 206.68, z: -17.56, hx: 2.19, hz: 1.58, a: 2.36, fronts: [[1, 0, [[-.85, 1.5, 0], [.8, 2.2, 3], [-.7, 3.3, 1]]], [0, -1, [[1.3, 1.6, 4], [-.2, 2.4, 2], [-1.4, 1.5, 5]]]] },
  { x: 198.65, z: -24.98, hx: 1.99, hz: 1.77, a: 2.34, fronts: [[0, 1, [[-1, 1.2, 3], [.8, 1.35, 1]]], [-1, 0, [[0, 1.25, 4]]]] },
  { x: 200.61, z: -19.73, hx: 1.78, hz: 1.9, a: 2.24, fronts: [[0, 1, [[-1, 1.05, 2], [.7, 1.2, 0]]], [-1, 0, [[.9, 1.1, 5], [-.8, 1.15, 3]]]] },
] as const;
const drying = (): Hung[] => HUTS.flatMap(({ x, z, hx, hz, a, fronts }) => fronts.flatMap(([i, k, all]) => {
  // (out of the front, and along it)
  const nx = i * Math.cos(a) + k * Math.sin(a), nz = -i * Math.sin(a) + k * Math.cos(a), far = Math.abs(i) * hx + Math.abs(k) * hz + .1;
  return all.map(([u, up, n]): Hung => [TIED[n]!, x + nx * far + nz * u, Y + up, z + nz * far - nx * u, Math.atan2(nx, nz) * 180 / Math.PI, 'flat']);
}));
export const THINGS: readonly Hung[] = [
  // the menders: benches in a row under the lines, and what they need
  ['kite-bench', 198.4, Y, -39.6, 88], ['kite-bench', 198.6, Y, -34.8, 92], ['spool-rack', 196.4, Y, -30.4, 100], ['splits-bundle', 197.2, Y, -37.2, 80], ['line-reel', 195.6, Y, -40.8, -90], ['kite-rack', 208.4, Y, -37.6, -90], ['paper-line', 191.2, Y, -52.2, 40], ['paper-line', 193, Y, -49.6, 40],
  // the stall that sells them once more
  ['kite-stall', 217.6, Y, -29.6, -90], ['kite-rack', 219.4, Y, -26.4, -60], ['kite-rack', 214, Y, 14.2, -70], ['line-reel', 207.4, Y, -2.2, -90],
  // the long bridge: whirling wheels on its rails, and the reels on its platform
  ...[7, 14, 21, 28, 35].map((s, i) => along('whirl-pole', s, i % 2 ? 1.28 : -1.28, OUT)), ['line-reel', 170, BRIDGE, 67, PLATFORM.turn], ['line-reel', 173.6, BRIDGE, 67.6, PLATFORM.turn], ['wind-sock', 172.6, BRIDGE, 72.6, 40], ['kite-rack', 178.4, BRIDGE, 73, PLATFORM.turn + 90],
  ...drying(), ...kites(), ...CAUGHT.map(([u, v], i): Hung => { const [x, y, z] = net((u + 1) / 2, v); return [TIED[(i * 2 + 1) % TIED.length]!, x, y - .1, z, i * 71, true]; }),
];
function masts(s: Shape): void {
  for (const [i, [x, z]] of MASTS.entries()) {
    s.tube([[x, Y - .1, z], [x + .04, Y + MAST, z]], .075, CANE, 8); s.tube([[x, Y, z], [x, Y + .5, z]], .11, HEMP, 7); s.tube([[x + .8, Y, z + .5], [x + .03, Y + 2.6, z]], .035, CANE, 5);
    // three rags at its head, blown to the houses
    for (let k = 0; k < 3; k++) { const y = Y + MAST - .1 - k * .34, a = luck(i, k) * .7 - .35, l = .8 + luck(k, i) * .5, p: V3 = [x, y, z], q: V3 = [x, y - .24, z], r: V3 = [x + Math.cos(a) * l, y - .36, z + Math.sin(a) * l], t: V3 = [x + Math.cos(a) * l, y - .2, z + Math.sin(a) * l], c = RAGS[(i + k) % 3]!; s.quad(q, r, t, p, c); s.quad(p, t, r, q, c); }
  }
}
function lines(s: Shape): void { for (let i = 0; i < LINES.length; i++) { s.tube(Array.from({ length: 11 }, (_, k): V3 => line(i, k / 10)), .014, CORD, 4); const [m] = LINES[i]!, [x, z] = MASTS[m]!, [px, py, pz] = line(i, .18); s.lamp({ at: [px, py - .7, pz], colour: [1, .72, .4], power: 26, reach: 8.5, kind: 'lamp' }); void x; void z; } }
function hung(s: Shape): void {
  const N = 30, M = 8; for (let i = 0; i <= N; i++) s.tube(Array.from({ length: 6 }, (_, k): V3 => net(i / N, k / 5)), .011, HEMP, 3); for (let k = 0; k <= M; k++) s.tube(Array.from({ length: 17 }, (_, i): V3 => net(i / 16, k / M)), k === 0 || k === M ? .026 : .011, HEMP, k === M ? 5 : 3);
  // the three canes that hold it out, each on a rope from its mast
  for (const [i, u] of [0, .5, 1].entries()) { const [x, z] = MASTS[i]!, [ox, oy, oz] = net(u, 1); s.tube([[x, Y + .3, z], [ox - .2, oy + .02, oz]], .05, CANE, 6); s.tube([[x, Y + 4.6, z], [ox, oy + .05, oz]], .014, CORD, 4); }
}
export const more = ({ walls: s }: Block): void => { masts(s); lines(s); hung(s); };
const turned = (x: number, y: number, z: number, hx: number, hy: number, hz: number, turn: number): Solid => { const t = turn * Math.PI / 360; return { tone: 'wall', x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
export const also = (): Solid[] => [
  ...MASTS.map(([x, z]): Solid => ({ tone: 'wall', x, y: Y + 1.6, z, hx: .1, hy: 1.6, hz: .1 })),
  ...THINGS.flatMap(([name, x, y, z, turn, hangs]) => { if (hangs) return []; const [w, h, d] = KITE_ROOFS[name].size; return [turned(x, y + h / 2, z, w * .46, h / 2, d * .46, turn)]; }),
];
