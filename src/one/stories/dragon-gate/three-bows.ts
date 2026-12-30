// Three Bows. Behind the last door of a house that is being cleared two people are getting married, and the groom's own squad comes up the stair to free
// him. He holds the landing while the bows are called, or opens the door and lets them see. The landing is closed all round and hangs high over the
// square's middle (the houses are solid, and over their roofs the district ends): solid and drawn only while he is in it (zone/stories/inside.ts), so nobody
// sees it from below. Its floor is y 0 here, the door in the north.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { type BoxCol, turn } from '../../../core/physics';
import { CREW, SERGEANT } from '../../../foes/clips/crew';
import type { Foe } from '../../../foes/foe';
import { OWN, send } from '../../../foes/kinds';
import type { OwnKind } from '../../../foes/mind';
import { GridNav } from '../../../foes/nav';
import { hairOf } from '../../../hero/cuts';
import type { Outfit, RGB } from '../../../hero/garments';
import { plate } from '../../../look/doors/doors';
import type { Paint, Shape } from '../../../look/parts/shape';
import { ball, BRASS, can, CHINA, cloth, dyed, p, plain, RED_WOOD, soft, turned, WOOD } from '../../../look/things/make';
import { FoeBody } from '../../../yard/bodies';
import { partsOf } from '../../../yard/parts';
import { Inside } from '../../../zone/stories/inside';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { chair, table } from '../../../zone/stories/things';

const PI = Math.PI, ID = 'three-bows';
/** the landing's middle; and the street door of the square's house w5, with the spot before it */
const O: Vec = { x: 1, y: 268.5, z: 110 }, at = (x: number, z: number, y = 0): Vec => ({ x: O.x + x, y: O.y + y, z: O.z + z });
const DOOR: Vec = { x: -18.4, y: 250.05, z: 125.7 }, BEFORE: Vec = { x: -17.5, y: 250.05, z: 125.7 }, OUT = PI / 2;
/** the landing: half its width, its two ends and its height; the door; the stair down; the room behind the door */
const W = 3.8, N = -3.1, S = 6.2, H = 2.9, GAP = 0.75, HEAD = 2.2, FLIGHT = 1.3, STEPS = 8, RISE = 0.175, TREAD = 0.28, FOOT = S + STEPS * TREAD, LOW = -STEPS * RISE, END = FOOT + 1.5, ROOM = { x: 3, z: -7.4, h: 2.7 };
/** where he comes up, and where he turns to go down */ const TOP = at(0, 5), DOWN = at(0, S + 0.2);
/** where the landing's lamps hang (z) */ const LAMPS = [0.6, 4.6] as const;
const spot = (x: number, z: number, y: number): readonly [number, number, number] => [O.x + x, O.y + y, O.z + z];
const holds = (q: Vec): boolean => Math.abs(q.x - O.x) < W + 0.6 && q.z > O.z + ROOM.z - 0.5 && q.z < O.z + END + 0.5 && q.y > O.y + LOW - 0.8 && q.y < O.y + H + 1;

// ---------------------------------------------------------------- who
const INK: RGB = [0.028, 0.03, 0.036], HAIR: RGB = [0.014, 0.012, 0.012], GREY: RGB = [0.3, 0.29, 0.28], RED: RGB = [0.34, 0.018, 0.02], GOLD: RGB = [0.36, 0.22, 0.05], SHOE: RGB = [0.02, 0.017, 0.015];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: 0.012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const red = (hem: number, sleeve: number): Outfit['coat'] => ({ col: RED, trim: GOLD, hem, flare: 0.06, sleeve, sash: null, belt: null });
const guest = (seed: number, sex: 0 | 1, age: number, height: number, build: number, coat: RGB, hair: Outfit['hair']): Role => ({ seed, params: { sex, age, height, build, muscle: 0, skin: 0.36 + (seed % 7) * 0.018, headScale: sex ? 1.03 : 1.01, face: { fat: build * 0.6, brow: sex ? -0.4 : 0.2, jawWidth: sex ? -0.3 : 0.3 } }, outfit: wears(coat, sex ? 0.6 : 0.45, 1.85, hair) });
const GUESTS: Readonly<Record<string, Role>> = {
  'guest-1': guest(8811, 1, 63, 1.55, 0.3, [0.07, 0.09, 0.12], { col: GREY, style: 'bun' }), 'guest-2': guest(8832, 0, 58, 1.68, 0.4, [0.05, 0.05, 0.055], { col: [0.12, 0.115, 0.11], style: 'short', cut: 'parted' }), 'guest-3': guest(8853, 1, 36, 1.6, -0.1, [0.05, 0.12, 0.09], { col: HAIR, style: 'bun' }),
  'guest-4': guest(8874, 0, 40, 1.72, -0.2, [0.13, 0.1, 0.06], { col: HAIR, style: 'short' }), 'guest-5': guest(8895, 1, 24, 1.62, -0.3, [0.2, 0.1, 0.13], { col: HAIR, style: 'long' }), 'guest-6': guest(8916, 0, 69, 1.63, -0.2, [0.09, 0.075, 0.06], { col: GREY, style: 'short' }),
};
/** three of the squad who can still stand, or sit */
const SQUAD: Readonly<Record<string, Role>> = { 'squad-1': { ...CREW[1], seed: 8937 }, 'squad-2': { ...CREW[4], seed: 8958 }, 'squad-3': { ...CREW[3], seed: 8979 } };
const GROOM: Role['params'] = { sex: 0, age: 23, height: 1.74, build: -0.15, muscle: 0.4, skin: 0.36, face: { jawWidth: 0.1, chin: 0.2, brow: 0, eyeSize: 0.2, fat: -0.1 } };
const ROLES: Readonly<Record<string, Role>> = {
  'brides-mother': { seed: 8701, params: { sex: 1, age: 56, height: 1.57, build: 0.35, muscle: 0, skin: 0.4, headScale: 1.04, face: { fat: 0.5, jawWidth: -0.2, brow: -0.5, eyeSize: 0.2, lips: 0.3, cheek: 0.2 } }, outfit: wears([0.16, 0.03, 0.045], 0.62, 1.7, hairOf('perm', 0.62), { coat: { ...red(0.62, 1.7), col: [0.16, 0.03, 0.045] } }) },
  // (his guard's trousers, and his sergeant's shirt)
  groom: { seed: 8722, params: GROOM, outfit: wears([0.42, 0.4, 0.36], 0.25, 1.9, { col: HAIR, style: 'short', cut: 'parted' }, { trousers: CREW[0].outfit.trousers, scarf: { col: RED, tail: 0.25 } }) },
  // (a week later, where he was kept out of it: a cook's apron over the same shirt)
  'groom-cooks': { seed: 8722, params: GROOM, outfit: wears([0.42, 0.4, 0.36], 0.25, 1.4, { col: HAIR, style: 'short', cut: 'parted' }, { apron: { col: [0.44, 0.43, 0.4], edge: [0.3, 0.29, 0.27] } }) },
  bride: { seed: 8743, params: { sex: 1, age: 22, height: 1.62, build: -0.3, muscle: 0, skin: 0.33, face: { jawWidth: -0.4, eyeSize: 0.3, lips: 0.3, brow: -0.5 } }, outfit: wears(RED, 0.9, 1.9, { col: HAIR, style: 'bun' }, { coat: red(0.9, 1.9), trousers: RED }) },
  'bows-old-man': { seed: 8764, params: { sex: 0, age: 77, height: 1.6, build: -0.4, muscle: -0.4, skin: 0.45, headScale: 1.05, face: { cheek: -0.3, fat: -0.3, brow: -0.1, noseLen: 0.3, eyeSize: -0.1 } }, outfit: wears([0.035, 0.04, 0.07], 0.95, 1.9, { col: [0.42, 0.41, 0.39], style: 'short' }) },
  child: { seed: 8785, params: { sex: 1, age: 6, height: 1.16, build: -0.4, muscle: -0.4, skin: 0.35, headScale: 1.2 }, outfit: wears([0.36, 0.09, 0.07], 0.55, 1.7, { col: HAIR, style: 'short' }) },
  // (he has lost his cap on the stairs)
  sergeant: { ...SERGEANT, seed: 8806, params: { ...SERGEANT.params, age: 45, height: 1.86 }, outfit: { ...SERGEANT.outfit, cap: null, hair: { col: [0.09, 0.085, 0.08], style: 'short' } } },
  ...GUESTS, ...SQUAD,
};
const HOME = ['brides-mother', 'groom', 'groom-cooks', 'bride', 'bows-old-man', 'child', ...Object.keys(GUESTS)], MEN = Object.keys(SQUAD);

