// The Long Hour. One clock shares two hours of light between two stairs, and it doesn't share them evenly: old Chu, who winds it, has filed a tooth. The clock
// hangs on the rope house with a stair on each side. Its inside is a closed room over the street, solid and drawn only while he is in it
// (zone/stories/inside.ts): three wheels as wide as tables lie in its floor and carry whoever stands on them, and through the dial one sees both stairs.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { type BoxCol, turn } from '../../../core/physics';
import type { Foe } from '../../../foes/foe';
import { send } from '../../../foes/kinds';
import { GridNav } from '../../../foes/nav';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Paint, Shape } from '../../../look/parts/shape';
import { ball, BARE, BRASS, can, DARK, dyed, INOX, p, PAPER, PLANK, plain, turned, wire, WOOD } from '../../../look/things/make';
import { Band } from '../../../zone/stories/band';
import { Inside } from '../../../zone/stories/inside';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'the-long-hour';
// ---------------------------------------------------------------- where
/** the wall of the rope house: x to the north along it, z out to the gorge, its foot on the shelf */
const A = 74.6 * PI / 180, WALL: Vec = { x: -210.26, y: 250, z: 72.7 };
const on = (x: number, z: number, y = 0): Vec => ({ x: WALL.x + x * Math.cos(A) + z * Math.sin(A), y: WALL.y + y, z: WALL.z - x * Math.sin(A) + z * Math.cos(A) });
/** the dial's middle over the shelf, and its radius; the case round it stands so far out */
const HIGH = 8.2, DIAL = 1.85, OUT = 1.25;
/** the two stairs: how far from the clock their middles are; their first landing, and from one to the next */
const SIDE = 3.9, FIRST = 3.7, STOREY = 2.75, WIDE = 1.2, DEEP = 1.15;
const DOOR = on(0, 0.75, 0.05), BEFORE = on(0, 1.7, 0.05), CHU = on(-0.95, 1.35, 0.05), HAT = on(2.3, 2.5, 0.05);
/** inside: the middle of its floor, over the street */
const O: Vec = { x: -203.4, y: 276, z: 74.4 }, at = (x: number, z: number, y = 0): Vec => ({ x: O.x + x, y: O.y + y, z: O.z + z });
const W = 4.6, N = -4.2, S = 4, H = 6.6, EYE = 3, PANE = 2.2;
/** what one sees through the dial: a well between two stairs, its floor so far down */
const FAR = 11, LOW = -3.2, WELL = 5.3;
/** the hole in the floor the ladder comes up through */
const HOLE = { x0: -1.9, x1: -1, z0: 2.5, z1: 3.3 }, HATCH = at(-1.45, 2.9), COMES = at(-0.3, 2.3);
/** three wheels lie in the floor and drive each other: middle, radius, and how fast the first one turns (rad/s) */
const PACE = 0.3, THICK = 0.22, WHEELS: readonly { x: number; z: number; r: number; turns: number }[] = [{ x: -1.5, z: -1.3, r: 2.2, turns: 1 }, { x: 2.35, z: -1.9, r: 1.6, turns: -2.2 / 1.6 }, { x: 2.6, z: 1.35, r: 1.55, turns: 2.2 / 1.55 }];
/** the great wheel on the wall in the west, and where he stands to wind it */
const GREAT = { x: -4.33, y: 1.95, z: 2, r: 1.6 }, WIND = at(-3.45, 1.45);
/** its turn when the filed tooth is before his face, and how far he has to wind it there */
const FACE = PI - 0.36, PULL = 0.75;
const burn = (p: Vec, power: number) => ({ at: [p.x, p.y, p.z] as const, colour: [1, 0.76, 0.46] as const, power });
const holds = (q: Vec): boolean => Math.abs(q.x - O.x) < W + 0.5 && q.z > O.z + N - 0.5 && q.z < O.z + S + 0.5 && q.y > O.y - 1 && q.y < O.y + H + 1;

// ---------------------------------------------------------------- who
const HAIR: RGB = [0.014, 0.012, 0.012], GREY: RGB = [0.34, 0.33, 0.32], INK: RGB = [0.028, 0.03, 0.036], SHOE: RGB = [0.02, 0.017, 0.015];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.05, sole: 0.012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Readonly<Record<string, Role>> = {
  'old-chu': { face: 'old-chu', seed: 6401, params: { sex: 0, age: 74, height: 1.68, build: -0.35, muscle: -0.2, skin: 0.46, headScale: 1.04, face: { cheek: -0.3, fat: -0.3, noseLen: 0.25, brow: 0.1 } }, outfit: wears([0.075, 0.055, 0.035], 0.32, 1.2, { col: GREY, style: 'short' }) },
  auditor: { seed: 6422, params: { sex: 0, age: 46, height: 1.76, build: -0.1, muscle: 0, skin: 0.38, face: { jawWidth: -0.1, cheek: -0.2 } }, outfit: wears([0.12, 0.125, 0.13], 0.7, 1.9, { col: HAIR, style: 'short', cut: 'parted' }, { cap: { col: [0.17, 0.175, 0.18], band: INK } }) },
  // on the stair in the north they eat, on the one in the south they sit and wait
  'upper-1': { seed: 6443, params: { sex: 1, age: 49, height: 1.58, build: 0.3, muscle: 0, skin: 0.42 }, outfit: wears([0.16, 0.05, 0.06], 0.55, 1.5, { col: HAIR, style: 'bun' }) },
  'upper-2': { seed: 6464, params: { sex: 0, age: 38, height: 1.71, build: 0.1, muscle: 0.3, skin: 0.45 }, outfit: wears([0.3, 0.29, 0.26], 0.2, 0.9, { col: HAIR, style: 'short' }) },
  'lower-1': { seed: 6485, params: { sex: 0, age: 40, height: 1.73, build: 0, muscle: 0.3, skin: 0.44 }, outfit: wears([0.05, 0.075, 0.1], 0.35, 1.7, { col: HAIR, style: 'short', cut: 'brushed' }) },
  'lower-2': { seed: 6506, params: { sex: 0, age: 8, height: 1.24, build: -0.3, muscle: -0.4, skin: 0.38, headScale: 1.16 }, outfit: wears([0.09, 0.16, 0.12], 0.4, 1.5, { col: HAIR, style: 'short' }) },
};
const FOLK = ['upper-1', 'upper-2', 'lower-1', 'lower-2'] as const;

