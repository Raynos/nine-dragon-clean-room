// What stands on the pot line: the rails and their cinders, the cones of slag that were tipped out of the pots, the sand box one reaches only from the last car, buffers, steps, baskets of fire, and the
// furnace's warm pipe along the tower with everybody's washing on it (../foundry-homes/grown.ts). The light is fire and slag, as everywhere in the Foundry. The train is ./train.ts.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { DRAWN, pipe, SIZE, type Kind } from '../foundry-homes/grown';
import { COLD, CONE, CONES, FIRES, outward, RAILS, round, SAND, STEPS, TOWER, Y } from './where';

const CINDER: Paint = { scan: 'concrete-dark', tint: [.92, .8, .74], wet: .5, grime: .7 }, CRUST: Paint = { scan: 'concrete-dark', tint: [.62, .52, .48], wet: .2, grime: .9 };
export const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .9 }, RUST: Paint = { scan: 'metal-flaking', tint: [1, .5, .26], wet: .4, grime: .8 }, WOOD: Paint = { scan: 'wood-planks', tint: [1, .72, .48], wet: .3, grime: .7 }, OCHRE: Paint = { scan: 'metal-flaking', tint: [1.35, .78, .2], wet: .3, grime: .7 }, FIRE = [1, .42, .14] as const;
const STEEL: Paint = { scan: 'metal-sheet', tint: [.7, .62, .56], wet: .6, grime: .5 }, GLOW: Paint = { scan: 'plain', tint: [1, .3, .05], glow: .8 };
/** a number from 0 to 1 that stays the same */ export const luck = (i: number): number => { const v = Math.sin(i * 61.7 + 2.9) * 43758.5453; return v - Math.floor(v); };
const RAD = Math.PI / 180, flat = ([x, z]: readonly [number, number], y: number): V3 => [x, y, z];

/** the ground round the tower, in rings from m to m; and the lane, from x to x and z to z */ const RINGS = [35.2, 37.6, 40, 42.4, 44.8, 47.2, 49.6] as const, ENDS = [-57, 57] as const, FLAT = [[-145.2, -107.2, 78.7, 85.2], [-107.2, -96, 78.7, 81.8], [-99.8, -95.6, 81.8, 89]] as const;
/** things by the walls: what, where, which way it looks. The first along the rails (degrees, m), the others in the lane with their back to the houses */
const THINGS: readonly (readonly [kind: Kind, x: number, z: number, turn: number])[] = [
  ...([['coal', -49, 36.6], ['pigs', -33.8, 36.3], ['shoes', -11, 35.9], ['stove', 11.6, 36], ['barrow', 16.6, 36.2], ['pigs', 30, 36.3]] as const).map(([kind, deg, r]) => [kind, ...round(deg, r), outward(deg)] as const),
  ['barrow', -140.8, 78.95, 0], ['pigs', -126.4, 78.95, 0], ['stove', -112, 78.95, 0],
];
/** the warm pipe on the tower: the middle of each of its walls, degrees */ const PIPES = [-37.5, -22.5, -7.5, 7.5, 22.5] as const;