// ---------------------------------------------------------------- the house
const LIME = p('plaster-mossy', [0.98, 0.93, 0.76], { grime: 0.8 }), OIL = p('plaster-teal', [0.62, 0.9, 0.76], { grime: 0.9, wet: 0.35 }), SLAB = p('concrete-stained', [0.72, 0.7, 0.66], { grime: 0.8, wet: 0.25 }), LINE = plain([0.02, 0.05, 0.04]), PAPER = plain([0.46, 0.02, 0.018]), GILT = plain([0.62, 0.38, 0.09], { wet: 0.5 }), FLAME = plain([1, 0.62, 0.22], { glow: 1 }), CREAM = p('plaster-mossy', [1.25, 1.05, 0.78], { grime: 0.35 });
type Box = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, paint: Paint];
/** all that is flat and solid: the landing, its walls with the hole for the door, and the walls beside the flight */
const boxes = (): Box[] => [
  [-W, W, -0.2, 0, N, S, SLAB], [-W, W, H, H + 0.15, N - 0.15, S, LIME], [-W - 0.15, -W, -0.2, H, N - 0.15, S + 0.15, LIME], [W, W + 0.15, -0.2, H, N - 0.15, S + 0.15, LIME],
  [-W, -GAP, 0, H, N - 0.15, N, LIME], [GAP, W, 0, H, N - 0.15, N, LIME], [-GAP, GAP, HEAD, H, N - 0.15, N, LIME], [-W, -FLIGHT, 0, H, S, S + 0.15, LIME], [FLIGHT, W, 0, H, S, S + 0.15, LIME],
  [-FLIGHT - 0.15, -FLIGHT, LOW - 0.2, H, S + 0.15, END, LIME], [FLIGHT, FLIGHT + 0.15, LOW - 0.2, H, S + 0.15, END, LIME], [-FLIGHT, FLIGHT, LOW - 0.2, LOW, FOOT, END, SLAB], [-FLIGHT - 0.15, FLIGHT + 0.15, LOW - 0.2, H, END, END + 0.15, LIME], [-FLIGHT, FLIGHT, H, H + 0.15, S, END, LIME],
  [-ROOM.x, ROOM.x, -0.2, 0, ROOM.z, N, RED_WOOD], [-ROOM.x, ROOM.x, ROOM.h, ROOM.h + 0.15, ROOM.z, N - 0.15, CREAM], [-ROOM.x - 0.15, -ROOM.x, 0, ROOM.h, ROOM.z, N - 0.15, CREAM], [ROOM.x, ROOM.x + 0.15, 0, ROOM.h, ROOM.z, N - 0.15, CREAM], [-ROOM.x, ROOM.x, 0, ROOM.h, ROOM.z - 0.15, ROOM.z, CREAM],
];
/** (under his feet the flight is one slope. And into the room one looks, and does not go: the doorway is shut to him, whatever the door does) */
const solids = (): BoxCol[] => {
  const long = FOOT - S, a = Math.atan2(-LOW, long), box = ([x0, x1, y0, y1, z0, z1]: Box): BoxCol => ({ ...at((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2), hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  return [...boxes().map(box), box([-GAP, GAP, 0, HEAD, N - 0.12, N - 0.02, LIME]), { ...at(0, S + long / 2, LOW / 2 - 0.1 / Math.cos(a)), hx: FLIGHT, hy: 0.1, hz: long / 2 / Math.cos(a), rot: turn('x', a) }];
};
function house(s: Shape): void {
  for (const [x0, x1, y0, y1, z0, z1, paint] of boxes()) s.box([x0, y0, z0], [x1, y1, z1], paint);
  for (let i = 0; i < STEPS; i++) { const z = S + i * TREAD, y = -(i + 1) * RISE; s.box([-FLIGHT, y - 0.25, z], [FLIGHT, y, z + TREAD + 0.02], SLAB, { bevel: 0.012 }); }
  // oil paint up to the shoulder with a dark line on it, on every wall of the landing
  const q = 0.012, high = 1.25, dado = (a: readonly [number, number], b: readonly [number, number]): void => { s.box([a[0], 0, a[1]], [b[0], high, b[1]], OIL); s.box([a[0], high, a[1]], [b[0], high + 0.03, b[1]], LINE); };
  dado([-W, N], [-W + q, S]); dado([W - q, N], [W, S]); dado([-W, N], [-GAP - 0.09, N + q]); dado([GAP + 0.09, N], [W, N + q]); dado([-W, S - q], [-FLIGHT, S]); dado([FLIGHT, S - q], [W, S]);
  // the frame of the last door; and four homes that are empty already, their doors shut and a number on each
  for (const e of [-1, 1]) s.box([e * GAP - 0.09, 0, N - 0.02], [e * GAP + 0.09, HEAD + 0.09, N + 0.03], WOOD, { bevel: 0.008 }); s.box([-GAP - 0.09, HEAD, N - 0.02], [GAP + 0.09, HEAD + 0.12, N + 0.03], WOOD, { bevel: 0.008 });
  for (const [i, [x, z]] of ([[-W, -0.6], [-W, 3.4], [W, -0.6], [W, 3.4]] as const).entries()) s.at([x, 0, z], x < 0 ? 90 : -90, () => { s.box([-0.52, 0, 0], [0.52, 2.12, 0.05], WOOD, { bevel: 0.01 }); s.box([-0.44, 0.02, 0.04], [0.44, 2.04, 0.075], p('metal-green', [0.7, 0.85, 0.72], { grime: 0.8 }), { bevel: 0.006 }); for (let k = 0; k < 5; k++) s.box([-0.4 + k * 0.19, 0.1, 0.075], [-0.375 + k * 0.19, 1.96, 0.095], p('metal-flaking', [0.5, 0.45, 0.4], { grime: 0.8 })); plate(s, 701 + i, 0, 1.72, 0.1, GILT, plain([0.03, 0.02, 0.02])); ball(s, [0.36, 1.02, 0.1], 0.03, BRASS); });
  // the two lamps on their wires, and the pipes in the corner
  for (const z of LAMPS) { s.tube([[0, H, z], [0, 2.52, z]], 0.007, LINE, 5); turned(s, [0, 2.36, z], [[0.21, 0], [0.09, 0.12], [0.03, 0.17]], p('metal-green', [0.8, 0.95, 0.85]), 18); turned(s, [0, 2.31, z], [[0, 0], [0.035, 0.015], [0.045, 0.05], [0.025, 0.09]], plain([1, 0.82, 0.5], { glow: 1 }), 12); }
  for (const x of [-W + 0.08, -W + 0.19]) s.tube([[x, 0, S - 0.1], [x, H, S - 0.1]], 0.035, p('metal-flaking', [0.45, 0.4, 0.36], { grime: 0.8 }), 8);
  // the room: a red cloth with the word on it, the table under it with candles and oranges
  cloth(s, (u, v) => [-1.5 + u * 3, 2.45 - v * 1.6, ROOM.z + 0.05 + Math.sin(u * 40) * 0.012 * v], 40, 6, dyed(RED), { wide: 3, tall: 1.6 }); s.at([0, 1.72, ROOM.z + 0.085], 0, () => joy(s, 0.82, GILT));
  s.box([-1.1, 0.8, ROOM.z + 0.15], [1.1, 0.86, ROOM.z + 0.75], RED_WOOD, { bevel: 0.01 }); s.box([-1.08, 0.3, ROOM.z + 0.72], [1.08, 0.8, ROOM.z + 0.745], dyed(RED)); for (const x of [-1.02, 1.02]) s.box([x - 0.04, 0, ROOM.z + 0.2], [x + 0.04, 0.8, ROOM.z + 0.28], RED_WOOD);
  for (const x of [-0.85, -0.6, 0.6, 0.85]) { can(s, [x, 0.86, ROOM.z + 0.42], 0.026, 0.24, plain([0.5, 0.03, 0.025], { wet: 0.4 }), 10); ball(s, [x, 1.125, ROOM.z + 0.42], 0.018, FLAME, 8, 1.9); }
  turned(s, [0, 0.86, ROOM.z + 0.45], [[0.09, 0], [0.17, 0.05], [0.16, 0.055], [0, 0.03]], CHINA, 16); for (const [x, y, z] of [[-0.07, 0.93, 0], [0.07, 0.93, 0.02], [0, 0.93, -0.07], [0, 1.02, -0.01]] as const) ball(s, [x, y, ROOM.z + 0.45 + z], 0.055, plain([0.62, 0.22, 0.02], { wet: 0.4 }), 10);
  for (const x of [-1.9, 1.9]) { s.tube([[x, ROOM.h, ROOM.z + 1.6], [x, 2.35, ROOM.z + 1.6]], 0.005, LINE, 4); turned(s, [x, 2, ROOM.z + 1.6], [[0.05, 0], [0.17, 0.09], [0.19, 0.18], [0.17, 0.27], [0.05, 0.36]], plain([0.75, 0.06, 0.03], { glow: 0.55 }), 16); }
}
/** the word for a wedding, joy twice side by side, cut out of one sheet: `size` high, its middle at the origin, its face to +z */
function joy(s: Shape, size: number, paint: Paint): void {
  const k = size / 10, bar = (x0: number, x1: number, y: number, w = 0.62): void => s.box([x0 * k, (y - w / 2) * k, 0], [x1 * k, (y + w / 2) * k, 0.006], paint), post = (x: number, y0: number, y1: number, w = 0.62): void => s.box([(x - w / 2) * k, y0 * k, 0], [(x + w / 2) * k, y1 * k, 0.006], paint);
  const mouth = (c: number, y0: number, y1: number, h: number): void => { bar(c - h, c + h, y0); bar(c - h, c + h, y1); post(c - h + 0.31, y0, y1); post(c + h - 0.31, y0, y1); };
  for (const c of [-2.45, 2.45]) { bar(c - 2.2, c + 2.2, 4); post(c, 2.7, 5); bar(c - 1.6, c + 1.6, 2.7); mouth(c, 0.5, 1.8, 1.5); post(c - 0.9, -0.95, 0); post(c + 0.9, -0.95, 0); mouth(c, -4.4, -2.5, 1.6); }
  // (the one long stroke that holds the two together)
  bar(-4.9, 4.9, -1.2);
}
/** the leaf, hung at the origin and shut along +x: red paper on it, on its point, with the word */
function leaf(s: Shape): void {
  const w = GAP * 2 - 0.02; s.box([0.01, 0.015, -0.05], [w, HEAD - 0.01, 0], p('metal-green', [0.75, 0.42, 0.32], { grime: 0.55 }), { bevel: 0.008 }); for (const [y0, y1] of [[0.16, 0.92], [1.08, 2.04]] as const) s.box([0.17, y0, 0], [w - 0.16, y1, 0.012], p('metal-green', [0.68, 0.36, 0.28], { grime: 0.6 }), { bevel: 0.006 });
  s.at([w / 2, 1.55, 0.016], 0, () => s.at([0, 0, 0], 0, () => s.box([-0.25, -0.25, 0], [0.25, 0.25, 0.003], PAPER), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), PI / 4))); s.at([w / 2, 1.55, 0.02], 0, () => joy(s, 0.36, GILT));
  s.box([w - 0.13, 0.96, 0], [w - 0.05, 1.12, 0.012], BRASS); s.tube([[w - 0.09, 1.05, 0.01], [w - 0.09, 1.05, 0.055], [w - 0.2, 1.05, 0.06]], 0.011, BRASS, 8);
}
/** eleven pairs of slippers, a child's sandals, and one pair of guard's boots, polished that day: along the wall beside the door, toes to it */
function shoes(s: Shape): void {
  const hues: RGB[] = [[0.3, 0.05, 0.05], [0.06, 0.08, 0.14], [0.13, 0.09, 0.05], [0.05, 0.12, 0.09], [0.2, 0.14, 0.05], [0.09, 0.05, 0.1]], sole = plain([0.04, 0.034, 0.03]);
  for (let i = 0; i < 13; i++) {
    const x = 1.02 + i * 0.212, boot = i === 0, small = i === 12, long = boot ? 0.3 : small ? 0.16 : 0.24 + (i % 3) * 0.01, wide = boot ? 0.1 : small ? 0.055 : 0.08, z = N + 0.07 + long / 2, paint = boot ? plain([0.012, 0.012, 0.013], { wet: 1 }) : dyed(small ? [0.34, 0.12, 0.1] : hues[i % 6]);
    for (const e of [-1, 1]) s.at([x + e * wide * 0.56, 0, z], ((i * 7 + (e > 0 ? 3 : 0)) % 7) - 3, () => { s.box([-wide / 2, 0, -long / 2], [wide / 2, boot ? 0.028 : 0.016, long / 2], sole, { bevel: 0.007 }); if (boot) { soft(s, [0, 0.02, -0.06], [wide * 0.98, 0.085, 0.17], paint, 1); soft(s, [0, 0.02, 0.075], [wide * 0.92, 0.24, 0.13], paint, 2, 12, 3.4); } else soft(s, [0, 0.004, -long * 0.2], [wide * 0.98, small ? 0.035 : 0.05, long * 0.56], paint, i); });
  }
}
/** the ribbon the two of them hold, one at each end */
const ribbon = (s: Shape): void => { cloth(s, (u, v) => [-0.42 + u * 0.84, 0.95 - Math.sin(u * PI) * 0.17 - v * 0.07, 0.02 * Math.sin(u * 9)], 16, 2, dyed([0.39, 0.02, 0.02]), { wide: 0.84, tall: 0.07 }); soft(s, [0, 0.69, 0], [0.13, 0.12, 0.1], dyed([0.39, 0.02, 0.02]), 3); };
/** in her lap: a dish under a cloth, tied up to be carried */
const dish = (s: Shape): void => { turned(s, [0, 0, 0], [[0.07, 0], [0.13, 0.05], [0.125, 0.055], [0, 0.04]], CHINA, 16); soft(s, [0, 0.04, 0], [0.22, 0.07, 0.22], dyed([0.5, 0.46, 0.38]), 4); for (const x of [-0.03, 0.03]) soft(s, [x, 0.1, 0], [0.06, 0.035, 0.035], dyed([0.5, 0.46, 0.38]), 5); };
/** what he has before him: a table with a tray on it, plates in two heaps and one by itself */
function plates(s: Shape): void {
  table(s, 0.8); s.box([-0.3, 0.74, -0.2], [0.3, 0.752, 0.2], p('metal-green', [1.1, 1.05, 0.95], { grime: 0.3 }), { bevel: 0.004 }); for (const [x, z, n] of [[-0.15, -0.03, 7], [0.13, -0.05, 4], [0.05, 0.1, 1]] as const) for (let i = 0; i < n; i++) turned(s, [x, 0.753 + i * 0.013, z], [[0.05, 0], [0.095, 0.014], [0.09, 0.017], [0, 0.007]], CHINA, 18);
}
/** what nine men leave on a landing */
function blood(s: Shape): void {
  const wet = plain([0.05, 0.003, 0.003], { wet: 1 }); for (const [x, z, r] of [[-2.6, 2.2, 0.26], [-2.35, 2.55, 0.1], [1.8, 4.4, 0.2], [0.5, 5.3, 0.14], [0.35, 5.75, 0.09], [-0.9, 1.1, 0.12], [2.9, 1.9, 0.17]] as const) turned(s, [x, 0.001, z], [[r, 0], [r * 0.9, 0.003], [0, 0.003]], wet, 11);
  for (let i = 0; i < 5; i++) turned(s, [0.3 - i * 0.05, -(i + 1) * RISE + 0.001, S + (i + 0.5) * TREAD], [[0.07 - i * 0.008, 0], [0, 0.003]], wet, 9);
}

// ---------------------------------------------------------------- what is there now
interface Things { room: Inside; leaf: THREE.Group; shoes: THREE.Group; ribbon: THREE.Group; blood: THREE.Group; seat: THREE.Group; /** how far the door stands open, 0 to 1, and how far it shall */ ajar: number; wants: number; /** which of its pictures is shown while he is in it */ now: 'before' | 'shown' | 'kept' | 'after'; /** how low the two bow, 0 to 1 */ bows: number;
  /** a week later, by the street door: he comes back, and did not see it end just now */ week: boolean; chair: THREE.Group; dish: THREE.Group; plates: THREE.Group;
  /** his own helmet, and the one of them who throws it */ helmet: THREE.Group; bare: FoeBody | null; throws: Throws | null;
  /** the fight for the door, and him who leads it: as he comes first, and without his cap */ side: Side; /** the ground his men know, made when he is in it: the city's own ends in the street */ nav: GridNav | null; leads: FoeBody[]; led: Foe | null; /** he has answered, and what came of it stands there already */ told: boolean }
const things = new WeakMap<Tools, Things>(), /** (he may leave before it is all there) */ stops = new WeakMap<Tools, () => void>();
const chosen = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'door') ?? null;
/** a week later: beside the street door her mother sits with a dish for him, or he himself puts plates on a tray */
const WEEK: Vec = { x: -17.9, y: DOOR.y, z: 123.7 };
function week(t: Tools, on: boolean): void {
  const it = things.get(t)!, { cast } = t, open = chosen(t) === 'open', { x, z } = WEEK; it.chair.visible = it.dish.visible = on && open; it.plates.visible = on && !open; if (!on) return;
  if (open) { const y = cast.floor(x, z, DOOR.y); /* (said, or he looks for it where she stood last: on the landing) */ cast.put('brides-mother', { x, y, z, facing: OUT, sits: 0.46 }).bears = 'before'; it.chair.position.set(x, y, z); it.dish.position.set(x + 0.24, y + 0.6, z); }
  // (it is his line, whichever of the two bodies says it: it is heard from where the first one is)
  else { const y = cast.floor(x, z, DOOR.y), first = cast.get('groom'); first.put(x, z, OUT); first.pos.y = y; cast.put('groom-cooks', { x, y, z, facing: OUT }).bears = 'before'; it.plates.position.set(x + 0.68, cast.floor(x + 0.68, z, DOOR.y), z); }
}
/** who and what stands there: only while he is in it, for otherwise they would stand in the sky */
function dress(t: Tools): void {
  const it = things.get(t)!, { cast } = t, on = it.room.on, put = (who: string, x: number, z: number, facing: number, sits?: number) => cast.put(who, { ...at(x, z), facing, ...(sits === undefined ? {} : { sits }) });
  cast.hide(...HOME, ...MEN, 'sergeant'); /* (whoever has given up sits on the stair, and has no floor without it) */ if (!on) { it.throws?.stop(); it.throws = null; } if (!on) for (const f of it.side?.foes ?? []) if (t.o.fight.foes.includes(f)) t.o.fight.remove(f); week(t, !on && it.week); it.shoes.visible = on && it.now !== 'after'; it.leaf.visible = on; it.blood.visible = on && it.now !== 'before' && chosen(t) === 'shut'; it.ribbon.visible = it.seat.visible = false; if (!on || it.now === 'after') return;
  const step = t.o.visit.quests.step(ID)?.id; if (it.now === 'before') { if (step !== 'door' || !t.o.visit.quests.on(ID)) put('brides-mother', 1.35, N + 0.95, 0.25).bears = 'before'; return; }
  // behind the door: the old man by the table, and everybody else along the walls
  put('bows-old-man', 1.35, ROOM.z + 1.15, -0.7).bears = 'before'; put('child', -1.3, -5.6, 1.1).looks = () => t.o.game.hero.pos;
  for (const [i, who] of Object.keys(GUESTS).entries()) { const left = i % 2 === 0, g = put(who, left ? -2.3 : 2.3, -6.1 + (i >> 1) * 0.95, left ? PI / 2 : -PI / 2); g.bears = i % 3 ? 'before' : 'folded'; g.looks = () => cast.get('bride').pos; }
  if (it.now === 'shown') {
    // the two hold the ribbon; he who leads them has hold of a chair, and those who can stand are behind him
    for (const [who, x] of [['groom', -0.5], ['bride', 0.5]] as const) put(who, x, -5.1, x < 0 ? PI / 2 : -PI / 2).looks = null; const r = at(0, -5.1), c = at(1.32, -1.95); it.ribbon.position.set(r.x, r.y, r.z); it.seat.position.set(c.x, c.y, c.z); it.seat.rotation.y = PI; it.ribbon.visible = it.seat.visible = true;
    put('brides-mother', 1.2, -4.1, -0.5).looks = () => cast.get('sergeant').pos; put('sergeant', 1.25, -1.35, PI - 0.35).looks = () => cast.get('groom').pos;
    for (const [i, who] of MEN.entries()) { const s = put(who, [-1.75, 2.5, -2.4][i], [-0.4, 0.15, 1.1][i], PI + [0.45, -0.6, 0.5][i]); s.st.mode = 'move'; s.looks = () => cast.get('groom').pos; s.bears = i === 1 ? 'before' : null; }
    return;
  }
  // he was kept out of it until it was done: the two in the doorway, his men along the walls, and one flat on his back
  put('bride', 0.32, N - 0.45, 0).looks = null; put('groom', -0.36, N - 0.35, 0); put('brides-mother', 1.3, -4.6, -0.3);
  for (const [who, x, z, f] of [['sergeant', -W + 0.42, 2.2, PI / 2], ['squad-1', W - 0.42, 1.8, -PI / 2], ['squad-2', 2.3, S - 0.42, PI]] as const) put(who, x, z, f, 0.12).looks = null;
  const flat = put('squad-3', -0.7, 4.3, 0.4); flat.st.mode = 'down'; flat.looks = null;
}
const B = new THREE.Euler();
/** the two of them bow to each other */
function bow(t: Tools, who: string, k: number): void { if (k <= 0.01 || !t.cast.has(who)) return; const { bones, rig: { id } } = t.cast.get(who).body; for (const [bone, by] of [[id.spine, 0.5], [id.chest, 0.45], [id.neck, 0.2]] as const) { bones[bone].quaternion.multiply(new THREE.Quaternion().setFromEuler(B.set(by * k, 0, 0))); bones[bone].updateMatrixWorld(true); } }

