// The Polite Man. A hired killer waits for his turn in a queue, shows him the contract, and asks whether it suits him. They fight in the clinic's waiting room,
// with a ward of twenty beds behind the glass; in the third from the window lies what the fee is for. The room is closed all round and hangs low in the tower's
// hollow, solid and drawn only while he is in it (zone/stories/inside.ts). Its floor is y 0 here: the way in is in the south (+z), the pay window in the north,
// the glass in the east.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import type { BoxCol } from '../../../core/physics';
import { hash2 } from '../../../core/rng';
import { L, W } from '../../../districts/white-wards/paint';
import { AT, mark } from '../../../districts/white-wards/where';
import type { Foe } from '../../../foes/foe';
import { OWN } from '../../../foes/kinds';
import type { OwnKind } from '../../../foes/mind';
import { GridNav } from '../../../foes/nav';
import type { Outfit, RGB } from '../../../hero/garments';
import { plate } from '../../../look/doors/doors';
import type { Paint, Shape } from '../../../look/parts/shape';
import { BRASS, CHINA, cloth, dyed, INOX, PAPER, plain, soft, turned } from '../../../look/things/make';
import type { Show } from '../../../side/game';
import { FoeBody } from '../../../yard/bodies';
import { partsOf } from '../../../yard/parts';
import { Inside } from '../../../zone/stories/inside';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'the-polite-man', EAST = PI / 2;
/** the waiting room's middle: with the ward behind the glass it is 18 m wide, and the hollow 32 */
const O: Vec = { x: AT.x - 3.5, y: AT.y - 11.9, z: AT.z }, at = (x: number, z: number, y = 0): Vec => ({ x: O.x + x, y: O.y + y, z: O.z + z });
/** half its width and its length, its height; how far the ward goes on behind the glass, and the booth behind the pay window */
const X = 5.5, Z = 8, H = 3.2, FAR = 12.4, BOOTH = -9.9, HOLE = { x: 0.95, y0: 1.08, y1: 2.15 } as const, SILL = 0.62;
/** the double door at the back of the clinic's own waiting room, and before it */
const DOOR = mark(5, -1, -5.05, 180, 0.03).at, OUT = mark(5, -1, -4.7, 0, 0.05), COMES: Vec = at(0, 5.6), GOES: Vec = at(0, 7.2);
/** where he waits outside, in the queue; and a week later with his flask */
const QUEUE = mark(3, -0.35, 1.0, 90, 0.03), STAIR = mark(4, 0.12, 1.15, -60, 0.03), LISTENS = mark(3, 0.05, 1.95, 0, 0.05).at;
/** his chair, and the floor before it; where he stands as they come in; before the pay window */
const SEAT = { x: -4.75, z: -1.7 } as const, UP = { x: -4.1, z: -1.7 } as const, FIRST = { x: 0.4, z: -2.6 } as const, PAYS = { x: 0.15, z: -7.25 } as const, HIGH = 0.46;
const HALL: RGB = [0.86, 1, 0.94], WARD: RGB = [0.6, 0.88, 1];
const holds = (q: Vec): boolean => q.x > O.x - X - 0.6 && q.x < O.x + X + 0.6 && Math.abs(q.z - O.z) < Z + 0.6 && q.y > O.y - 1 && q.y < O.y + H + 1;

// ---------------------------------------------------------------- who
const INK: RGB = [0.028, 0.03, 0.036], SHOE: RGB = [0.014, 0.012, 0.012], WHITE: RGB = [0.5, 0.5, 0.47];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.03, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: 0.012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const SUEN: Role['params'] = { sex: 0, age: 60, height: 1.72, build: -0.3, muscle: 0.1, skin: 0.37, face: { cheek: 0.2, jawWidth: -0.1, fat: -0.3, brow: -0.15, eyeSize: -0.05, noseLen: 0.15 } }, HAIR: Outfit['hair'] = { col: [0.2, 0.195, 0.19], style: 'short', cut: 'parted', grey: 0.6 };
/** pressed, and every button done up */
const JACKET: RGB = [0.052, 0.056, 0.064], SHOES: Outfit['boots'] = { col: SHOE, top: 1.1, sole: 0.012, polished: true }, suit = wears(JACKET, 0.72, 1.95, HAIR, { boots: SHOES });
const waits = (seed: number, sex: 0 | 1, age: number, coat: RGB, hair: Outfit['hair']): Role => ({ seed, params: { sex, age, height: sex ? 1.57 : 1.69, build: (seed % 5) * 0.12 - 0.2, muscle: 0, skin: 0.38 + (seed % 4) * 0.02 }, outfit: wears(coat, sex ? 0.62 : 0.76, 1.8, hair) });
const WAITING: Readonly<Record<string, Role>> = {
  'waits-1': waits(9203, 1, 66, [0.09, 0.12, 0.16], { col: [0.33, 0.32, 0.3], style: 'bun' }), 'waits-2': waits(9218, 0, 44, [0.13, 0.1, 0.06], { col: [0.016, 0.014, 0.013], style: 'short' }), 'waits-3': waits(9234, 1, 35, [0.17, 0.06, 0.08], { col: [0.016, 0.013, 0.012], style: 'long' }), 'waits-4': waits(9251, 0, 71, [0.06, 0.09, 0.075], { col: [0.4, 0.39, 0.37], style: 'short', cut: 'parted' }),
};
const ALL = Object.keys(WAITING), BACK = ALL.slice(0, 3);
const ROLES: Readonly<Record<string, Role>> = {
  'mr-suen': { seed: 9101, params: SUEN, outfit: { ...suit, coat: { ...suit.coat, pressed: true } } },
  // (without his jacket: a white shirt, its sleeves turned up twice)
  'suen-shirt': { seed: 9101, params: SUEN, outfit: wears(WHITE, 0.86, 1.25, HAIR, { boots: SHOES }) },
  'pay-clerk': { seed: 9122, params: { sex: 1, age: 47, height: 1.6, build: 0.3, muscle: 0, skin: 0.36, face: { fat: 0.3, brow: 0.15, eyeSize: -0.1 } }, outfit: wears([0.42, 0.46, 0.43], 0.4, 1.7, { col: [0.03, 0.027, 0.025], style: 'bun' }) },
  ...WAITING,
};
/** where the four sit, and the way each faces */
const SITS: readonly (readonly [who: string, x: number, z: number, facing: number])[] = [['waits-1', -4.75, -3.9, EAST], ['waits-2', -4.75, 1.6, EAST], ['waits-3', -4.75, 2.7, EAST], ['waits-4', 2.4, -7.55, 0]];