// ---------------------------------------------------------------- what it is made of
const RUST = p('metal-flaking', [0.62, 0.46, 0.36], { grime: 0.9 }), IRON = p('metal-flaking', [0.42, 0.42, 0.42], { grime: 0.8, wet: 0.2 }), GREEN = p('metal-green', [0.62, 0.8, 0.66], { grime: 0.9 }), OILY = p('metal-flaking', [0.75, 0.6, 0.36], { grime: 0.55, wet: 0.5 }), LIME = p('plaster-mossy', [0.8, 0.78, 0.68], { grime: 0.9 }), SOOT = p('concrete-stained', [0.34, 0.33, 0.33], { grime: 0.9 });
/** limewash on boards, as his grandfather put it on; and the wall by the stair that has the light */ const WASH = p('plaster-mossy', [1.25, 1.1, 0.86], { grime: 0.55 }), WARM = plain([0.42, 0.26, 0.12], { glow: 0.16 });
const MILK = plain([0.66, 0.53, 0.32], { glow: 0.24 }), LIT = plain([1, 0.7, 0.36], { glow: 0.62 }), BULB = plain([1, 0.84, 0.55], { glow: 1 }), PITCH = plain([0.012, 0.013, 0.016], { wet: 0.7 }), FIG = plain([0.02, 0.018, 0.016]);