// ---------------------------------------------------------------- up, and down again
const up = (t: Tools) => ({ id: `${ID} up`, at: DOOR, reach: 1.7, word: 'Go up', press: () => things.get(t)!.room.moves({ at: TOP, facing: PI }) });
const down = (t: Tools, then?: () => void) => ({ id: `${ID} down`, at: DOWN, reach: 1.5, word: 'Go down', press: () => things.get(t)!.room.leaves({ at: BEFORE, facing: OUT }, then) });
/** her mother stands at the door; whoever hears her out is in it */
function landing(t: Tools): Act {
  const { room } = things.get(t)!, { quests } = t.o.visit, in_ = up(t), out = down(t); let on = false;
  const says = (): void => { if (!quests.on(ID)) { t.begins(); return; } on ||= t.talks(`${ID}/landing`, () => { if (quests.step(ID)?.id === 'landing') t.done(); }); };
  const word = { id: `${ID} talk`, at: at(1.35, N + 0.95), reach: 2.3, word: 'Talk', press: says };
  return { /* (he has just taken it on by speaking to her) */ tick() { if (!on && room.on && !room.busy && quests.on(ID)) says(); }, offers: () => (on ? [] : room.on ? [word, out] : [in_]), to: () => (room.on ? word.at : DOOR) };
}
/** One of the second wave takes off his own helmet and throws it at him. It hurts nobody: it is a man at his wits' end, and not a blow */
const BARE: Role = { ...CREW[1], seed: 8971, outfit: { ...CREW[1].outfit, guard: { ...CREW[1].outfit.guard!, bare: true } } }, THROWN = 4;
function helmet(s: Shape): void {
  const shell = p('metal-green', [0.34, 0.38, 0.44], { grime: 0.35 }), web = plain([0.02, 0.023, 0.026]); turned(s, [0, 0, 0], [[0.112, 0], [0.128, -0.004], [0.129, 0.012], [0.124, 0.055], [0.103, 0.1], [0.066, 0.13], [0.026, 0.141], [0, 0.142]], shell, 24); turned(s, [0, 0.012, 0], [[0.131, 0], [0.131, 0.018]], plain([0.72, 0.74, 0.74]), 24);
  turned(s, [0, 0.006, 0], [[0.11, 0], [0.108, 0.05], [0.07, 0.11], [0, 0.125]], web, 18); s.tube([[-0.112, 0, 0.02], [-0.07, -0.1, 0.06], [0, -0.125, 0.075], [0.07, -0.1, 0.06], [0.112, 0, 0.02]], 0.006, web, 5);
}
const ACROSS = new THREE.Vector3(1, 0, 0), Q = new THREE.Quaternion();
/** when his hand is at it, when it leaves the hand, and when his arm is down again (s) */ const GRIPS = 0.34, LETS = 0.62, DOWN_AGAIN = 1;
class Throws {
  private life = 0; private t = -1; private flies = false; private rest = false; private readonly v = new THREE.Vector3(); private spin = 9;
  constructor(private readonly t_: Tools, readonly f: Foe, private readonly body: FoeBody, private readonly it: THREE.Group, private readonly home: THREE.Object3D) { it.name = 'helmet'; this.wears(); }
  private wears(): void { const { bones, rig: { id, m, restPos, restQ } } = this.body.body, k = m.hk, back = restQ[id.head].clone().invert(); bones[id.head].add(this.it); this.it.position.set(0, m.headY + 0.085 * k, -0.008 * k).sub(restPos[id.head]).applyQuaternion(back); this.it.quaternion.copy(back); this.it.scale.setScalar(k); this.it.visible = true; }
  tick(dt: number): void {
    const { f } = this, { hero, scene } = this.t_.o.game, far = Math.hypot(hero.pos.x - f.pos.x, hero.pos.z - f.pos.z); this.life += dt;
    if (this.t < 0) { if (f.alive && !f.yielded && this.t_.o.fight.foes.includes(f) && f.st === 'fight' && !f.act && this.life > 1.4 && far > 2.3 && far < 7 && f.pos.y > O.y - 0.2) { this.t = 0; f.hold(LETS + 0.25); } return; }
    if (this.t < 9) this.t += dt;
    if (!this.flies) { if (!f.alive || f.yielded || this.t < LETS) return; this.flies = true; scene.attach(this.it); this.t_.o.game.sound('swing', f.pos); const q = this.it.position, near = Math.max(0.25, Math.hypot(hero.pos.x - q.x, hero.pos.z - q.z) / 8.5); this.v.set((hero.pos.x - q.x) / near, (hero.pos.y + 1.25 - q.y) / near + 4.9 * near, (hero.pos.z - q.z) / near); return; }
    if (this.rest) return; const q = this.it.position, h = hero.pos; this.v.y -= 9.8 * dt; q.addScaledVector(this.v, dt); this.it.rotateX(this.spin * dt); this.it.rotateZ(this.spin * 0.4 * dt);
    // off his shoulder, off the walls, and over the floor until it lies
    if (Math.hypot(q.x - h.x, q.z - h.z) < 0.42 && q.y > h.y && q.y < h.y + 1.8 && this.v.x * (h.x - q.x) + this.v.z * (h.z - q.z) > 0) { this.v.set(-this.v.x * 0.25, 1.2, -this.v.z * 0.25); this.clanks('clack'); }
    if (Math.abs(q.x - O.x) > W - 0.15) { q.x = O.x + Math.sign(q.x - O.x) * (W - 0.15); this.v.x *= -0.4; this.clanks('clang'); } if (q.z < O.z + N + 0.15) { q.z = O.z + N + 0.15; this.v.z *= -0.4; this.clanks('clang'); }
    const floor = (q.z > DOWN.z ? this.t_.cast.floor(q.x, q.z, Math.min(O.y, q.y)) : O.y) + 0.1; if (q.y < floor) { q.y = floor; if (this.v.y < -1) this.clanks('clang'); this.v.set(this.v.x * 0.55, -this.v.y * 0.35, this.v.z * 0.55); this.spin *= 0.55; if (this.v.length() < 0.35) { this.rest = true; } }
  }
  private clanks(what: string): void { if (this.v.length() > 0.8) this.t_.o.game.sound(what, this.it.position); }
  /** after his body is drawn: the left arm goes up to it and comes over */
  draws(): void {
    const { t } = this; if (t < 0 || t > DOWN_AGAIN || !this.f.alive) return; const { bones, rig: { id } } = this.body.body, ease = (k: number): number => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
    const up = ease(t / GRIPS) - ease((t - LETS + 0.16) / 0.3) * 0.62 - ease((t - LETS - 0.14) / (DOWN_AGAIN - LETS - 0.14)) * 0.38; for (const [bone, by] of [[id.armL, -2.35 * up], [id.foreL, -0.95 * up]] as const) { bones[bone].quaternion.premultiply(Q.setFromAxisAngle(ACROSS, by)); bones[bone].updateMatrixWorld(true); }
  }
  /** it goes back to the other things of the story */
  stop(): void { this.home.add(this.it); this.it.visible = false; this.it.scale.setScalar(1); }
}
/** He leads them up and is a little harder than they are. Beaten, he gets up and comes again, without his cap */
const LEADS: OwnKind = { ...OWN.baton, name: 'Sergeant', hp: OWN.baton.hp * 1.25 };
/** they come up the flight, one behind the other: never out of the air */
function sends(t: Tools, { n }: { n: number }, as: { den: string; committed: true }): Foe {
  const it = things.get(t)!, { fight, game } = t.o, third = n % 3, leads = third === 2 && !(it.led?.alive && fight.foes.includes(it.led)), { level } = fight.fighter, from = at([-0.7, 0.7, 0][third], FOOT + [0.3, 0.3, 1][third], LOW + 0.03), o = { facing: PI, ...as, nav: it.nav ?? undefined }, f = leads ? fight.spawn('cleaver_boy', level, from, { own: LEADS, ...o }) : send(fight, 'baton', level, from, o);
  if (n === THROWN && it.bare) { const b = it.bare.takes(f); it.throws?.stop(); const he = (it.throws = new Throws(t, f, b, it.helmet, t.props.group)); game.wears(f, { group: b.body.group, draw: (dt, him) => { b.draw(dt, him, ''); he.draws(); } }); }
  if (leads) { const b = it.leads[n > 2 ? 1 : 0]?.takes(f); if (b) game.wears(f, { group: b.body.group, draw: (dt, him) => b.draw(dt, him, '') }); it.led = f; } return f;
}
/** The moment it is decided nobody strikes any more: those who still stand go to where they can see him, or it is over for all of them */
function answers(t: Tools, option: string, foes: readonly Foe[]): void {
  const it = things.get(t)!, open = option === 'open', were = foes.map((f) => ({ x: f.pos.x, z: f.pos.z, facing: f.facing })), first = it.led && foes.indexOf(it.led); for (const f of foes) t.o.fight.remove(f);
  it.told = true; it.now = open ? 'shown' : 'kept'; it.wants = 1; dress(t); if (!open) return;
  // (from where each of them stood to where he stops)
  const goes = (who: string, from: { x: number; z: number; facing: number } | undefined): void => { if (!from || !t.cast.has(who)) return; const s = t.cast.get(who), to = { ...s.pos }, f = s.facing; s.put(from.x, from.z, from.facing); s.goes(to.x, to.z, f, 1.7); };
  goes('sergeant', were[first ?? -1] ?? { ...TOP, facing: PI }); const rest = were.filter((_, i) => i !== first); for (const [i, who] of MEN.entries()) { if (rest[i]) goes(who, rest[i]); else if (it.side.foes.length > i + 1) goes(who, { x: DOWN.x + [-0.6, 0.6, 0][i], z: DOWN.z, facing: PI }); else t.cast.hide(who); }
}
/** the bows are called behind it, and his squad is on the stair */
function door(t: Tools): Act {
  const it = things.get(t)!, { room, side } = it, in_ = up(t), act = side.act(), hers = t.cast; let goes = -1;
  return {
    tick(dt) {
      if (!room.on) { goes = -1; it.nav = null; return; } if (room.busy) return; it.nav ??= new GridNav(t.o.fight.phys, { min: at(-W, N, LOW - 0.4), max: at(W, END, 1.8) });
      // (she goes in to them, and shuts the door behind her)
      if (goes < 0) { goes = 0; it.wants = 0.55; const s = hers.put('brides-mother', { ...at(1.1, N + 0.7), facing: PI }); s.looks = null; const q = at(0.15, N - 0.9); s.goes(q.x, q.z, PI, 1.5); } else if (goes < 1.6) { goes += dt; if (goes >= 1.2 && !it.told) it.wants = 0; if (goes >= 1.6 && !it.told) hers.hide('brides-mother'); }
      act.tick?.(dt);
    },
    draw: (dt) => { if (room.on) act.draw?.(dt); }, offers: () => (room.on ? act.offers?.() ?? [] : [in_]), to: () => (room.on ? at(0, N) : DOOR), count: () => null, end: () => act.end?.(),
  };
}