/** one cone of slag upside down on its mouth, its skin broken, red in its cracks as long as it is hot */
function cone(s: Shape, size: number, hot: number, seed: number): void {
  const N = 14, M = 6, r0 = CONE.r * size, high = CONE.high * size, skin = (i: number, j: number, out = 0): V3 => { const a = (i % N + (j % 2) * .5) / N * Math.PI * 2, k = j / M, r = r0 * (1 - .52 * k ** 1.5) * (j === M ? .55 : 1) + (luck(seed + (i % N) * 7 + j * 31) - .5) * .09 + out; return [Math.sin(a) * r, high * k + (j && j < M ? (luck(seed + i % N + j * 13) - .5) * .07 : 0), Math.cos(a) * r]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = .7 + luck(seed + i * 3 + j * 17) * .6, warm = hot * (1 - j / M); s.quad(skin(i, j), skin(i + 1, j), skin(i + 1, j + 1), skin(i, j + 1), { ...CRUST, tint: [(.62 + warm * .5) * k, (.52 + warm * .06) * k, .48 * k] }); }
  const top = Array.from({ length: N }, (_, i) => skin(i, M)); for (let i = 1; i + 2 < N; i += 2) s.quad(top[0]!, top[i]!, top[i + 1]!, top[i + 2]!, CRUST, { normal: [0, 1, 0] });
  // the cracks: each from the foot upwards, in two or three bends
  const many = Math.round(hot * 14); for (let c = 0; c < many; c++) { let i = Math.floor(luck(seed + c * 5) * N); const tall = 2 + Math.floor(luck(seed + c * 9) * 3); let was = skin(i, 0, .012); for (let j = 1; j <= tall; j++) { i += luck(seed + c + j * 3) < .5 ? 0 : 1; const now = skin(i, j, .012), glow = hot * (.85 - j * .13); s.tube([was, now], .013 + .009 * hot, { scan: 'plain', tint: [1, .3 * hot + .1, .04], glow }, 4); was = now; } }
}
/** a basket of iron straps on three legs with coke burning in it */
function fire(s: Shape, seed: number): void {
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; s.tube([[Math.cos(a) * .2, .5, Math.sin(a) * .2], [Math.cos(a) * .34, 1, Math.sin(a) * .34]], .016, IRON, 4); } for (const [y, w] of [[.52, .21], [.78, .28], [1, .35]] as const) s.tube(Array.from({ length: 11 }, (_, i): V3 => [Math.cos(i / 10 * 6.283) * w, y, Math.sin(i / 10 * 6.283) * w]), .018, IRON, 4);
  for (let k = 0; k < 3; k++) { const a = k * 2.09 + .4; s.tube([[Math.cos(a) * .36, 0, Math.sin(a) * .36], [Math.cos(a) * .18, .52, Math.sin(a) * .18]], .022, IRON, 5); }
  for (let i = 0; i < 12; i++) { const a = luck(seed + i) * 6.28, d = luck(seed + i + 20) * .22, y = .56 + luck(seed + i + 40) * .4, q = .05 + luck(seed + i + 60) * .06; s.at([Math.cos(a) * d, y, Math.sin(a) * d], i * 77, () => s.box([-q, 0, -q], [q, q * 1.4, q], i % 3 ? GLOW : CRUST)); }
  s.lamp({ at: [0, 1.5, 0], colour: FIRE, power: 40, reach: 12, kind: 'lamp' });
}
function ground(s: Shape): void {
  const up = Y + .012, lay = (a: V3, b: V3, c: V3, d: V3, seed: number): void => { const k = .86 + luck(seed) * .28; s.quad(a, b, c, d, { ...CINDER, tint: [.92 * k, .8 * k, .74 * k] }, { normal: [0, 1, 0], uv: [a, b, c, d].map(([x, , z]) => [x, z] as const) }); };
  const n = 38, at = (i: number): number => ENDS[0] + (ENDS[1] - ENDS[0]) * i / n;
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < RINGS.length; j++) lay(flat(round(at(i), RINGS[j]!), up), flat(round(at(i + 1), RINGS[j]!), up), flat(round(at(i + 1), RINGS[j + 1]!), up), flat(round(at(i), RINGS[j + 1]!), up), i * 7 + j * 41);
  for (const [x0, x1, z0, z1] of FLAT) { const a = Math.ceil((x1 - x0) / 3), b = Math.ceil((z1 - z0) / 3), x = (i: number): number => x0 + (x1 - x0) * i / a, z = (j: number): number => z0 + (z1 - z0) * j / b; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) lay([x(i), up, z(j + 1)], [x(i + 1), up, z(j + 1)], [x(i + 1), up, z(j)], [x(i), up, z(j)], i * 13 + j * 29 + x0); }
}
/** rails and sleepers, so low that one walks over them; what has dripped beside them glows for a while */
function rails(s: Shape): void {
  const up = Y + .012, { r, half, from, to } = RAILS, turn = (deg: number): number => outward(deg);
  for (let i = 0; i < 106; i++) { const deg = from + (to - from) * (i + .5) / 106; s.at(flat(round(deg, r), up), turn(deg), () => s.box([-.11, 0, -half - .24], [.11, .035 + luck(i) * .012, half + .24], { ...WOOD, tint: [.62 + luck(i + 9) * .3, .46 + luck(i + 9) * .2, .32] }, { skip: 'y' })); }
  for (const e of [-half, half]) { const line = Array.from({ length: 55 }, (_, i): V3 => flat(round(from + (to - from) * i / 54, r + e), up + .045)); s.tube(line, .035, STEEL, 5); }
  for (let i = 0; i < 46; i++) { const deg = from + 6 + (to - from - 10) * luck(i + 100), q = .03 + luck(i + 200) * .07, off = (luck(i + 300) - .5) * 1.3, hot = luck(i + 400); s.at(flat(round(deg, r + off), up + .004), i * 51, () => s.quad([-q, .012, q * .7], [q, .012, q], [q * .8, .012, -q], [-q * .9, .012, -q * .8], hot > .55 ? { scan: 'plain', tint: [1, .24, .03], glow: .2 + hot * .4 } : CRUST, { normal: [0, 1, 0] })); }
  // buffers: two posts and a beam before each end
  for (const [deg, e] of [[from, -1], [to, 1]] as const) s.at(flat(round(deg + e * .5, r), Y), turn(deg), () => { for (const z of [-.42, .42]) s.box([-.1, 0, z - .1], [.1, .78, z + .1], WOOD, { bevel: .02 }); s.box([-.12, .42, -.8], [.12, .78, .8], RUST, { bevel: .03 }); });
}
/** the sand box on its legs beside the last car's place: sand for the rails, dry under a lid */
function sand(s: Shape): void {
  const { half: h, top } = SAND; for (const x of [-h + .06, h - .06]) for (const z of [-h + .06, h - .06]) s.box([x - .06, 0, z - .06], [x + .06, 1.3, z + .06], IRON); s.box([-h, 1.3, -h], [h, top - .06, h], OCHRE, { bevel: .03 }); s.box([-h - .05, top - .06, -h - .05], [h + .05, top, h + .05], IRON, { bevel: .02 });
  s.tube([[-h, 1.7, -.2], [-h - .28, 1.5, -.2], [-h - .3, .5, -.2]], .07, IRON, 8, true); for (const y of [1.5, 1.95]) s.box([-h - .01, y, -h - .015], [h + .01, y + .05, -h + .01], IRON); for (const e of [-1, 1]) s.tube([[-h + .06, .1, e * (h - .06)], [h - .06, 1.25, e * (h - .06)]], .02, IRON, 5);
}
export function made(b: Block): void {
  const s = b.walls; ground(s); rails(s);
  for (const [i, [deg, r, size, hot]] of CONES.entries()) s.at(flat(round(deg, r), Y), i * 40, () => { cone(s, size, hot, i * 97 + 5); if (hot > .5) s.lamp({ at: [Math.sin((90 - deg - i * 40) * RAD) * 1.5, .7, Math.cos((90 - deg - i * 40) * RAD) * 1.5], colour: [1, .3, .08], power: 14 * hot, reach: 5, kind: 'lamp' }); });
  for (const [i, [x, z, size, hot]] of COLD.entries()) s.at([x, Y, z], i * 55, () => cone(s, size, hot, i * 83 + 700));
  for (const [i, [x, z]] of FIRES.entries()) s.at([x, Y, z], i * 37, () => fire(s, i * 71));
  for (const [i, [kind, x, z, turn]] of THINGS.entries()) s.at([x, Y, z], turn, () => DRAWN[kind](s, 500 + i * 9));
  for (const [i, deg] of PIPES.entries()) { const [x, z] = round(deg, TOWER.wall), long = 8.4, t = outward(deg) * RAD; s.at([x - Math.cos(t) * long / 2, Y + .35, z + Math.sin(t) * long / 2], outward(deg), () => pipe(s, long, 70 + i)); }
  s.at(flat(round(SAND.deg, SAND.r), Y), outward(SAND.deg), () => sand(s));
  s.at([STEPS.x, Y, STEPS.z], STEPS.turn, () => { for (let k = 0; k < STEPS.many; k++) s.box([-STEPS.half, 0, -.3], [STEPS.half, STEPS.high * (STEPS.many - k), STEPS.deep * (k + 1)], k % 2 ? IRON : WOOD, { bevel: .015 }); });
}
/** a box that stands there, turned: its middle over the ground, half as wide, as high and as deep */
const stands = (x: number, z: number, turn: number, hx: number, high: number, hz: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x, y: Y + high / 2, z, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) } });
export const solids = (): Solid[] => [
  ...CONES.map(([deg, r, size]) => { const [x, z] = round(deg, r); return stands(x, z, outward(deg), CONE.r * size * .84, CONE.high * size, CONE.r * size * .84); }), ...COLD.map(([x, z, size]) => stands(x, z, 0, CONE.r * size * .84, CONE.high * size, CONE.r * size * .84)),
  ...FIRES.map(([x, z]) => stands(x, z, 0, .28, 1.05, .28)), ...THINGS.map(([kind, x, z, turn]) => { const [hx, high, hz] = SIZE[kind]; return stands(x, z, turn, hx, high, hz); }),
  ...([RAILS.from - .5, RAILS.to + .5] as const).map((deg) => { const [x, z] = round(deg, RAILS.r); return stands(x, z, outward(deg), .14, .8, .8); }),
  (() => { const [x, z] = round(SAND.deg, SAND.r); return stands(x, z, outward(SAND.deg), SAND.half, SAND.top, SAND.half); })(),
  ...Array.from({ length: STEPS.many }, (_, k): Solid => { const deep = STEPS.deep * (k + 1) + .3, mid = deep / 2 - .3, t = STEPS.turn * RAD; return stands(STEPS.x + Math.sin(t) * mid, STEPS.z + Math.cos(t) * mid, STEPS.turn, STEPS.half, STEPS.high * (STEPS.many - k), deep / 2, 'floor'); }),
];