/** A wheel that lies flat, its foot at the origin: a rim with teeth of brass, six arms, a hub. `without`: this tooth is missing */
function gear(s: Shape, r: number, paint: Paint, without = false): void {
  const t = THICK, n = Math.round(r * 2 * PI / 0.33); turned(s, [0, 0, 0], [[r, 0], [r, t], [r - 0.24, t], [r - 0.25, t - 0.03], [0.4, t - 0.03], [0.39, t], [0.12, t], [0.12, t + 0.05], [0, t + 0.05]], paint, 44);
  for (let i = without ? 1 : 0; i < n; i++) s.at([0, 0, 0], i * 360 / n, () => s.box([-0.07, 0.02, r - 0.03], [0.07, t, r + 0.12], OILY, { bevel: 0.014 }));
  for (let i = 0; i < 6; i++) s.at([0, 0, 0], i * 60, () => { s.box([-0.1, t - 0.05, 0.36], [0.1, t - 0.002, r - 0.22], IRON, { bevel: 0.012 }); ball(s, [0, t - 0.01, r - 0.12], 0.028, BRASS, 7, 0.5); });
}
/** the one tooth: `long` is whole; the filed one is shorter, round, and shines */
const tooth = (long: boolean) => (s: Shape): void => { const r = GREAT.r; if (long) s.box([-0.07, 0.02, r - 0.03], [0.07, THICK, r + 0.12], plain([0.8, 0.55, 0.18], { metal: 1, wet: 0.8 }), { bevel: 0.01 }); else s.box([-0.066, 0.02, r - 0.03], [0.066, THICK, r + 0.065], plain([0.9, 0.68, 0.3], { metal: 1, wet: 1 }), { bevel: 0.045 }); };
/** twelve strokes and a ring, `r` across, its middle at the origin, its face to +z */
function figures(s: Shape, r: number, paint: Paint): void {
  for (let i = 0; i < 12; i++) { const a = i * PI / 6, q = i % 3 === 0, long = q ? 0.36 : 0.24, wide = q ? 0.055 : 0.034, u = [Math.sin(a), Math.cos(a)] as const, v = [Math.cos(a), -Math.sin(a)] as const, c = (k: number, e: number, z: number): [number, number, number] => [u[0] * (r - 0.14 - k * long) + v[0] * e * wide, u[1] * (r - 0.14 - k * long) + v[1] * e * wide, z]; for (const [z, e] of [[0.012, 1], [-0.012, -1]] as const) s.quad(c(1, -e, z), c(1, e, z), c(0, e, z), c(0, -e, z), paint); }
  s.tube(Array.from({ length: 49 }, (_, i) => [Math.sin(i * PI / 24) * (r - 0.07), Math.cos(i * PI / 24) * (r - 0.07), 0] as const), 0.012, paint, 5);
}
const hand = (long: number, wide: number) => (s: Shape): void => { s.box([-wide, -0.32, -0.012], [wide, long * 0.72, 0.012], FIG, { bevel: 0.006 }); s.box([-wide * 0.5, long * 0.72, -0.01], [wide * 0.5, long, 0.01], FIG); };
/** One stair with its three landings, against a wall behind it (z 0): slabs, rails, a door and a window to each, and the steep flight up to the next */
function stair(s: Shape, first: number, down: number): void {
  for (let k = 0; k < 3; k++) {
    const y = first + k * STOREY; s.box([-WIDE, y - 0.1, 0], [WIDE, y, DEEP], RUST, { bevel: 0.01 }); s.box([-WIDE, y - 0.2, DEEP - 0.06], [WIDE, y - 0.1, DEEP], IRON); for (const x of [-WIDE + 0.12, WIDE - 0.12]) s.tube([[x, y - 0.1, DEEP - 0.1], [x, y - 0.75, 0.02]], 0.022, IRON, 6);
    for (const h of [0.5, 0.95]) s.tube([[-WIDE, y + h, 0.02], [-WIDE, y + h, DEEP - 0.03], [WIDE, y + h, DEEP - 0.03], [WIDE, y + h, 0.02]], h > 0.6 ? 0.02 : 0.012, IRON, 6); for (let x = -WIDE; x <= WIDE + 0.01; x += WIDE / 3) s.box([x - 0.01, y, DEEP - 0.04], [x + 0.01, y + 0.95, DEEP - 0.02], IRON);
    s.box([-1.02, y + 0.78, 0], [0.02, y + 1.92, 0.05], WOOD, { bevel: 0.008 }); s.box([-0.94, y + 0.86, 0.05], [-0.06, y + 1.84, 0.055], PITCH); s.box([0.3, y, 0], [1.02, y + 1.95, 0.05], GREEN, { bevel: 0.008 }); ball(s, [0.4, y + 0.95, 0.07], 0.022, BRASS, 7);
    if (k < 2) for (let i = 0; i < 11; i++) { const e = k % 2 ? 1 : -1, x = e * (0.95 - i * 0.17), h = y + (i + 1) * STOREY / 12; s.box([x - 0.1, h - 0.03, 0.62], [x + 0.1, h, DEEP - 0.08], IRON); }
    if (k < 2) { const e = k % 2 ? 1 : -1; for (const z of [0.61, DEEP - 0.07]) s.tube([[e * 1.05, y, z], [-e * 0.87, y + STOREY - 0.02, z]], 0.024, RUST, 6); }
    // what people have there
    can(s, [-1.02, y, 0.95], 0.09, 0.17, dyed([0.2, 0.09, 0.05], { grime: 0.8 }), 12); for (let i = 0; i < 5; i++) s.tube([[-1.02, y + 0.16, 0.95], [-1.02 + Math.sin(i * 1.3) * 0.13, y + 0.36 + (i % 2) * 0.07, 0.95 + Math.cos(i * 1.3) * 0.1]], 0.008, plain([0.05, 0.13, 0.04]), 4);
    if (k === 1) for (let i = 0; i < 4; i++) s.box([-0.85 + i * 0.42, y + 1.35, DEEP + 0.12], [-0.55 + i * 0.42, y + 2.0 - (i % 2) * 0.12, DEEP + 0.13], dyed(([[0.3, 0.28, 0.24], [0.08, 0.14, 0.2], [0.26, 0.08, 0.07], [0.32, 0.3, 0.2]] as const)[i]));
    if (k === 1) for (const x of [-WIDE + 0.05, WIDE - 0.05]) s.tube([[x, y + 0.95, DEEP - 0.03], [x, y + 2.02, DEEP + 0.125]], 0.012, IRON, 5); if (k === 1) wire(s, [-WIDE + 0.05, y + 2.02, DEEP + 0.125], [WIDE - 0.05, y + 2.02, DEEP + 0.125], 0.02, 0.005);
  }
  if (down > 0) for (const x of [-WIDE + 0.1, WIDE - 0.1]) s.tube([[x, first - 0.1, DEEP - 0.12], [x, first - down, DEEP - 0.12]], 0.035, IRON, 7);
}
/** the light of one stair: behind each window, in the door's upper light, and a bulb on its wire */
function light(s: Shape, first: number): void {
  for (let k = 0; k < 3; k++) {
    const y = first + k * STOREY; s.box([-0.94, y + 0.86, 0.056], [-0.06, y + 1.84, 0.062], LIT); for (const x of [-0.5]) s.box([x - 0.02, y + 0.86, 0.062], [x + 0.02, y + 1.84, 0.075], WOOD); s.box([-0.94, y + 1.33, 0.062], [-0.06, y + 1.36, 0.075], WOOD);
    // (whoever is at home: the head and shoulders of somebody at a table, cut out of the light; the third window has one who looks out)
    turned(s, [k === 2 ? -0.7 : -0.32, y + 0.86, 0.066], [[0.17, 0], [0.15, 0.16], [0.05, 0.22], [0.075, 0.28], [0.08, 0.34], [0, 0.42]], plain([0.05, 0.03, 0.018]), 9);
    s.box([0.36, y + 1.62, 0.05], [0.96, y + 1.88, 0.058], LIT); s.tube([[0.16, y + 2.2, 0.02], [0.16, y + 2.2, 0.34], [0.16, y + 2.06, 0.34]], 0.007, FIG, 4); ball(s, [0.16, y + 2.0, 0.34], 0.05, BULB, 10); turned(s, [0.16, y + 2.03, 0.34], [[0.15, 0], [0.05, 0.08], [0.02, 0.1]], GREEN, 14);
  }
}
/** the clock on the wall: a trunk with its door at the foot, the ladder in it, and over it the case with the dial */
function clock(s: Shape): void {
  const c = HIGH, h = DIAL + 0.32, w = 0.38, d = 0.62, head = 2.05;
  s.box([-w, 0, 0], [w, c - h, 0.05], SOOT); for (const e of [-1, 1]) s.box([e > 0 ? w - 0.05 : -w, 0, 0.05], [e > 0 ? w : -w + 0.05, c - h, d], RUST, { bevel: 0.008 }); s.box([-w, head, d - 0.05], [w, c - h, d], RUST, { bevel: 0.008 }); s.box([-w - 0.06, 0, 0], [w + 0.06, 0.05, d + 0.05], SOOT);
  for (let y = head + 0.5; y < c - h; y += 0.95) s.box([-w - 0.02, y, 0.05], [w + 0.02, y + 0.07, d + 0.02], IRON, { bevel: 0.01 });
  for (const x of [-0.2, 0.2]) s.tube([[x, 0.05, 0.3], [x, c - h, 0.3]], 0.022, WOOD, 7); for (let y = 0.32; y < c - h; y += 0.3) s.tube([[-0.2, y, 0.3], [0.2, y, 0.3]], 0.016, WOOD, 6); ball(s, [0, 2.6, 0.45], 0.045, BULB, 9);
  // the case: rusty plates with rivets, a cornice, a little roof, and stays down to the wall
  s.box([-h, c - h, 0], [h, c + h, OUT], RUST, { bevel: 0.03 }); for (const y of [c - h, c + h - 0.12]) s.box([-h - 0.07, y, 0], [h + 0.07, y + 0.12, OUT + 0.07], IRON, { bevel: 0.02 }); for (const x of [-h, h - 0.1]) s.box([x, c - h, OUT - 0.02], [x + 0.1, c + h, OUT + 0.03], IRON, { bevel: 0.01 });
  for (let i = 0; i < 9; i++) for (const y of [c - h + 0.2, c + h - 0.2]) ball(s, [-h + 0.25 + i * (2 * h - 0.5) / 8, y, OUT + 0.01], 0.022, IRON, 6, 0.6); for (const e of [-1, 1]) { s.tube([[e * (h - 0.2), c - h, OUT - 0.15], [e * (h - 0.2), c - h - 1.05, 0.03]], 0.04, IRON, 8); for (let i = 0; i < 5; i++) s.box([e > 0 ? h : -h - 0.015, c - 0.9 + i * 0.4, 0.3], [e > 0 ? h + 0.015 : -h, c - 0.72 + i * 0.4, OUT - 0.3], PITCH); }
  s.quad([-h - 0.12, c + h + 0.1, OUT + 0.14], [h + 0.12, c + h + 0.1, OUT + 0.14], [h + 0.12, c + h + 0.62, 0], [-h - 0.12, c + h + 0.62, 0], GREEN); for (const e of [-1, 1]) { const x = e * (h + 0.05), a = [x, c + h, OUT] as const, b = [x, c + h, 0] as const, t = [x, c + h + 0.6, 0] as const; if (e > 0) s.quad(a, b, t, t, GREEN); else s.quad(b, a, t, t, GREEN); }
  s.at([0, c, OUT + 0.02], 0, () => { s.tube([[0, 0, -0.01], [0, 0, 0.012]], DIAL, MILK, 56, true); s.tube(Array.from({ length: 57 }, (_, i) => [Math.sin(i * PI / 28) * DIAL, Math.cos(i * PI / 28) * DIAL, 0.03] as const), 0.075, BRASS, 9); s.at([0, 0, 0.026], 0, () => figures(s, DIAL, FIG)); s.tube([[0, 0, 0], [0, 0, 0.11]], 0.09, BRASS, 16, true); });
  // the one cable, from stair to stair, by way of the clock
  for (const e of [-1, 1]) { wire(s, [e * h, c - 0.6, 0.35], [e * (SIDE - WIDE), FIRST + STOREY + 1.6, 0.1], 0.18, 0.02); s.box([e * (h + 0.02) - 0.09, c - 0.8, 0.22], [e * (h + 0.02) + 0.09, c - 0.45, 0.48], IRON, { bevel: 0.01 }); }
  s.box([w + 0.02, 1, 0], [w + 0.5, 1.04, 0.24], WOOD, { bevel: 0.006 });
}
/** its door, hung at the origin and shut along +x */
const leaf = (s: Shape): void => { s.box([0, 0.06, -0.04], [0.66, 2.02, 0], GREEN, { bevel: 0.01 }); for (const y of [0.2, 1.1]) s.box([0.08, y, 0], [0.58, y + 0.76, 0.012], GREEN, { bevel: 0.006 }); s.tube([[0.58, 1, 0], [0.58, 1, 0.05], [0.48, 1, 0.055]], 0.011, BRASS, 7); for (const y of [0.3, 1.75]) s.tube([[0, y, 0.01], [0, y + 0.1, 0.01]], 0.018, IRON, 7); };
const paper = (s: Shape): void => { s.box([-0.08, 0, -0.06], [0.08, 0.003, 0.06], PAPER); s.box([-0.02, 0.003, -0.02], [0.02, 0.02, 0.025], plain([0.85, 0.6, 0.2], { metal: 1, wet: 0.8 }), { bevel: 0.004 }); };
const book = (s: Shape): void => { for (const e of [-1, 1]) s.box([e > 0 ? 0.004 : -0.13, 0, -0.09], [e > 0 ? 0.13 : -0.004, 0.014, 0.09], PAPER, { bevel: 0.003 }); };
const bowl = (s: Shape): void => { turned(s, [0, 0, 0], [[0.035, 0], [0.07, 0.05], [0.066, 0.05], [0, 0.035]], plain([0.6, 0.6, 0.58], { wet: 0.8 }), 14); };

