// The coke store beside the slag road, east of the casting hall: three heaps between the great pillar and the workshops, and the scale on which whoever wants to be warm buys his coke by the weight.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { DRAWN, SIZE, type Kind } from '../foundry-homes/grown';
import { Y } from './where';

const COKE: Paint = { scan: 'concrete-dark', tint: [.26, .25, .28], wet: .5, grime: .8 }, IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .9 }, OCHRE: Paint = { scan: 'metal-flaking', tint: [1.35, .78, .2], wet: .3, grime: .7 }, WOOD: Paint = { scan: 'wood-planks', tint: [1, .72, .48], wet: .3, grime: .7 }, GLOW: Paint = { scan: 'plain', tint: [1, .3, .05], glow: .8 };
/** the heaps: x, z, how far out, how high */ const HEAPS = [[-107.3, 62.6, 1.9, 1.7], [-107.1, 57.4, 2.2, 2.2], [-106.7, 52.2, 1.8, 1.5]] as const, /** the scale, x and z, and the fire beside it */ SCALE = [-101.9, 59.4] as const, FIRE = [-103.2, 65.4] as const;
/** what leans at the workshops' edge: what, x, z, turn */ const THINGS: readonly (readonly [kind: Kind, x: number, z: number, turn: number])[] = [['barrow', -101, 63.4, -80], ['coal', -102.4, 54.8, -80], ['coal', -102.6, 53.7, -80]];
/** where he who weighs it stands */ export const WEIGHS = [-103, 60.4] as const;
const luck = (i: number): number => { const v = Math.sin(i * 39.7 + 8.1) * 43758.5453; return v - Math.floor(v); };

/** a heap out of lumps: a rough cone, and loose pieces round its foot */
function heap(s: Shape, r: number, high: number, seed: number): void {
  const N = 20, M = 7, skin = (i: number, j: number): V3 => { const a = (i % N + (j % 2) * .5) / N * Math.PI * 2, k = j / M, out = r * (1 - k) ** .85 * (1 + .08 * Math.sin(a * 3 + seed)) + (luck(seed + (i % N) * 5 + j * 37) - .5) * .22 * (j < M ? 1 : 0); return [Math.sin(a) * out, high * k + (j && j < M ? (luck(seed + (i % N) * 11 + j * 7) - .5) * .16 : 0), Math.cos(a) * out]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = .6 + luck(seed + i * 3 + j * 19) * .9; s.quad(skin(i, j), skin(i + 1, j), skin(i + 1, j + 1), skin(i, j + 1), { ...COKE, tint: [.26 * k, .25 * k, .28 * k] }, j === M - 1 ? { normal: [0, 1, 0] } : {}); }
  for (let i = 0; i < 22; i++) { const a = luck(seed + i * 9) * 6.28, d = r * (.95 + luck(seed + i * 5) * .3), q = .04 + luck(seed + i * 7) * .07; s.at([Math.sin(a) * d, 0, Math.cos(a) * d], i * 67, () => s.box([-q, 0, -q], [q, q * 1.5, q * 1.2], COKE, { bevel: q * .3 })); }
}
/** a beam on a post, a pan with coke on the one side and three iron weights on the other; it leans to the coke */
function scale(s: Shape): void {
  s.box([-.5, 0, -.3], [.5, .1, .3], WOOD, { bevel: .02 }); s.box([-.07, .1, -.07], [.07, 2.3, .07], IRON, { bevel: .01 }); s.tube([[0, 2.24, -.12], [0, 2.24, .12]], .08, OCHRE, 12, true); s.tube([[-1.15, 2.1, 0], [0, 2.26, 0], [1.15, 2.42, 0]], .045, OCHRE, 8, true);
  for (const [x, top, pan] of [[-1.15, 2.1, .72], [1.15, 2.42, 1.04]] as const) { for (let i = 0; i < 3; i++) { const a = i * 2.094; s.tube([[x, top, 0], [x + Math.sin(a) * .36, pan, Math.cos(a) * .36]], .011, IRON, 4); } s.tube([[x, pan - .03, 0], [x, pan, 0]], .38, IRON, 18, true); }
  for (let i = 0; i < 12; i++) { const a = luck(i) * 6.28, d = luck(i + 30) * .24, q = .06 + luck(i + 60) * .05; s.at([-1.15 + Math.sin(a) * d, .72 + luck(i + 90) * .12, Math.cos(a) * d], i * 50, () => s.box([-q, 0, -q], [q, q * 1.6, q], COKE, { bevel: .02 })); } for (const [x, z, h] of [[-.12, 0, .22], [.12, .08, .16], [.06, -.14, .12]] as const) { s.tube([[1.15 + x, 1.04, z], [1.15 + x, 1.04 + h, z]], .08, IRON, 12, true); s.tube([[1.15 + x, 1.04 + h, z], [1.15 + x, 1.08 + h, z]], .03, OCHRE, 8, true); }
}
function fire(s: Shape): void {
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; s.tube([[Math.cos(a) * .2, .5, Math.sin(a) * .2], [Math.cos(a) * .34, 1, Math.sin(a) * .34]], .016, IRON, 4); } for (const [y, w] of [[.52, .21], [.78, .28], [1, .35]] as const) s.tube(Array.from({ length: 11 }, (_, i): V3 => [Math.cos(i / 10 * 6.283) * w, y, Math.sin(i / 10 * 6.283) * w]), .018, IRON, 4); for (let k = 0; k < 3; k++) { const a = k * 2.09 + .4; s.tube([[Math.cos(a) * .36, 0, Math.sin(a) * .36], [Math.cos(a) * .18, .52, Math.sin(a) * .18]], .022, IRON, 5); }
  for (let i = 0; i < 12; i++) { const a = luck(i + 200) * 6.28, d = luck(i + 220) * .22, y = .56 + luck(i + 240) * .4, q = .05 + luck(i + 260) * .06; s.at([Math.cos(a) * d, y, Math.sin(a) * d], i * 77, () => s.box([-q, 0, -q], [q, q * 1.4, q], i % 3 ? GLOW : COKE)); } s.lamp({ at: [0, 1.5, 0], colour: [1, .42, .14], power: 42, reach: 13, kind: 'lamp' });
}
export function coke(s: Shape): void {
  const up = Y + .025; for (const [i, [x, z, r, high]] of HEAPS.entries()) s.at([x, up, z], i * 60, () => heap(s, r, high, i * 131 + 3)); s.at([SCALE[0], up, SCALE[1]], -80, () => scale(s)); s.at([FIRE[0], up, FIRE[1]], 0, () => fire(s)); for (const [i, [kind, x, z, turn]] of THINGS.entries()) s.at([x, up, z], turn, () => DRAWN[kind](s, 600 + i * 9));
}
const box = (x: number, z: number, hx: number, high: number, hz: number, deg = 0): Solid => ({ tone: 'wall', x, y: Y + high / 2, z, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) } });
export const cokeSolids = (): Solid[] => [...HEAPS.map(([x, z, r, high]) => box(x, z, r * .74, high * .8, r * .74)), box(SCALE[0], SCALE[1], .5, 2.3, .3, -80), box(FIRE[0], FIRE[1], .28, 1.05, .28), ...THINGS.map(([kind, x, z, turn]) => { const [hx, high, hz] = SIZE[kind]; return box(x, z, hx, high, hz, turn); })];