// ---------------------------------------------------------------- the room
const CEIL: Paint = { scan: 'plain', tint: [0.56, 0.66, 0.62], glow: 0.05, grime: 0.25 }, TUBE = plain([0.86, 1, 0.97], { glow: 0.95 }), SEATS: Paint = { scan: 'plain', tint: [0.12, 0.3, 0.25], wet: 0.45 }, SHEET: Paint = { scan: 'plain', tint: [0.6, 0.68, 0.66], glow: 0.05 }, WOOL: Paint = { scan: 'plain', tint: [0.2, 0.44, 0.38], glow: 0.03 };
type Box = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, paint?: Paint];
const boxes = (): Box[] => [
  [-X, X, -0.2, 0, -Z, Z, W.floor], [-X, X, H, H + 0.15, -Z, Z, CEIL], [-X - 0.15, -X, -0.2, H, -Z - 0.15, Z + 0.15, W.tile], [-X, X, 0, H, Z, Z + 0.15, W.tile],
  // the north wall round the pay window, and the booth behind it
  [-X, -HOLE.x, 0, H, -Z - 0.15, -Z, W.tile], [HOLE.x, X, 0, H, -Z - 0.15, -Z, W.tile], [-HOLE.x, HOLE.x, 0, HOLE.y0, -Z - 0.15, -Z, W.tile], [-HOLE.x, HOLE.x, HOLE.y1, H, -Z - 0.15, -Z, W.tile],
  [-1.6, 1.6, -0.2, 0, BOOTH, -Z - 0.15, W.wood], [-1.6, 1.6, 2.6, 2.7, BOOTH, -Z - 0.15, CEIL], [-1.7, -1.6, 0, 2.6, BOOTH, -Z - 0.15, W.wall], [1.6, 1.7, 0, 2.6, BOOTH, -Z - 0.15, W.wall], [-1.7, 1.7, 0, 2.6, BOOTH - 0.1, BOOTH, W.wall],
  // the sill under the glass, what is over it, and the ward
  [X, X + 0.12, -0.2, SILL, -Z, Z, W.jade], [X, X + 0.12, 2.75, H, -Z, Z, W.tile], [X + 0.12, FAR, -0.2, 0, -Z, Z, W.floor], [X, FAR, H, H + 0.15, -Z, Z, CEIL], [FAR, FAR + 0.15, -0.2, H, -Z, Z, W.tile], [X, FAR, 0, H, Z, Z + 0.15, W.tile], [X, FAR, 0, H, -Z - 0.15, -Z, W.tile],
];
/** the rows of chairs: x, z, the way they face (degrees), all but his own */
const CHAIRS: readonly (readonly [number, number, number])[] = [...[-5, -3.9, -2.8, -0.6, 0.5, 1.6, 2.7].map((z) => [-4.75, z, 90] as const), ...[-4.2, -3.3, -2.4, 2.4, 3.3, 4.2].flatMap((x) => [[x, 7.55, 180] as const, [x, -7.55, 0] as const])];
/** (the glass holds him, though one sees nothing of it but its bars; and the rows are blocks: he steps on none of them) */
const solids = (): BoxCol[] => {
  const box = ([x0, x1, y0, y1, z0, z1]: Box): BoxCol => ({ ...at((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2), hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  return [...boxes().map(box), box([X, X + 0.12, 0, H, -Z, Z]), box([-HOLE.x, HOLE.x, 0, H, -Z - 0.15, -Z]), box([-X, -4.42, 0, 0.9, -5.4, 3.1]), ...[-4.6, 2].flatMap((x) => [-Z, 7.2].map((z) => box([x, x + 2.6, 0, 0.9, z, z + 0.8])))];
};
/** twenty beds in two rows, their heads away from the glass; the third from the window in the nearer one */
const THIRD = 2, bedAt = (i: number): [number, number, number] => [i < 10 ? 7.35 : 10.9, 0, -7.0 + (i % 10) * 1.55];
const HAIRS: readonly RGB[] = [[0.42, 0.41, 0.39], [0.035, 0.03, 0.028], [0.2, 0.19, 0.18]], SKINS: readonly RGB[] = [[0.44, 0.28, 0.19], [0.36, 0.21, 0.13], [0.52, 0.36, 0.26]], SOFT: readonly RGB[] = [[0.1, 0.16, 0.24], [0.24, 0.17, 0.06], [0.09, 0.2, 0.14]], BOOKS: readonly RGB[] = [[0.2, 0.06, 0.05], [0.06, 0.12, 0.1], [0.16, 0.12, 0.05]];
function room(s: Shape): void {
  for (const [x0, x1, y0, y1, z0, z1, paint] of boxes()) s.box([x0, y0, z0], [x1, y1, z1], paint!);
  // jade up to the hip with a dark line on it, as in the street
  const q = 0.014, dado = (a: readonly [number, number], b: readonly [number, number]): void => { s.box([a[0], 0, a[1]], [b[0], 1.28, b[1]], W.jade); s.box([a[0], 1.28, a[1]], [b[0], 1.33, b[1]], W.line); };
  dado([-X, -Z], [-X + q, Z]); dado([-X, Z - q], [-1.05, Z]); dado([1.05, Z - q], [X, Z]); dado([-X, -Z], [-HOLE.x - 0.1, -Z + q]); dado([HOLE.x + 0.1, -Z], [X, -Z + q]);
  // tubes under both ceilings, in rows into the depth
  for (const z of [-6, -2, 2, 6]) for (const x of [-2.75, 2.75]) { s.box([x - 0.85, H - 0.08, z - 0.07], [x + 0.85, H, z + 0.07], W.enamel, { bevel: 0.01 }); s.tube([[x - 0.8, H - 0.11, z], [x + 0.8, H - 0.11, z]], 0.022, TUBE, 6, true); }
  for (const z of [-5.6, -1.9, 1.9, 5.6]) { s.box([8, H - 0.08, z - 0.06], [10.2, H, z + 0.06], W.enamel); s.tube([[8.1, H - 0.11, z], [10.1, H - 0.11, z]], 0.02, TUBE, 6, true); }
  // the long glass wall: white steel bars, one across
  for (let i = 0; i <= 10; i++) { const z = -Z + (i * 2 * Z) / 10; s.box([X + 0.02, SILL, z - 0.03], [X + 0.1, 2.75, z + 0.03], W.frame, { bevel: 0.008 }); } for (const y of [SILL, 2.1, 2.7]) s.box([X + 0.02, y, -Z], [X + 0.1, y + 0.05, Z], W.frame, { bevel: 0.008 });
  s.box([X - 0.14, SILL, -Z], [X, SILL + 0.05, Z], W.chrome, { bevel: 0.012 });
  // the door he comes in by
  for (const e of [-1, 1]) s.box([e * 1.0 - 0.06, 0, Z - 0.05], [e * 1.0 + 0.06, 2.4, Z + 0.02], W.frame, { bevel: 0.01 }); s.box([-1.06, 2.3, Z - 0.05], [1.06, 2.42, Z + 0.02], W.frame, { bevel: 0.01 });
  for (const e of [-1, 1]) { s.box([e > 0 ? 0.01 : -0.94, 0.02, Z - 0.04], [e > 0 ? 0.94 : -0.01, 2.3, Z], { scan: 'metal-green', tint: [1, 1.7, 1.5], wet: 0.4, grime: 0.3 }, { bevel: 0.012 }); s.box([e * 0.48 - 0.16, 1.35, Z - 0.05], [e * 0.48 + 0.16, 1.85, Z - 0.035], plain([0.7, 0.9, 0.86], { glow: 0.3 })); s.box([e * 0.12 - 0.02, 0.9, Z - 0.09], [e * 0.12 + 0.02, 1.25, Z - 0.04], W.chrome, { bevel: 0.008 }); }
  // the pay window: its frame, a counter, bars, a lamp with a green shade, ledgers; and the number that is called
  for (const e of [-1, 1]) s.box([e * HOLE.x - 0.05, HOLE.y0, -Z - 0.17], [e * HOLE.x + 0.05, HOLE.y1, -Z + 0.04], W.wood, { bevel: 0.01 }); s.box([-HOLE.x - 0.05, HOLE.y1, -Z - 0.17], [HOLE.x + 0.05, HOLE.y1 + 0.1, -Z + 0.04], W.wood, { bevel: 0.01 }); s.box([-HOLE.x - 0.12, HOLE.y0 - 0.06, -Z - 0.45], [HOLE.x + 0.12, HOLE.y0, -Z + 0.22], W.wood, { bevel: 0.015 });
  for (let i = 1; i < 8; i++) { const x = -HOLE.x + (i * 2 * HOLE.x) / 8; s.tube([[x, HOLE.y0 + 0.26, -Z - 0.05], [x, HOLE.y1, -Z - 0.05]], 0.009, BRASS, 6); } s.tube([[-HOLE.x, HOLE.y0 + 0.26, -Z - 0.05], [HOLE.x, HOLE.y0 + 0.26, -Z - 0.05]], 0.012, BRASS, 6);
  s.tube([[0.62, HOLE.y0, -Z - 0.32], [0.62, HOLE.y0 + 0.34, -Z - 0.32]], 0.012, BRASS, 7); s.tube([[0.5, HOLE.y0 + 0.36, -Z - 0.32], [0.74, HOLE.y0 + 0.36, -Z - 0.32]], 0.05, plain([0.05, 0.3, 0.18], { glow: 0.25, wet: 0.5 }), 12, true); s.box([0.52, HOLE.y0 + 0.3, -Z - 0.34], [0.72, HOLE.y0 + 0.315, -Z - 0.3], plain([...L.home], { glow: 1 }));
  for (let i = 0; i < 9; i++) { const x = -1.3 + i * 0.3, h = 0.28 + hash2(i, 5) * 0.1; s.box([x, 1.5, BOOTH + 0.02], [x + 0.24, 1.5 + h, BOOTH + 0.24], plain(BOOKS[i % 3]!), { bevel: 0.01 }); } s.box([-1.5, 1.46, BOOTH], [1.5, 1.5, BOOTH + 0.3], W.wood);
  s.at([0, 2.62, -Z + 0.01], 0, () => { s.box([-0.36, -0.2, 0], [0.36, 0.2, 0.05], plain([0.01, 0.03, 0.03], { wet: 0.4 }), { bevel: 0.015 }); plate(s, 47, 0, 0, 0.055, plain([0.012, 0.04, 0.038]), plain([1, 0.5, 0.18], { glow: 0.9 })); });
  for (const [x, z, turn] of CHAIRS) s.at([x, 0, z], turn, () => seat(s));
  // the ward: at its far end the window, tall and pale
  s.box([7.4, 0.9, -Z], [10.6, 2.75, -Z + 0.03], plain([0.42, 0.66, 0.78], { glow: 0.55 })); for (let i = 0; i <= 5; i++) { const x = 7.4 + i * 0.64; s.box([x - 0.03, 0.86, -Z], [x + 0.03, 2.79, -Z + 0.07], W.frame); } for (const y of [0.88, 1.85, 2.75]) s.box([7.4, y - 0.03, -Z], [10.6, y + 0.03, -Z + 0.07], W.frame);
  for (let i = 0; i < 20; i++) if (i !== THIRD) s.at(bedAt(i), 180, () => { sleeps(s, i); slippers(s, i); });
}
/** white steel, and somebody under a blanket: the head at -x */
function sleeps(s: Shape, n: number, hair: RGB = HAIRS[n % 3]!, long = false): void {
  for (const x of [-1, 1]) { for (const z of [-0.44, 0.44]) s.tube([[x, 0, z], [x, x < 0 ? 1.05 : 0.8, z]], 0.018, W.enamel, 6); for (const y of x < 0 ? [0.7, 1.05] : [0.55, 0.8]) s.tube([[x, y, -0.44], [x, y, 0.44]], 0.016, W.enamel, 6); } s.box([-0.99, 0.42, -0.44], [0.99, 0.46, 0.44], W.frame); s.box([-0.97, 0.46, -0.43], [0.97, 0.58, 0.43], SHEET, { bevel: 0.04 });
  const small = long ? 0.86 : 1, skin = plain(SKINS[n % 3]!, { wet: 0.2, glow: 0.02 }); soft(s, [-0.74, 0.57, 0], [0.42, 0.12, 0.62], SHEET, n); soft(s, [-0.72, 0.645, 0], [0.2, 0.17, 0.155], skin, n + 1); soft(s, [-0.78, 0.65, 0], [0.17, 0.18, 0.18], plain(hair), n + 2); if (long) soft(s, [-0.76, 0.63, 0.13], [0.24, 0.05, 0.2], plain(hair), n + 3);
  soft(s, [-0.34, 0.55, 0], [0.62, 0.24 * small, 0.46 * small], WOOL, n + 4); soft(s, [0.35, 0.55, 0.02], [1.15, 0.18 * small, 0.4 * small], WOOL, n + 5); s.box([-0.5, 0.5, -0.45], [0.96, 0.6, 0.45], WOOL, { bevel: 0.04 }); s.box([-0.6, 0.52, -0.452], [-0.46, 0.615, 0.452], SHEET, { bevel: 0.03 });
}
/** at the foot of each bed, anyhow; `neat`: exactly side by side */
function slippers(s: Shape, n: number, neat = false): void {
  const c = dyed(neat ? [0.4, 0.09, 0.07] : SOFT[n % 3]!); for (const e of [-1, 1]) { const r = (k: number): number => (neat ? 0 : hash2(n * 7 + e, k) - 0.5); s.at([1.2 + r(1) * 0.3, 0, e * 0.062 + r(2) * 0.4], neat ? 0 : r(3) * 170, () => { s.box([-0.125, 0, -0.045], [0.125, 0.018, 0.045], plain([0.05, 0.04, 0.035]), { bevel: 0.008 }); soft(s, [0.05, 0.016, 0], [0.14, 0.05, 0.09], c, n); }); }
}
/** a chair of bent steel, its back to -z */
function seat(s: Shape): void { for (const x of [-0.2, 0.2]) { s.tube([[x, 0, 0.2], [x, 0.44, 0.18], [x, 0.44, -0.18], [x, 0.86, -0.25]], 0.013, W.chrome, 7); s.tube([[x, 0, -0.24], [x, 0.44, -0.16]], 0.013, W.chrome, 7); } s.box([-0.21, 0.43, -0.2], [0.21, HIGH, 0.21], SEATS, { bevel: 0.012 }); s.box([-0.21, 0.6, -0.245], [0.21, 0.86, -0.215], SEATS, { bevel: 0.012 }); }
/** a screen on wheels: a steel frame, three lengths of gathered cloth; its middle on the floor, 1.9 m along x */
function screen(s: Shape): void {
  for (const x of [-0.94, 0.94]) { s.tube([[x, 0.1, 0], [x, 1.88, 0]], 0.017, W.enamel, 7); s.tube([[x, 0.1, -0.24], [x, 0.12, 0], [x, 0.1, 0.24]], 0.015, W.enamel, 6); for (const z of [-0.24, 0.24]) s.tube([[x - 0.012, 0.045, z], [x + 0.012, 0.045, z]], 0.045, W.rubber, 12, true); } for (const y of [0.3, 1.88]) s.tube([[-0.94, y, 0], [0.94, y, 0]], 0.015, W.enamel, 7);
  for (const k of [-1, 0, 1]) cloth(s, (u, v) => [k * 0.62 - 0.3 + u * 0.6, 1.86 - v * 1.54, Math.sin(u * 34 + k) * 0.022 * (0.4 + 0.6 * v)], 26, 4, dyed([0.52, 0.6, 0.56]), { wide: 0.6, tall: 1.54 });
}
/** the tea trolley: two trays of steel, a pot and cups in rows */
function trolley(s: Shape): void {
  for (const x of [-0.3, 0.3]) for (const z of [-0.44, 0.44]) { s.tube([[x, 0.09, z], [x, 0.86, z]], 0.014, W.chrome, 7); s.tube([[x - 0.012, 0.05, z], [x + 0.012, 0.05, z]], 0.05, W.rubber, 12, true); } for (const y of [0.28, 0.76]) { s.box([-0.32, y, -0.46], [0.32, y + 0.018, 0.46], INOX, { bevel: 0.006 }); for (const x of [-0.32, 0.31]) s.box([x, y, -0.46], [x + 0.01, y + 0.06, 0.46], INOX); }
  s.tube([[-0.3, 0.86, 0.44], [-0.3, 0.95, 0.56], [0.3, 0.95, 0.56], [0.3, 0.86, 0.44]], 0.014, W.chrome, 7);
  turned(s, [0, 0.778, -0.25], [[0.1, 0], [0.14, 0.06], [0.13, 0.17], [0.06, 0.21], [0.02, 0.24], [0, 0.24]], W.enamel, 20); s.tube([[0.12, 0.86, -0.25], [0.2, 0.92, -0.25], [0.23, 0.99, -0.25]], 0.016, W.enamel, 7); for (let i = 0; i < 9; i++) turned(s, [-0.2 + (i % 3) * 0.2, 0.778, -0.02 + Math.floor(i / 3) * 0.15], [[0.026, 0], [0.04, 0.05], [0.036, 0.05], [0.022, 0.006], [0, 0.006]], CHINA, 14);
  for (let i = 0; i < 5; i++) turned(s, [-0.12, 0.3 + i * 0.012, 0.1], [[0.05, 0], [0.09, 0.013], [0.085, 0.016], [0, 0.007]], CHINA, 16);
}
/** his jacket over the back of a chair, folded once, the collar straight */
const jacket = (s: Shape): void => { const c = dyed(JACKET); s.box([-0.2, 0.5, -0.275], [0.2, 0.89, -0.25], c, { bevel: 0.012 }); s.box([-0.2, 0.56, -0.215], [0.2, 0.89, -0.19], c, { bevel: 0.012 }); s.box([-0.2, 0.87, -0.275], [0.2, 0.9, -0.19], c, { bevel: 0.014 }); s.box([-0.07, 0.885, -0.27], [0.07, 0.905, -0.195], plain([0.42, 0.42, 0.39]), { bevel: 0.006 }); };
/** a small case, upright, its handle on top */
const small = (s: Shape): void => { s.box([-0.2, 0, -0.06], [0.2, 0.28, 0.06], W.leather, { bevel: 0.015 }); for (const x of [-0.12, 0.12]) s.box([x - 0.02, 0.19, 0.055], [x + 0.02, 0.235, 0.068], BRASS); s.tube([[-0.06, 0.28, 0], [-0.05, 0.325, 0], [0.05, 0.325, 0], [0.06, 0.28, 0]], 0.009, W.leather, 7); };
/** the contract: a fee, six names, two of them struck out. The origin is its middle, its face to +z */
const paper = (s: Shape): void => {
  const ink = plain([0.03, 0.03, 0.05]); s.box([-0.1, -0.14, 0], [0.1, 0.14, 0.002], PAPER); s.box([-0.06, 0.105, 0.002], [0.06, 0.12, 0.003], ink); s.box([-0.085, 0.07, 0.002], [0.085, 0.082, 0.003], ink);
  for (let i = 0; i < 6; i++) { const y = 0.03 - i * 0.025; s.box([-0.06, y, 0.002], [0.01 + hash2(i, 3) * 0.04, y + 0.008, 0.003], ink); if (i < 2) s.box([-0.07, y + 0.003, 0.003], [0.06, y + 0.0045, 0.0035], plain([0.4, 0.03, 0.02])); }
};
const ticket = (s: Shape): void => { s.box([-0.03, 0, -0.045], [0.03, 0.002, 0.045], PAPER); s.box([-0.014, 0.002, -0.012], [0.014, 0.003, 0.012], plain([0.4, 0.03, 0.02])); };
const flask = (s: Shape): void => { turned(s, [0, -0.13, 0], [[0.04, 0], [0.043, 0.02], [0.043, 0.2], [0.03, 0.23], [0.032, 0.235], [0.032, 0.28], [0, 0.285]], plain([0.36, 0.05, 0.04], { metal: 0.6, wet: 0.6 }), 18); };
/** a sheet torn in half, and in half again */
const torn = (s: Shape): void => { for (const [x, z, r] of [[0, 0, 12], [0.16, 0.09, 70], [-0.12, 0.14, 140], [0.05, 0.23, 205]] as const) s.at([x, 0.004, z], r, () => s.box([-0.05, 0, -0.07], [0.05, 0.002, 0.07], PAPER)); };

// ---------------------------------------------------------------- what is there now
type State = /** they still sit there */ 'waits' | /** the two of them alone */ 'duel' | /** he is down, and sits */ 'sits' | /** he sits there, and nobody is at home */ 'over' | /** a week later */ 'after';
interface Things {
  room: Inside; side: Side; nav: GridNav | null; body: FoeBody | null; foe: Foe | null; now: State;
  his: THREE.Group; jacket: THREE.Group; screens: readonly THREE.Group[]; trolley: THREE.Group; moved: THREE.Group; case: THREE.Group; paper: THREE.Group; ticket: THREE.Group; flask: THREE.Group; torn: THREE.Group; /** in the third bed */ her: THREE.Group; other: THREE.Group;
  /** s since the trolley has come to rest */ rolled: number; beaten: boolean; /** where he was last seen on his feet */ last: { x: number; z: number; facing: number } | null; /** he has gone up before him */ gone: boolean; bows: number; heard: boolean }
const things = new WeakMap<Tools, Things>(), stops = new WeakMap<Tools, () => void>();
const chosen = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'suen');
const shows = (g: THREE.Group, p: Vec, yaw = 0): void => { g.visible = true; g.position.set(p.x, p.y, p.z); g.rotation.set(0, yaw, 0); };
/** the four on their chairs or on the stairs; the clerk, who is always there; and he as it is just now */
function dress(t: Tools): void {
  const it = things.get(t)!, { cast } = t, on = it.room.on, put = (who: string, x: number, z: number, facing: number, sits?: number) => cast.put(who, { ...at(x, z), facing, ...(sits === undefined ? {} : { sits }) });
  if (on) cast.hide('mr-suen'); cast.hide('suen-shirt', 'pay-clerk', ...ALL); for (const g of [it.his, it.jacket, it.trolley, it.her, it.other, it.moved, it.ticket, ...it.screens]) g.visible = false; if (!on) { it.nav = null; street(t); return; }
  it.case.visible = it.flask.visible = it.torn.visible = it.paper.visible = false; const gone = it.now === 'after' && chosen(t) === 'finish'; put('pay-clerk', 0.1, -Z - 0.95, 0).bears = 'before';
  it.his.visible = !gone; it.her.visible = !gone; it.other.visible = gone; for (const g of [it.his, it.her, it.other]) g.position.set(O.x, O.y, O.z); it.jacket.position.set(O.x, O.y, O.z); shows(it.trolley, at(-3, -6.6)); shows(it.screens[0]!, at(-4.9, 5.4), EAST); shows(it.screens[1]!, at(4.7, 6.1), 0.9);
  if (it.now === 'waits') { for (const [who, x, z, f] of SITS) put(who, x, z, f, HIGH).looks = null; put('mr-suen', FIRST.x, FIRST.z, 0).looks = () => t.o.game.hero.pos; }
  if (it.now === 'duel') { put('suen-shirt', FIRST.x, FIRST.z, 0); it.jacket.visible = true; }
  if (it.now === 'sits') { sits(t); it.jacket.visible = true; }
  if (it.now === 'over') put('mr-suen', SEAT.x, SEAT.z, EAST, HIGH).looks = null;
  if (it.now === 'after') for (const [who, x, z, f] of SITS.slice(0, 3)) put(who, x, z, f, HIGH).looks = null;
}
function sits(t: Tools): void { const it = things.get(t)!; t.cast.put('suen-shirt', { ...at(SEAT.x, SEAT.z), facing: EAST, sits: HIGH }).looks = null; it.ticket.visible = true; }
/** outside: in the queue before it, on the stair after it if he lives, and by himself if it was never taken on */
function street(t: Tools): void {
  const it = things.get(t)!, { cast } = t, { quests } = t.o.visit, step = quests.on(ID) ? quests.step(ID)?.id ?? null : null, late = quests.late(ID), lives = quests.done(ID) && chosen(t) !== 'finish', before = step === 'queue' || (step === null && !quests.done(ID) && !late && quests.open(t.quest));
  it.case.visible = it.flask.visible = it.torn.visible = false; if (!before && !late && !lives) { if (step !== 'room' || it.gone) cast.hide('mr-suen'); return; }
  const p = before ? QUEUE : STAIR, s = cast.put('mr-suen', { ...p.at, facing: p.facing }), side = p.facing + PI / 2; s.bears = 'before'; shows(it.case, { x: p.at.x + Math.sin(side) * 0.36, y: p.at.y, z: p.at.z + Math.cos(side) * 0.36 }, p.facing); it.flask.visible = lives; if (late) shows(it.torn, { ...p.at, x: p.at.x + Math.sin(p.facing) * 0.45, z: p.at.z + Math.cos(p.facing) * 0.45 });
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
/** what he has in his two hands goes with them */
function between(t: Tools, who: string, g: THREE.Group, flat = false): void { const { body: { sockets }, facing } = t.cast.get(who); sockets.gripL.getWorldPosition(A); sockets.gripR.getWorldPosition(B); g.position.copy(A.add(B).multiplyScalar(0.5)); g.rotation.set(0, facing, 0); if (flat) g.rotateX(-0.9); }
/** he bends his back a little, and his head */
function bow(t: Tools, who: string, k: number): void { if (k <= 0.01 || !t.cast.has(who)) return; const { bones, rig: { id } } = t.cast.get(who).body; for (const [bone, by] of [[id.chest, 0.2], [id.neck, 0.45]] as const) { bones[bone].quaternion.multiply(Q.setFromEuler(E.set(by * k, 0, 0))); bones[bone].updateMatrixWorld(true); } }

// ---------------------------------------------------------------- how they move
/** one after the other: each says once a tick whether it is over */
type Beat = (dt: number, s: number) => boolean;
interface Goes { tick(dt: number): void; readonly over: boolean }
function goes(all: readonly Beat[]): Goes { let i = 0, s = 0; return { tick(dt) { if (i >= all.length) return; s += dt; if (all[i]!(dt, s)) { i++; s = 0; } }, get over() { return i >= all.length; } }; }
const walks = (t: Tools, who: string, x: number, z: number, facing: number, pace = 1): Beat => { let off = false; return () => { const s = t.cast.get(who); if (!off) { off = true; const p = at(x, z); s.goes(p.x, p.z, facing, pace); return false; } return !s.walking; }; };
const rests = (secs: number): Beat => (_, s) => s >= secs, does = (f: () => void): Beat => () => { f(); return true; };
/** up from a chair or down on it: `to` is the floor before it */
const chairs = (t: Tools, who: string, from: { x: number; z: number }, to: { x: number; z: number }, facing: number, down: boolean): Beat => (_, s) => { const him = t.cast.get(who), k = Math.min(1, s / 0.5), q = down ? k : 1 - k, p = at(to.x + (from.x - to.x) * q, to.z + (from.z - to.z) * q); him.put(p.x, p.z, facing); him.pos.y = O.y; him.st.mode = down ? 'sit' : 'move'; if (down) him.st.seat = HIGH; return k >= 1; };

const inn = (t: Tools) => ({ id: `${ID} in`, at: DOOR, reach: 1.7, word: 'Go in', press: () => things.get(t)!.room.moves({ at: COMES, facing: PI }) });
const out = (t: Tools, then: () => void) => ({ id: `${ID} out`, at: GOES, reach: 1.6, word: 'Go out', press: () => things.get(t)!.room.leaves({ at: OUT.at, facing: OUT.facing }, then) });

/** he goes up before him, past the others, and waits at the door */
const WAY: readonly Vec[] = [mark(3, -0.3, 1.9, 0).at, mark(4, -2.2, 2.2, 0).at, mark(4, 0.2, 2.2, 0).at, mark(5, -2.4, 1.9, 0).at, mark(5, -1.1, 0.3, 0).at, mark(5, -1.1, -2.6, 0).at, mark(5, -0.2, -4.4, 0).at];
function up(t: Tools): Act {
  const it = things.get(t)!, { cast } = t, in_ = inn(t); let i = 0;
  return {
    tick() {
      if (it.gone || it.room.on || !cast.has('mr-suen')) return; const s = cast.get('mr-suen'); it.case.visible = false; if (s.walking) return;
      if (i < WAY.length) { const q = WAY[i++]!; s.bears = null; s.goes(q.x, q.z, OUT.facing, 1.35); } else s.bears = 'before';
    },
    offers: () => (it.room.on ? [] : [in_]), to: () => (it.room.on ? COMES : DOOR), count: () => null,
  };
}

/** He takes his time, and he is as hard as two of them, for he is alone */
const POLITE: OwnKind = { ...OWN.knives!, name: 'Mr Suen', hp: OWN.knives!.hp * 2.2, speed: OWN.knives!.speed * 0.72 };
function sends(t: Tools, as: { den: string; committed: true }): Foe {
  const it = things.get(t)!, { fight, game } = t.o, has = t.cast.has('suen-shirt') ? t.cast.get('suen-shirt') : null, from = has ? { ...has.pos } : at(FIRST.x, FIRST.z), f = fight.spawn('cleaver_boy', shownLevel(t.quest), { ...from, y: O.y + 0.03 }, { own: POLITE, facing: has?.facing ?? 0, nav: it.nav ?? undefined, ...as });
  t.cast.hide('suen-shirt'); it.foe = f; const b = it.body?.takes(f); if (b) game.wears(f, { group: b.body.group, draw: (dt, him) => b.draw(dt, him, '') }); return f;
}
/** what the rules move: the screen he pushes across, the trolley down the aisle, the chair behind him */
const HUES = { screen: 0xd9ddd2, trolley: 0xc9d2d2, chair: 0x9a7a4c } as const;
function moves(t: Tools, show: Show, side: Side, dt: number): void {
  const it = things.get(t)!, of = (hue: number) => show.things.find((q) => q.hue === hue), cross = it.screens[0]!, s = of(HUES.screen), r = of(HUES.trolley), c = of(HUES.chair);
  if (s) { shows(cross, side.world({ ...s.at, y: 0 }), side.facing(s.turn ?? 0)); cross.scale.x = Math.max(0.08, s.size[0] / 1.9); } else { cross.scale.x = 1; shows(cross, at(-4.9, 5.4), EAST); }
  // (it goes back along the glass, slowly, and is in nobody's way there)
  if (r) { shows(it.trolley, side.world({ ...r.at, y: 0 })); it.rolled = 0; } else if (it.trolley.position.z > O.z - 6.5 && (it.rolled += dt) > 1.6) { const q = it.trolley.position; q.x += (O.x + 4.85 - q.x) * Math.min(1, dt * 1.5); q.z -= dt * 2.4; }
  if (c) { const p = side.world({ ...c.at, y: 0 }); if (!it.moved.visible) it.moved.rotation.y = hash2(Math.round(p.x * 90), 3) * 6; it.moved.visible = true; it.moved.position.set(p.x, O.y, p.z); } else it.moved.visible = false;
}
function duel(t: Tools): Act {
  const it = things.get(t)!, { room, side } = it, { cast, o } = t, in_ = inn(t); let act = side.act(), first: Goes | null = null, after: Goes | null = null, leave: Goes[] = [];
  /** he asks, and they go; meanwhile he folds his jacket */
  const asks = (): Goes => {
    if (it.now !== 'waits') return goes([rests(0.8)]); t.scene('room'); t.cue('opens-the-door');
    leave = SITS.map(([who, x, z, f], i) => { const to = { x: x + Math.sin(f) * 0.75, z: z + Math.cos(f) * 0.75 }, aside = i % 2 ? 0.45 : -0.45; return goes([rests(2.1 + i * 0.35), chairs(t, who, { x, z }, to, f, false), ...(i === 3 ? [walks(t, who, 2.4, 4.6, 0, 1.7)] : [walks(t, who, -2.6, 4.6 - i * 0.2, 0, 1.6)]), walks(t, who, aside, 7.3, 0, 1.6), does(() => { cast.hide(who); if (i === 1) o.game.sound('door', at(0, Z)); })]); });
    return goes([
      rests(2.4), walks(t, 'mr-suen', UP.x, UP.z, -EAST, 1.2), rests(0.9), does(() => { const { pos, facing } = cast.get('mr-suen'); cast.put('suen-shirt', { x: pos.x, z: pos.z, y: pos.y, facing }).looks = null; cast.hide('mr-suen'); it.jacket.visible = true; o.game.sound('cloth', pos); }), rests(0.5), walks(t, 'suen-shirt', FIRST.x, FIRST.z, 0, 1.2),
      (_, s) => { it.bows = Math.sin(Math.min(1, s / 1.4) * PI); return s > 1.4 && leave.every((l) => l.over) && t.quiet; }, does(() => { it.bows = 0; it.now = 'duel'; }),
    ]);
  };
  /** he is down on one knee, and gets up as far as his chair */
  const falls = (): Goes => {
    const p = it.last ?? { ...at(-1, 0), facing: 0 }, him = () => cast.get('suen-shirt');
    return goes([
      does(() => { if (it.foe) o.fight.remove(it.foe); it.foe = null; const s = cast.put('suen-shirt', { x: p.x, z: p.z, y: O.y, facing: p.facing }); s.looks = null; s.st.mode = 'down'; s.st.down = { t: 1, knee: true }; }), rests(2.2), does(() => { him().st.mode = 'move'; him().st.down = null; }),
      walks(t, 'suen-shirt', UP.x, UP.z, EAST, 0.62), rests(0.3), chairs(t, 'suen-shirt', SEAT, UP, EAST, true), does(() => { it.now = 'sits'; sits(t); t.scene('window'); t.cue('drags-a-foot'); }), rests(1.2),
    ]);
  };
  return {
    tick(dt) {
      // (whoever is put elsewhere, beaten or not, finds the two of them alone when he comes in again, and it begins anew)
      if (!room.on) { if (first) { if (it.now !== 'waits') it.now = 'duel'; it.beaten = false; it.foe = null; it.bows = 0; first = after = null; leave = []; act.end?.(); act = side.act(); t.scene(null); } return; } if (room.busy) return;
      it.nav ??= new GridNav(o.fight.phys, { min: at(-X, -Z, -0.4), max: at(X, Z, 1.8) }); first ??= asks(); first.tick(dt); for (const l of leave) l.tick(dt); if (!first.over) return;
      if (it.foe?.alive) it.last = { x: it.foe.pos.x, z: it.foe.pos.z, facing: it.foe.facing }; if (it.beaten) { after ??= falls(); after.tick(dt); if (!after.over) return; } act.tick?.(dt);
    },
    draw: (dt) => { if (room.on && first?.over) act.draw?.(dt); }, offers: () => (room.on ? act.offers?.() ?? [] : [in_]), to: () => (room.on ? (it.foe?.alive ? it.foe.pos : at(FIRST.x, FIRST.z)) : DOOR), count: () => null, end: () => { act.end?.(); if (it.foe) o.fight.remove(it.foe); it.foe = null; it.moved.visible = false; },
  };
}
/** until he has answered: he sits there, and may be spoken to */
function suen(t: Tools): Act {
  const it = things.get(t)!, { o } = t, in_ = inn(t), knees = at(UP.x, UP.z), talk = { id: `${ID} asks`, at: knees, reach: 2.4, word: 'Talk', press: () => says() }; let told = false;
  const says = (): void => { if (told) return; told = t.talks(`${ID}/forty-seven`, () => { told = false; if (o.visit.quests.step(ID)?.id === 'suen') t.done(); }); };
  return { tick() { if (it.room.on && !it.room.busy && !told && t.quiet && o.calm && o.near(knees, 5)) says(); }, offers: () => (!it.room.on ? [in_] : told ? [] : [talk]), to: () => (it.room.on ? knees : DOOR), count: () => null };
}
/** he holds on to the chairs as far as the window, counts it out, and asks for a receipt; then there is another paper */
function paid(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t, in_ = inn(t), there = at(PAYS.x, PAYS.z), who = 'suen-shirt'; let all: Goes | null = null, told = false;
  const says = (): void => { if (!told) told = t.talks(`${ID}/paid`, () => t.done()); }, talk = { id: `${ID} paid`, at: there, reach: 3, word: 'Talk', press: says }, hear = (id: string): Beat => does(() => o.game.sound(id, at(0, -Z, 1)));
  const way = (): Goes => goes([
    rests(0.5), does(() => { it.ticket.visible = false; }), chairs(t, who, SEAT, UP, EAST, false), walks(t, who, -4.0, -3.4, PI, 0.55), rests(0.7), walks(t, who, -3.9, -5.2, PI, 0.55), rests(0.6), walks(t, who, PAYS.x, PAYS.z, PI, 0.6), rests(0.6), hear('rustle'), rests(0.55), hear('rustle'), rests(0.55), hear('rustle'), rests(0.7), hear('table_tap'), rests(0.9),
    // (his jacket on again, he turns round to him)
    does(() => { cast.hide(who); const s = cast.put('mr-suen', { ...there, facing: PI }); s.looks = () => o.game.hero.pos; s.goes(there.x + 0.03, there.z + 0.03, 0, 0.5); it.jacket.visible = false; }), hear('cloth'), rests(1.2),
  ]);
  return {
    tick(dt) { if (!it.room.on) { all = null; told = false; return; } if (it.room.busy || told) return; (all ??= way()).tick(dt); if (all.over && o.calm && o.near(there, 4.5)) says(); },
    offers: () => (!it.room.on ? [in_] : all?.over && !told ? [talk] : []), to: () => (it.room.on ? there : DOOR), count: () => null,
  };
}
const say = (t: Tools, scene: string, cue: string): void => { t.scene(scene); t.cue(cue); };

export const story: Story = {
  quest: ID, giver: 'mr-suen', roles: ROLES, early: { at: { ...QUEUE.at, facing: QUEUE.facing }, says: 'Not today, I’m afraid. Do come again.' }, rests: ['white-wards.pumps'], places: { 'clinic-queue-stair': QUEUE.at, 'clinic-waiting-room': COMES, 'mr-suen-queue': QUEUE.at, 'mr-suen-chair': at(UP.x, UP.z) },
  stands: { [`${ID}/queue`]: { at: LISTENS, facing: Math.atan2(QUEUE.at.x - LISTENS.x, QUEUE.at.z - LISTENS.z) }, [`${ID}/forty-seven`]: { at: at(-3.2, -0.6, 0.03), facing: Math.atan2(-1.55, -1.1) }, [`${ID}/paid`]: { at: at(1.2, -5.9, 0.03), facing: Math.atan2(-1.05, -1.35) } },
  ways: { giver: [mark(0, -2.4, 2.6, 0).at, mark(1, -1, 2.6, 0).at, mark(2, -1, 2.6, 0).at, QUEUE.at], room: [QUEUE.at, ...WAY.slice(1, 6), DOOR] },
  acts: { room: up, duel, suen, paid },
  async begin(t) {
    const { props, cast } = t, { extras } = t.o.game, shell = props.add(room, O), add = (draw: (s: Shape) => void): THREE.Group => props.add(draw, O), bed = bedAt(THIRD), chair = [SEAT.x, 0, SEAT.z] as const;
    const it = {
      his: add((s) => s.at(chair, 90, () => seat(s))), jacket: add((s) => s.at(chair, 90, () => jacket(s))), screens: [add(screen), add(screen)], trolley: add(trolley), moved: add(seat), case: add(small), paper: add(paper), ticket: add(ticket), flask: add(flask), torn: add(torn),
      her: add((s) => s.at(bed, 180, () => { sleeps(s, 2, HAIRS[1], true); slippers(s, 2, true); })), other: add((s) => s.at(bed, 180, () => { sleeps(s, 3, HAIRS[0]); slippers(s, 8); })), nav: null, body: null, foe: null, now: 'waits', rolled: 0, beaten: false, last: null, gone: false, bows: 0, heard: false,
    } as unknown as Things; things.set(t, it);
    it.room = new Inside(t, { door: GOES, solids, shows: [shell], holds, turned: () => dress(t), lamp: () => ({ at: at(0.4, 0, 2.95), power: 6, reach: 12 }),
      // the tubes before his chair, by the door, before the pay window, and in the ward behind the glass: colder there
      burns: () => [[-1.9, -1.5, 64, HALL], [0.6, 4.5, 50, HALL], [1.6, -5.6, 44, HALL], [9.1, -1.2, 50, WARD]].map(([x, z, power, colour]) => ({ at: [O.x + (x as number), O.y + 2.85, O.z + (z as number)] as const, colour: colour as RGB, power: power as number })) });
    // (its first word and its last are said by this file, for more comes before and after them than the fight)
    it.side = await Side.make(t, { game: `${ID}/duel`, at: O, near: 30, keeps: true, data: { room: [X - 0.4, Z - 0.5], chairs: [], cues: { opens: `${ID} begins`, end: `${ID} ends` } }, sends: (_, as) => sends(t, as), cue: (name) => { if (name === `${ID} ends`) it.beaten = true; }, shows: (show, side, dt) => moves(t, show, side, dt) });
    cast.changes('mr-suen', 'suen-shirt'); if (!t.o.visit.quests.done(ID)) { const role = ROLES['suen-shirt']!, b = new FoeBody({ kind: POLITE, id: 0, struck: null } as unknown as Foe, 'npc', role, await partsOf(role)); await props.fighter(b.body.group); it.body = b; }
    const keep = {
      tick() { it.room.tick(); const { quests } = t.o.visit; if (it.heard || it.room.on || !cast.has('mr-suen') || !t.o.near(STAIR.at, 4)) return; if (quests.late(ID)) { it.heard = true; say(t, 'late', 'on-the-stair'); } else if (quests.done(ID)) { it.heard = true; say(t, 'week-later', 'passing-by'); } },
      draw() {
        const { line } = t.o.game; it.paper.visible = !t.o.visit.quests.done(ID) && !it.room.on && cast.has('mr-suen') && ['something', 'they', 'together'].includes(line ?? ''); if (it.paper.visible) between(t, 'mr-suen', it.paper, true);
        if (it.flask.visible && cast.has('mr-suen')) between(t, 'mr-suen', it.flask); if (it.ticket.visible && cast.has('suen-shirt')) between(t, 'suen-shirt', it.ticket); bow(t, 'suen-shirt', it.bows); if (it.now === 'over' && it.room.on) bow(t, 'mr-suen', 1.15);
      },
      stop() {},
    };
    extras.add(keep); stops.set(t, () => { extras.delete(keep); it.side.stop(); it.room.stop(); });
  },
  sets(t, step) {
    const it = things.get(t)!, done = t.o.visit.quests.done(ID); it.beaten = false; it.bows = 0; it.heard = false;
    // (what stands there already goes on standing there: the step only changes what he may do)
    const next: State = done ? 'after' : step === 'suen' || step === 'paid' ? 'sits' : 'waits'; if (it.room.on && (done || (next === 'sits' && it.now === 'sits') || (step === 'duel' && it.now === 'waits'))) return;
    it.now = next; if (step === 'room' && t.cast.has('mr-suen')) { it.gone = false; return; } it.gone = step === 'room'; dress(t);
  },
  after(t, fresh) {
    const it = things.get(t)!, { cast, o } = t, in_ = inn(t), shot = chosen(t) === 'finish', back: Goes[] = []; let time = 0, bend = 0, said = false, leg: 'dark' | 'light' | 'stays' | 'later' = !fresh || !it.room.on ? 'later' : shot ? 'dark' : 'stays';
    const out_ = out(t, () => { leg = 'later'; it.now = 'after'; t.scene(null); dress(t); });
    if (leg === 'dark') {
      // it gets dark, and there is one short sound. When it is light again they are let in: a man on a chair with his jacket on, his feet together. They look at their own
      const work = async (): Promise<void> => { const waits = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); }); await waits(500); o.game.sound('steel_snap', at(SEAT.x, SEAT.z, 1)); await waits(1100); it.now = 'over'; dress(t); it.jacket.visible = false; o.game.put({ at: at(1.6, 1.2, 0.03), facing: Math.atan2(-6.3, -2.9) }); };
      void Promise.resolve(o.covered?.(work) ?? work()).finally(() => { leg = 'light'; if (!it.room.on) return; t.scene('forty-eight'); o.game.sound('door', at(0, Z)); for (const [i, who] of BACK.entries()) { cast.put(who, { ...at([-0.5, 0.45, 0][i]!, 7.2), facing: PI }).looks = null; back.push(goes([rests(i * 0.7), walks(t, who, [-1.9, -0.7, 0.4][i]!, [3.4, 4.1, 5][i]!, PI + 0.55, 1.1)])); } });
    }
    return {
      tick(dt) {
        if (leg === 'later' && it.room.on && shot && !said && o.near(at(0, -Z), 5)) { said = true; say(t, 'week-later', 'passing-by'); }
        if (leg !== 'light' || !it.room.on) return; time += dt; for (const b of back) b.tick(dt); if (back.every((b) => b.over)) bend = Math.min(1, bend + dt * 0.9); if (time > 4.2 && !said) { said = true; t.cue('let-in-again'); }
      },
      draw() { if (leg === 'light' && it.room.on) for (const who of BACK) bow(t, who, bend); },
      offers: () => (leg === 'dark' ? [] : it.room.on ? [out_] : [in_]), to: () => null,
    };
  },
  end(t) { stops.get(t)?.(); },
};