type Box = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, paint: Paint];
const { x0: HX0, x1: HX1, z0: HZ0, z1: HZ1 } = HOLE;
/** the room inside: its floor with the hole for the ladder, its walls, and round the dial the wall it is set in */
const boxes = (): Box[] => [
  [-W, W, -0.2, 0, N, HZ0, PLANK], [-W, HX0, -0.2, 0, HZ0, HZ1, PLANK], [HX1, W, -0.2, 0, HZ0, HZ1, PLANK], [-W, W, -0.2, 0, HZ1, S, PLANK], [-W, W, H, H + 0.2, N, S, SOOT], [-W - 0.2, -W, -0.2, H, N, S, WASH], [W, W + 0.2, -0.2, H, N, S, WASH], [-W - 0.2, W + 0.2, -0.2, H, N - 0.2, N, WASH],
];
/** (the hole is shut to feet: he goes down by the button. The dial is glass, and so is a wall) */
const solids = (): BoxCol[] => {
  const box = ([x0, x1, y0, y1, z0, z1]: Box): BoxCol => ({ ...at((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2), hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  return [...boxes().map(box), box([HX0, HX1, -0.2, 0, HZ0, HZ1, PLANK]), box([-W, W, 0, H, S, S + 0.2, RUST]),
    // (a wheel is as many-sided as four boxes across one another make it)
    ...WHEELS.flatMap(({ x, z, r }) => [0, 1, 2, 3].map((k): BoxCol => ({ ...at(x, z, THICK / 2), hx: r * Math.cos(PI / 8), hy: THICK / 2, hz: r * Math.sin(PI / 8), rot: turn('y', k * PI / 4) })))];
};
function room(s: Shape): void {
  for (const [x0, x1, y0, y1, z0, z1, paint] of boxes()) s.box([x0, y0, z0], [x1, y1, z1], paint);
  // the wall with the round hole, in strips; the ring hides their ends
  const n = 26, dy = 2 * PANE / n; s.box([-W, 0, S], [W, EYE - PANE, S + 0.12], WASH); s.box([-W, EYE + PANE, S], [W, H, S + 0.12], WASH);
  for (let i = 0; i < n; i++) { const y = -PANE + (i + 0.5) * dy, x = Math.sqrt(PANE * PANE - y * y); s.box([-W, EYE + y - dy / 2, S], [-x, EYE + y + dy / 2, S + 0.12], WASH); s.box([x, EYE + y - dy / 2, S], [W, EYE + y + dy / 2, S + 0.12], WASH); }
  s.at([0, EYE, S - 0.02], 0, () => { s.tube(Array.from({ length: 57 }, (_, i) => [Math.sin(i * PI / 28) * PANE, Math.cos(i * PI / 28) * PANE, 0] as const), 0.11, BRASS, 9); figures(s, PANE, FIG); for (const a of [PI / 4, -PI / 4]) s.tube([[Math.sin(a) * PANE, Math.cos(a) * PANE, 0.05], [-Math.sin(a) * PANE, -Math.cos(a) * PANE, 0.05]], 0.018, IRON, 6); });
  // the axle that drives the hands, the posts, the beam over the wheels with its bearings, pulleys and the weights on their ropes
  s.tube([[0, EYE, S - 0.1], [0, EYE, 0.9]], 0.05, OILY, 10); s.box([-0.14, EYE - 0.14, 0.7], [0.14, EYE + 0.14, 1], IRON, { bevel: 0.02 }); s.tube([[0, EYE + 0.1, 0.85], [0, H, 0.85]], 0.035, IRON, 8); s.box([-W, 4.5, -1.75], [W, 4.8, -1.45], WOOD, { bevel: 0.015 });
  for (const { x, z, r } of WHEELS) { s.tube([[x, THICK, z], [x, 4.6, z]], 0.075, OILY, 12); s.box([x - 0.2, 4.42, z - 0.2], [x + 0.2, 4.6, z + 0.2], IRON, { bevel: 0.02 }); if (Math.abs(z + 1.6) > 0.5) s.box([x - 0.09, 4.58, Math.min(z, -1.6)], [x + 0.09, 4.78, Math.max(z, -1.6)], WOOD, { bevel: 0.01 }); void r; }
  for (const [x, y] of [[-3.4, 1.5], [3.6, 2.4], [0.9, 2]] as const) { s.tube([[x, H, N + 0.35], [x, y + 0.7, N + 0.35]], 0.014, WOOD, 5); can(s, [x, y, N + 0.35], 0.16, 0.7, IRON, 16); }
  for (const x of [-W + 0.06, W - 0.16]) for (const z of [N + 0.05, -0.2, S - 0.2]) s.box([x, 0, z], [x + 0.1, H, z + 0.14], WOOD, { bevel: 0.01 });
  // the lamp, a bench with his oil and his rags, and the hole's edge with the ladder in it
  s.tube([[0.6, H, -0.4], [0.6, 4, -0.4]], 0.008, FIG, 5); turned(s, [0.6, 3.78, -0.4], [[0.26, 0], [0.1, 0.14], [0.03, 0.22]], GREEN, 20); ball(s, [0.6, 3.77, -0.4], 0.07, BULB, 11);
  s.box([3.4, 0.7, 3.1], [4.5, 0.76, 3.8], BARE, { bevel: 0.01 }); for (const x of [3.46, 4.4]) for (const z of [3.16, 3.72]) s.box([x, 0, z], [x + 0.05, 0.7, z + 0.05], WOOD); can(s, [3.7, 0.76, 3.5], 0.05, 0.16, INOX, 12); s.tube([[3.7, 0.9, 3.5], [3.82, 1.05, 3.45]], 0.008, INOX, 6); s.box([4, 0.76, 3.3], [4.25, 0.8, 3.55], dyed([0.24, 0.1, 0.07]), { bevel: 0.015 });
  for (const [a, b] of [[[HX0 - 0.06, HZ0 - 0.06], [HX1 + 0.06, HZ0]], [[HX0 - 0.06, HZ1], [HX1 + 0.06, HZ1 + 0.06]], [[HX0 - 0.06, HZ0], [HX0, HZ1]], [[HX1, HZ0], [HX1 + 0.06, HZ1]]] as const) s.box([a[0], -0.02, a[1]], [b[0], 0.025, b[1]], IRON, { bevel: 0.006 });
  for (const [x0, x1, z0, z1] of [[HX0 - 0.05, HX0, HZ0, HZ1], [HX1, HX1 + 0.05, HZ0, HZ1], [HX0, HX1, HZ0 - 0.05, HZ0], [HX0, HX1, HZ1, HZ1 + 0.05]] as const) s.box([x0, -3, z0], [x1, -0.02, z1], SOOT); s.box([HX0, -3.05, HZ0], [HX1, -3, HZ1], PITCH); for (const z of [2.7, 3.1]) s.tube([[HX0 + 0.12, -3, z], [HX0 + 0.12, 0.75, z]], 0.024, WOOD, 7); for (let y = -2.8; y < 0.7; y += 0.3) s.tube([[HX0 + 0.12, y, 2.7], [HX0 + 0.12, y, 3.1]], 0.017, WOOD, 6);
  // the wheel's own bearing on the west wall, and the switch it throws: a box, a bar, and the one cable out through the wall
  s.box([-W, GREAT.y - 0.3, GREAT.z - 0.3], [-W + 0.1, GREAT.y + 0.3, GREAT.z + 0.3], IRON, { bevel: 0.02 }); s.box([-W, 3.9, 2.6], [-W + 0.22, 4.5, 3.3], GREEN, { bevel: 0.015 }); wire(s, [-W + 0.1, 4.4, 3.3], [-PANE - 0.3, 5.4, S - 0.05], 0.15, 0.02);
}
/** the well between the stairs, as one sees it through the dial */
function well(s: Shape): void {
  s.box([-WELL, LOW - 0.1, S + 0.15], [WELL, LOW, FAR], SOOT); s.box([-WELL, LOW, FAR], [WELL, 9, FAR + 0.1], LIME); for (const e of [-1, 1]) s.box([e > 0 ? WELL : -WELL - 0.1, LOW, S + 0.15], [e > 0 ? WELL + 0.1 : -WELL, 9, FAR], LIME); s.box([-WELL, 9, S + 0.15], [WELL, 9.1, FAR], PITCH); s.box([-WELL, LOW, S + 0.13], [WELL, 0.6, S + 0.15], SOOT);
  for (const x of [-1.6, 0, 1.6]) for (const y of [-1.4, 1.6, 4.6]) { s.box([x - 0.45, y, FAR - 0.05], [x + 0.45, y + 1.2, FAR], WOOD, { bevel: 0.01 }); s.box([x - 0.38, y + 0.07, FAR - 0.055], [x + 0.38, y + 1.13, FAR - 0.05], PITCH); }
}
/** one stair of the well against its side wall: the north's (e 1) or the south's (e -1) */
const inWell = (s: Shape, e: number, draw: () => void): void => s.at([e * WELL, 0, 7.6], e > 0 ? -90 : 90, draw);

// ---------------------------------------------------------------- what is there now
type Lit = 'upper' | 'lower' | 'none';
interface Things {
  room: Inside; leaf: THREE.Group; paper: THREE.Group; book: THREE.Group; bowls: THREE.Group[]; /** [upper, lower], outside and through the dial */ lights: [THREE.Group, THREE.Group][]; /** hour and minute: outside, inside */ hands: [THREE.Group, THREE.Group][]; wheels: THREE.Group[]; great: THREE.Group; filed: THREE.Group; whole: THREE.Group;
  /** minutes since twelve, as the dial says it, and where it is going */ time: number; to: number; /** how far the wheels have turned (rad of the first) */ spin: number; /** they turn; and how far he has wound the great one, 0 to 1 */ runs: boolean; wound: number; lit: Lit; ajar: number; wants: number; nav: GridNav | null; band: Band | null; solid: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null; /** it is over, and the two hours go round (s) */ goes: number | null; told: boolean;
}
const things = new WeakMap<Tools, Things>(), stops = new WeakMap<Tools, () => void>();
const chosen = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'tooth') ?? null;
function lights(it: Things, lit: Lit): void { it.lit = lit; for (const [up, low] of it.lights) { up.visible = lit === 'upper'; low.visible = lit === 'lower'; } it.lights[1].forEach((g) => { g.visible &&= it.room.on; }); }
const QT = new THREE.Quaternion(), QS = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AXIS = new THREE.Vector3(0, 0, 1);
/** hands, wheels and door as they are now */
function shows(it: Things): void {
  for (const [h, m] of it.hands) { m.rotation.z = -(it.time / 60) * 2 * PI; h.rotation.z = -(it.time / 720) * 2 * PI; }
  for (const [i, g] of it.wheels.entries()) g.rotation.y = it.spin * WHEELS[i].turns; it.leaf.rotation.y = -it.ajar * 1.9;
  QT.setFromAxisAngle(AXIS, -PI / 2); QS.setFromAxisAngle(UP, FACE - PULL * (1 - it.wound) + (it.runs ? it.spin * 0.6 : 0)); for (const g of [it.great, it.filed, it.whole]) g.quaternion.copy(QT).multiply(QS);
}
/** the four on the stairs: outside on the landings, and through the dial while he is in it. Those with light eat, the others sit and wait */
function folk(t: Tools): void {
  const it = things.get(t)!, { cast } = t, inside = it.room.on; if (!inside && !t.o.near(on(0, 0), 42)) { cast.hide(...FOLK); it.book.visible = false; for (const b of it.bowls) b.visible = false; return; }
  const spot = (up: boolean, x: number, k: number): Vec => (inside ? at((up ? 1 : -1) * (WELL - 0.72), 7.6 + (up ? 1 : -1) * x, LOW + 2.4 + k * STOREY) : on((up ? SIDE : -SIDE) + x, 0.72, FIRST + k * STOREY));
  const faces = (up: boolean): number => (inside ? (up ? -PI / 2 : PI / 2) : A);
  for (const [who, up, x, k] of [['upper-1', true, -0.55, 0], ['upper-2', true, 0.6, 0], ['lower-1', false, 0.6, 0], ['lower-2', false, -0.5, 0]] as const) { const s = cast.put(who, { ...spot(up, x, k), facing: faces(up), sits: 0.2 }); s.bears = 'before'; s.looks = null; }
  const c = cast.get('lower-2').pos, f = faces(false); it.book.visible = true; it.book.position.set(c.x + Math.sin(f) * 0.3, c.y + 0.42, c.z + Math.cos(f) * 0.3); it.book.rotation.set(0.5, f, 0);
  for (const [i, who] of (['upper-1', 'upper-2'] as const).entries()) { const q = cast.get(who).pos, g = faces(true); it.bowls[i].visible = true; it.bowls[i].position.set(q.x + Math.sin(g) * 0.28, q.y + 0.44, q.z + Math.cos(g) * 0.28); }
}
/** Chu, the man in the grey hat, and what lies about, at this step */
function dress(t: Tools, step: string | null): void {
  const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, inside = it.room.on, done = quests.done(ID), late = quests.late(ID), put = (x: number, z: number, y: number, facing: number, sits?: number) => cast.put('old-chu', { ...at(x, z, y), facing, ...(sits === undefined ? {} : { sits }) });
  cast.hide('old-chu', 'auditor'); it.paper.visible = false; it.filed.visible = inside && !(done && chosen(t) === 'set'); it.whole.visible = inside && done && chosen(t) === 'set'; folk(t);
  if (inside) {
    // up through the floor as far as his chest, on a rung, or beside the wheel with his hammer
    if (step === 'strike') put(HX1 - 0.28, 2.9, -0.85, -PI / 2, 0.45).looks = () => o.game.hero.pos; else if (step === 'tooth' || (done && it.told)) { const s = put(HX1 - 0.05, 2.9, -0.44, -PI / 2, 0.45); s.bears = 'before'; if (chosen(t) !== 'set') { it.paper.visible = true; const q = at(HX1 - 0.4, 2.9, 0.12); it.paper.position.set(q.x, q.y, q.z); } } else if (step === 'pin') { const s = put(-3.7, -0.1, 0, -PI / 4); s.bears = 'before'; s.looks = null; }
    if (step === 'strike') cast.put('auditor', { ...at(-0.8, 9.2, LOW), facing: PI }).bears = 'before'; return;
  }
  if (late) { cast.put('old-chu', { ...CHU, facing: A + 0.3 }); it.paper.visible = true; const q = on(0.6, 0.13, 1.045); it.paper.position.set(q.x, q.y, q.z); return; }
  if (done) {
    if (chosen(t) === 'set') { const s = cast.put('old-chu', { ...on(-0.7, 1.15, 0.05), facing: A + PI - 0.5 }); s.bears = 'before'; it.wants = 0.45; } else { cast.put('old-chu', { ...on(0, 0.95, 0.05), facing: A, sits: 0.3 }).bears = 'folded'; it.wants = 0; } return;
  }
  if (quests.open(t.quest) || quests.on(ID)) { if (step === null || step === 'ladder' || step === 'clear') cast.put('old-chu', { ...CHU, facing: A + 0.35 }); const h = cast.put('auditor', { ...HAT, facing: A + PI + 0.25 }); h.bears = 'before'; h.looks = () => on(0, OUT, HIGH - 1); }
}

// ---------------------------------------------------------------- up, and down again
const beside = (t: Tools) => {
  const it = things.get(t); if (!it || it.room.busy) return []; const { quests } = t.o.visit, s = quests.on(ID) ? quests.step(ID)?.id : null; if (it.room.on) return [down(t)]; return s && s !== 'ladder' ? [up(t)] : [];
};
const offered = new WeakMap<Tools, { up: ReturnType<typeof makesUp>; down: ReturnType<typeof makesDown> }>();
const makesUp = (t: Tools) => ({ id: `${ID} up`, at: DOOR, reach: 1.6, word: 'Go up', press: () => { t.o.game.sound('door', DOOR); things.get(t)!.room.moves({ at: COMES, facing: PI }); } });
const makesDown = (t: Tools) => ({ id: `${ID} down`, at: HATCH, reach: 1.1, word: 'Go down', press: () => things.get(t)!.room.leaves({ at: BEFORE, facing: A }) });
const both = (t: Tools) => { let b = offered.get(t); if (!b) offered.set(t, (b = { up: makesUp(t), down: makesDown(t) })); return b; }, up = (t: Tools) => both(t).up, down = (t: Tools) => both(t).down;

// ---------------------------------------------------------------- inside the clock
/** who stands on a wheel goes round with it, he and they */
function carries(t: Tools, dt: number): void {
  const { hero, fight } = t.o.game, by = PACE * dt, round = (q: Vec): { w: (typeof WHEELS)[number]; a: number } | null => { const w = WHEELS.find((g) => Math.hypot(q.x - O.x - g.x, q.z - O.z - g.z) < g.r + 0.05 && Math.abs(q.y - O.y - THICK) < 0.12); return w ? { w, a: by * w.turns } : null; };
  const moved = (w: { x: number; z: number }, a: number) => (q: Vec): Vec => { const cx = O.x + w.x, cz = O.z + w.z, x = q.x - cx, z = q.z - cz, c = Math.cos(a), s = Math.sin(a); return { x: cx + c * x + s * z, y: q.y, z: cz + c * z - s * x }; };
  const his = hero.grounded ? round(hero.pos) : null; if (his) hero.carry(moved(his.w, his.a)(hero.pos), his.a);
  for (const f of fight.foes) if (f.den === ID && f.alive) { const on_ = round(f.pos); if (on_) f.carry(moved(on_.w, on_.a), on_.a); }
}
/** two are in it already, and two more come up the ladder when those are down; meanwhile the hands go from half past seven to five to eight */
function clear(t: Tools): Act {
  const it = things.get(t)!, { o } = t, { fight } = o; /** s since he came in */ let been = 0;
  const FROM: readonly (readonly [x: number, z: number, facing: number])[] = [[3.5, 3.3, -PI / 2 - 0.6], [-3.9, -3.6, 0.7], [HX0 + 0.1, 2.75, PI], [HX1 + 0.2, 3.1, PI]];
  const band = (it.band = new Band(t, {
    foes: 'clock-guards', den: ID, groups: [2, 2], turns: true, near: 9, out: () => !it.room.on,
    sends(i, as): Foe { const [x, z, facing] = FROM[i]; return send(fight, i === 1 ? 'shield' : 'baton', shownLevel(t.quest), at(x, z, 0.03), { facing, ...as, nav: it.nav ?? undefined }); },
  }));
  return {
    tick(dt) {
      // (a floor counts from the physics' next step on: felt at once there would be none, and whoever has no ground under him is lost)
      if (!it.room.on || it.room.busy) { it.nav = null; been = 0; return; } been += dt; if (been < 0.12) return; if (!it.nav) { const nav = new GridNav(fight.phys, { min: at(-W, N, -0.4), max: at(W, S, 2) }); if (!nav.pos.length) return; it.nav = nav; }
      carries(t, dt); band.tick(); const n = band.count; it.to = 19 * 60 + 30 + 25 * n.have / n.of; if (!band.left.length) t.done();
    },
    to: () => (it.room.on ? band.to ?? at(0, 0) : DOOR), count: () => (it.room.on ? band.count : null), offers: () => [], end: () => { band.end(); it.band = null; },
  };
}
/** it strikes, and the switch does not move: he winds the great wheel over, four seconds, and it leans back */
function strike(t: Tools): Act {
  const it = things.get(t)!, { o } = t, { game } = o; let time = 0, struck = 0, over = false;
  const wind = { id: `${ID} wind`, at: WIND, reach: 1.9, word: 'Wind it over', hold: 4, press: () => turns() };
  /** one stair goes dark and the other lights: he sees it through the dial */
  const turns = (): void => {
    if (over) return; over = true; it.wound = 1; game.sound('lever', at(-W, 3, 4.2)); const armed = game.armed, /* (near the dial and in its middle, or only one of the two stairs is in it) */ eye = at(0.1, 1.3, 2.95), to = at(0, 9, 2.5); let s = 0; lights(it, 'upper');
    const lens = { eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(to.x - eye.x, to.z - eye.z)) }, fov: 60, near: 0.08, hero: false };
    const p = { hands: 'none' as const, lens: () => lens, tick: (dt: number) => { s += dt; if (s > 0.9 && it.lit === 'upper') { lights(it, 'lower'); game.sound('lever', at(-W, 3, 4.2)); for (const who of ['lower-1', 'lower-2'] as const) t.cast.get(who).st.mode = 'move'; } return s > 3.8 ? 'done' as const : 'on' as const; }, stop() { game.armed = armed; } };
    if (o.plays(p, () => { lights(it, 'lower'); t.done(); })) game.armed = false; else { lights(it, 'lower'); t.done(); }
  };
  return {
    tick(dt) {
      if (!it.room.on || it.room.busy || over) return; time += dt; it.to = 20 * 60; if (it.time < 20 * 60 - 0.01) return;
      // (four strokes of the eight are enough to tell the hour; the last ones run under his words)
      if (struck < 8 && time > 1.2 * struck) { struck++; game.sound('bell', at(0, 0, 5)); if (struck === 1) t.scene('strikes-eight'); if (struck === 2) t.cue('clock-strikes-eight'); }
      const near = o.near(WIND, 1.9) && game.hand.isHeld('interact') && struck > 0; it.wound = Math.max(0, Math.min(0.98, it.wound + dt * (near ? 0.25 : -0.5)));
    },
    offers: () => (it.room.on && struck > 1 && !over ? [wind] : []), to: () => (it.room.on ? WIND : DOOR),
  };
}
/** Chu on his rung: he speaks as soon as he sits there, and again to whoever comes back */
function talk(t: Tools): Act {
  const it = things.get(t)!; let on_ = false, time = 0;
  return { tick(dt) { if (!it.room.on || it.room.busy || on_) return; time += dt; if (time > 0.7) on_ = t.talks(`${ID}/tooth`, () => { on_ = false; if (t.o.visit.quests.step(ID)?.id === 'tooth') t.done(); }); }, offers: () => [], to: () => (it.room.on ? HATCH : DOOR) };
}
/** he holds the wheel still while Chu's hammer hardly makes a sound */
function pin(t: Tools): Act {
  const it = things.get(t)!, { game } = t.o; let taps = 0, held = 0; const keeps = { id: `${ID} hold`, at: WIND, reach: 1.9, word: 'Hold it still', hold: 3, press: () => { it.told = true; t.done(); } };
  return { tick(dt) { const now = it.room.on && t.o.near(WIND, 1.9) && game.hand.isHeld('interact'); held = now ? held + dt : 0; if (!now) taps = 0; else if (held > 0.5 + taps * 0.55 && taps < 5) { taps++; game.sound('plank', at(-4.3, 0.5, 1.3)); } }, offers: () => (it.room.on ? [keeps] : []), to: () => (it.room.on ? WIND : DOOR) };
}