export const story: Story = {
  quest: ID, giver: 'brides-mother', roles: ROLES, places: { 'seventh-landing': DOOR, 'red-paper-door': at(0, N) },
  stands: { [`${ID}/landing`]: { at: at(0.3, -1), facing: PI - 0.75 } }, before: landing, acts: { landing, door },
  async begin(t) {
    const { props } = t, { extras } = t.o.game, shell = props.add(house, O), it = { leaf: props.add(leaf, at(-GAP + 0.01, N)), shoes: props.add(shoes, O), ribbon: props.add(ribbon, O), blood: props.add(blood, O), seat: props.add((s) => chair(s), O), chair: props.add((s) => chair(s), WEEK), dish: props.add(dish, WEEK), plates: props.add(plates, WEEK), week: false, helmet: props.add(helmet, O), bare: null, throws: null, ajar: 0, wants: 0, now: 'before', bows: 0, nav: null, leads: [], led: null, told: false } as unknown as Things; things.set(t, it);
    // (while the door is open its candles count for more than the lamp)
    it.room = new Inside(t, { door: DOWN, solids, shows: [shell], holds, turned: () => dress(t), lamp: () => ({ at: at(0, 1.4 - 5.2 * it.ajar, 2.2 + 0.1 * it.ajar), power: 7, reach: 11 }),
      // (nothing stops a lamp in here: the candles behind the door count as far as it stands open)
      burns: () => [...LAMPS.map((z) => ({ at: spot(0, z, 2.25), colour: [1, 0.8, 0.52] as const, power: 34 })), { at: spot(0, ROOM.z + 1.5, 1.9), colour: [1, 0.62, 0.36] as const, power: 26 * it.ajar }] });
    it.side = await Side.make(t, { game: `${ID}/door`, at: O, near: 6, keeps: true, sends: (f, as) => sends(t, f, as), answers: (option, foes) => answers(t, option, foes) });
    if (!t.o.visit.quests.done(ID)) for (const role of [{ ...SERGEANT, seed: 8806 }, ROLES.sergeant]) { const b = new FoeBody({ kind: LEADS, id: 0, struck: null } as unknown as Foe, 'npc', role, await partsOf(role)); await props.fighter(b.body.group); it.leads.push(b); }
    if (!t.o.visit.quests.done(ID)) { const b = new FoeBody({ kind: OWN.baton, id: 1, struck: null } as unknown as Foe, 'npc', BARE, await partsOf(BARE)); await props.fighter(b.body.group); it.bare = b; }
    const keep = { tick(dt: number) { it.room.tick(); it.throws?.tick(dt); it.ajar += Math.max(-dt * 1.4, Math.min(dt * 1.4, it.wants - it.ajar)); }, draw() { it.leaf.rotation.y = it.ajar * 1.75; if (it.now === 'shown') for (const who of ['groom', 'bride']) bow(t, who, it.bows); }, stop() {} };
    extras.add(keep); stops.set(t, () => { extras.delete(keep); it.throws?.stop(); it.side.stop(); it.room.stop(); });
  },
  sets(t, step) { const it = things.get(t)!; /* (what came of it stands there since he answered) */ if (it.told && step === null) return; it.told = false; it.led = null; it.week = false; it.now = step === null && t.o.visit.quests.done(ID) ? 'after' : 'before'; it.wants = it.ajar = it.bows = 0; dress(t); },
  after(t, fresh) {
    const it = things.get(t)!, { room } = it, { cast } = t, open = chosen(t) === 'open', in_ = up(t); let time = 0, leg = 0;
    // (only he who was there sees the end of it; whoever comes up later finds the red paper, and nobody behind it)
    if (fresh && room.on) { if (!it.told) { it.now = open ? 'shown' : 'kept'; it.wants = 1; dress(t); } it.told = false; t.scene(open ? 'open-door' : 'shut-door'); } else { leg = 9; it.week = true; dress(t); }
    let passed = false;
    const out = down(t, () => { leg = 9; t.scene(null); it.now = 'after'; it.wants = it.ajar = 0; dress(t); });
    return {
      tick(dt) {
        if (it.week && !passed && !room.on && t.o.near(WEEK, 4)) { passed = true; t.scene('week-later'); t.cue('passing-by'); }
        if (leg === 9 || !room.on) return; time += dt;
        if (open) { if (leg === 0 && time > 1) { leg = 1; t.cue('they-see-him'); } /* (the last bow is very slow) */ it.bows = Math.max(0, Math.sin(Math.min(1, Math.max(0, (time - 4) / 5)) * PI)); return; }
        const g = cast.get('groom'), his = cast.get('sergeant'), to = (x: number, z: number, f: number): void => { const q = at(x, z); g.goes(q.x, q.z, f, 1.1); };
        // he goes to one of them, and then to him who came for him
        if (leg === 0 && time > 1.4) { leg = 1; to(2.6, 1.7, PI / 2); g.looks = () => cast.get('squad-1').pos; } else if (leg === 1 && !g.walking && time > 6) { leg = 2; to(-2.6, 2.2, -PI / 2); g.looks = () => his.pos; } else if (leg === 2 && !g.walking) { leg = 3; his.looks = () => g.pos; t.cue('ties-up-his-arm'); }
      },
      offers: () => (room.on ? [out] : [in_]), to: () => null,
    };
  },
  end(t) { stops.get(t)?.(); },
};