export const story: Story = {
  rests: ['west-market.patrol'], quest: ID, giver: 'old-chu', roles: ROLES,
  places: { 'two-stairs-clock': DOOR, 'clock-wheel': WIND, 'lower-stair-gate': on(-SIDE, 1.6) },
  stands: { [`${ID}/ladder`]: { at: on(-0.55, 2.75, 0.05), facing: A + PI - 0.25 }, [`${ID}/tooth`]: { at: at(-2.75, 2.45), facing: PI / 2 - 0.25 } },
  beside, acts: { clear, strike, tooth: talk, pin },
  async begin(t) {
    const { props } = t, { extras } = t.o.game, pair = (dial: Vec, yaw: number, r: number): [THREE.Group, THREE.Group] => [props.add(hand(r * 0.56, 0.06), dial, yaw), props.add(hand(r * 0.86, 0.042), dial, yaw)];
    const shell = props.add(room, O), view = props.add((s) => { well(s); for (const e of [-1, 1]) inWell(s, e, () => stair(s, LOW + 2.4, 2.4)); }, O), wheels = WHEELS.map((w) => props.add((s) => gear(s, w.r, w.turns > 0 ? RUST : IRON), at(w.x, w.z, 0))), c = at(GREAT.x - THICK, GREAT.z, GREAT.y), great = props.add((s) => gear(s, GREAT.r, OILY, true), c), filed = props.add(tooth(false), c), whole = props.add(tooth(true), c);
    const inner = pair(at(0, S - 0.06, EYE), 0, PANE), front = props.add((s) => { clock(s); for (const e of [-1, 1]) s.at([e * SIDE, 0, 0], 0, () => stair(s, FIRST, 0)); }, WALL, A); front.visible = true;
    const lamps = (e: number): THREE.Group => props.add((s) => inWell(s, e, () => { light(s, LOW + 2.4); s.box([-2.6, LOW, 0.004], [2.6, 8.6, 0.012], WARM); }), O);
    const outer = pair(on(0, OUT + 0.1, HIGH), A, DIAL); for (const g of outer) g.visible = true;
    const it: Things = {
      room: null as unknown as Inside, leaf: props.add(leaf, on(-0.33, 0.62), A), paper: props.add(paper, O), book: props.add(book, O), bowls: [0, 1].map(() => props.add(bowl, O)), hands: [outer, inner], wheels, great, filed, whole, time: 19 * 60 + 25, to: 19 * 60 + 25, spin: 0, runs: true, wound: 0, lit: 'upper', ajar: 0, wants: 0, nav: null, band: null, goes: null, told: false,
      lights: [[props.add((s) => light(s, FIRST), on(SIDE, 0), A), props.add((s) => light(s, FIRST), on(-SIDE, 0), A)], [lamps(1), lamps(-1)]],
      solid: t.o.fight.phys.addStatic([{ ...on(0, 0.31, 3), hx: 0.38, hy: 3, hz: 0.31, rot: turn('y', A) }]),
    };
    it.leaf.visible = true; things.set(t, it);
    it.room = new Inside(t, { door: HATCH, solids, shows: [shell, view, great, ...wheels, ...inner], holds, turned: () => { const { quests } = t.o.visit; if (!it.room.on) it.told = false; lights(it, it.lit); dress(t, quests.on(ID) ? quests.step(ID)?.id ?? null : null); }, lamp: () => ({ at: at(0.6, -0.4, 3.6), power: 60, reach: 24 }),
      burns: () => [burn(at(0.6, -0.4, 3.6), 34), burn(at(-2.4, 1.7, 2.7), 13), burn(at(it.lit === 'upper' ? 2.7 : -2.7, 7.6, 3), 42), burn(at(2.4, -2.9, 2.5), 11)] });
    const { quests } = t.o.visit; let near = false, spoke = false;
    const keep = {
      tick(dt: number) {
        it.room.tick(); it.ajar += Math.max(-dt * 1.3, Math.min(dt * 1.3, it.wants - it.ajar)); it.time += Math.max(-40, Math.min(dt * 8, it.to - it.time)); if (it.runs) it.spin += dt * PACE;
        const now = t.o.near(on(0, 0), 42); if (now !== near) { near = now; folk(t); }
        // his two hours go round, one minute for ten of theirs: even, or ten minutes more for the one and less for the other
        if (it.goes !== null) { it.goes = (it.goes + dt) % 120; const cut = chosen(t) === 'set' ? 60 : 70, first = it.goes < cut; it.time = it.to = first ? 19 * 60 + 60 * it.goes / cut : 20 * 60 + 60 * (it.goes - cut) / (120 - cut); const lit = first ? 'upper' : 'lower'; if (lit !== it.lit) lights(it, lit); }
        if (!spoke && quests.late(ID) && !quests.done(ID) && t.o.calm && t.o.near(CHU, 4)) { spoke = true; t.scene('late'); t.cue('stopped-clock'); }
      },
      draw() { shows(it); }, stop() {},
    };
    extras.add(keep); stops.set(t, () => { extras.delete(keep); it.room.stop(); if (it.solid) t.o.fight.phys.world.removeRigidBody(it.solid); it.solid = null; });
  },
  sets(t, step) {
    const it = things.get(t); if (!it) return; const { quests } = t.o.visit, done = quests.done(ID), late = quests.late(ID) && !done;
    // it stops while he has to do with the great wheel; and for good, if he came too late
    it.runs = !late && step !== 'strike' && step !== 'tooth' && step !== 'pin'; it.wound = step === 'tooth' || step === 'pin' || done ? 1 : 0; it.wants = done || late ? 0 : 1; it.goes = done ? 62 : null;
    const now = late || step === 'strike' ? 19 * 60 + 55 : step === 'clear' ? 19 * 60 + 30 : step === 'tooth' || step === 'pin' ? 20 * 60 + 6 : 19 * 60 + 25; if (it.goes === null && !(step === 'strike' && it.room.on)) it.time = it.to = now;
    lights(it, late ? 'none' : step === 'tooth' || step === 'pin' || done ? 'lower' : 'upper'); if (step === 'tooth') it.told = true; dress(t, step);
  },
  after(t, fresh) {
    const it = things.get(t)!, set = chosen(t) === 'set'; let said = false, time = 0;
    if (fresh && it.room.on) { t.scene(set ? 'pinned' : 'as-she-is'); if (set) t.cast.get('old-chu').looks = () => at(WELL, 7.6, LOW + 4 + 2 * STOREY); }
    return {
      tick(dt) {
        time += dt; if (fresh) { if (!said && it.room.on && time > 0.8) { said = true; t.cue(set ? 'last-pin' : 'folds-the-paper'); if (!set) it.paper.visible = false; } return; }
        if (!said && t.o.calm && t.o.near(BEFORE, 4.5)) { said = true; t.scene('week-later'); t.cue('passing-by'); }
      },
      to: () => null,
    };
  },
  end(t) { stops.get(t)?.(); stops.delete(t); things.delete(t); },
};
export const INSIDE = { at, solids, WHEELS, O, W, N, S, THICK, WIND, COMES, DOOR, BEFORE };
