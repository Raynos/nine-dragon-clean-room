// Dead on Paper. A whole stair has had itself registered dead, to save the light bill, and it has worked too well: there is nobody on the company's map, and
// the fans stop at midnight. He gets sixty cards out of the records hall and finds that one of them is right.
// In the street stand only the steps they eat on, a door over them, a hatch under them, and the window. The hall, the old man's room and the cellar are closed
// rooms, one of them at a time (zone/stories/inside.ts), and nobody goes straight from one into another.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import type { BoxCol } from '../../../core/physics';
import { CREW } from '../../../foes/clips/crew';
import { send } from '../../../foes/kinds';
import { GridNav } from '../../../foes/nav';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Paint, Shape } from '../../../look/parts/shape';
import { ball, BLACK, BRASS, can, CARD, CHINA, dyed, INOX, p, PALE, PAPER, plain, RED_WOOD, turned, WOOD } from '../../../look/things/make';
import type { Show } from '../../../side/game';
import { Band } from '../../../zone/stories/band';
import { Inside } from '../../../zone/stories/inside';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { chair, stool } from '../../../zone/stories/things';
import { picture, under } from './papers/cards';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'dead-on-paper', HER = 'cards-woman', SON = 'cards-son', DAD = 'window-father';
const V = (x: number, y: number, z: number): Vec => ({ x, y, z });

// ---------------------------------------------------------------- where
/** the middle of the shut house's front, on the ground, and where it looks: `u` runs along the front (to the right as one comes out), `v` away from it */
const FRONT = V(-109.4, 110, -25.7), OUT = (58.7 * PI) / 180;
const at = (u: number, v: number, y = 0): Vec => V(FRONT.x + u * Math.cos(OUT) + v * Math.sin(OUT), FRONT.y + y, FRONT.z - u * Math.sin(OUT) + v * Math.cos(OUT));
/** five steps along the front, a landing before the door, and the hatch to the cellar under it */
const STEP = { n: 5, from: -1.15, tread: 0.3, rise: 0.17, deep: 1 } as const, HIGH = STEP.n * STEP.rise, LAND = STEP.from + STEP.n * STEP.tread, END = 1.2, DOOR = 0.78, WINDOW = { u: 0, y0: 6.1, y1: 7.2, half: 0.45 } as const;
/** the hall's way in: rungs up the rock to the light in its roof */
const RUNGS = V(-129.69, 110, -7), FOOT = V(RUNGS.x + Math.sin(OUT) * 0.9, RUNGS.y, RUNGS.z + Math.cos(OUT) * 0.9);
/** the three closed rooms: the middle of each floor, in the free air over the gorge where nothing of the city is, and one over the other (../../../districts/temple-street/card.ts lets him be there) */
const HALL = V(-108, 116, 30), ROOM = V(-108, 122, 20), CELLAR = V(-108, 127, 20);
const from = (o: Vec) => (x: number, z: number, y = 0): Vec => V(o.x + x, o.y + y, o.z + z), hall = from(HALL), room = from(ROOM), cellar = from(CELLAR);

// ---------------------------------------------------------------- who
const INK: RGB = [0.028, 0.03, 0.036], SHOE: RGB = [0.02, 0.017, 0.015], HAIR: RGB = [0.016, 0.014, 0.014], GREY: RGB = [0.3, 0.29, 0.28];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.05, sole: 0.012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
/** those who eat on the steps with her: on which seat, how high it is, and where they look */
const TABLE: Readonly<Record<string, { role: Role; at: Vec; turn: number; sits: number }>> = {
  'stair-plumber': { role: { seed: 9201, params: { sex: 0, age: 54, height: 1.7, build: 0.35, muscle: 0.3, skin: 0.46 }, outfit: wears([0.07, 0.085, 0.1], 0.4, 1.4, { col: [0.1, 0.095, 0.09], style: 'short' }) }, at: at(-0.72, 1.02), turn: 0.25, sits: 0.34 },
  'stair-aunt': { role: { seed: 9222, params: { sex: 1, age: 61, height: 1.54, build: 0.3, muscle: -0.2, skin: 0.42 }, outfit: wears([0.12, 0.06, 0.07], 0.6, 1.7, { col: GREY, style: 'bun' }) }, at: at(-1.05, 2.05), turn: PI - 0.7, sits: 0.42 },
  'stair-cook': { role: { seed: 9243, params: { sex: 0, age: 38, height: 1.66, build: 0.1, muscle: 0.1, skin: 0.4 }, outfit: wears([0.16, 0.14, 0.1], 0.35, 1, { col: HAIR, style: 'short', cut: 'parted' }) }, at: at(0.95, 1.75), turn: PI + 0.55, sits: 0.42 },
};
const ROLES: Readonly<Record<string, Role>> = {
  // neat, exact, and buttoned up to the neck
  [HER]: { seed: 9301, params: { sex: 1, age: 50, height: 1.58, build: -0.3, muscle: -0.2, skin: 0.38, face: { jawWidth: -0.2, cheek: 0.1, brow: -0.2, fat: -0.2 } }, outfit: wears([0.035, 0.045, 0.07], 0.6, 1.85, { col: [0.06, 0.057, 0.055], style: 'bun' }) },
  [SON]: { seed: 9322, params: { sex: 0, age: 24, height: 1.73, build: -0.4, muscle: 0.1, skin: 0.4, face: { fat: -0.3, eyeSize: 0.2, chin: 0.1 } }, outfit: wears([0.2, 0.19, 0.16], 0.3, 1.3, { col: HAIR, style: 'short' }) },
  [DAD]: { seed: 9343, params: { sex: 0, age: 71, height: 1.64, build: -0.4, muscle: -0.4, skin: 0.44 }, outfit: wears([0.08, 0.075, 0.07], 0.5, 1.85, { col: [0.42, 0.41, 0.39], style: 'short' }) },
  ...Object.fromEntries(Object.entries(TABLE).map(([who, { role }]) => [who, role])),
};
const COOKS = Object.keys(TABLE);
const HERS = { ...at(0.02, 1.02), sits: 0.68 } as const;

// ---------------------------------------------------------------- what stands in the street
const STONE = p('concrete-stained', [0.72, 0.7, 0.66], { grime: 0.8, wet: 0.2 }), LEAF = p('metal-green', [0.75, 0.42, 0.32], { grime: 0.6 }), RUST = p('metal-flaking', [0.45, 0.38, 0.33], { grime: 0.8 }), FLAME = plain([1, 0.62, 0.22], { glow: 1 }), WAX = plain([0.62, 0.58, 0.46], { wet: 0.4 }), BULB = plain([1, 0.84, 0.55], { glow: 1 }), NIGHT = plain([0.012, 0.014, 0.02], { wet: 0.8 }), INKPAD = plain([0.3, 0.02, 0.02], { wet: 0.7 });
/** in the front's own metres: x along it, z away from it */
function steps(s: Shape): void {
  for (let i = 0; i < STEP.n; i++) s.box([STEP.from + i * STEP.tread, 0, 0.02], [LAND, (i + 1) * STEP.rise, STEP.deep], STONE, { bevel: 0.012 }); s.box([LAND, 0, 0.02], [LAND + 0.09, HIGH, STEP.deep], STONE); s.box([END - 0.09, 0, 0.02], [END, HIGH, STEP.deep], STONE); s.box([LAND, HIGH - 0.12, 0.02], [END, HIGH, STEP.deep], STONE, { bevel: 0.012 }); s.box([LAND, 0, 0.02], [END, HIGH - 0.1, 0.4], NIGHT);
  // the house door over the landing, and its lamp's bracket
  for (const x of [DOOR - 0.42, DOOR + 0.42]) s.box([x - 0.05, HIGH, 0.01], [x + 0.05, HIGH + 2.08, 0.1], WOOD, { bevel: 0.006 }); s.box([DOOR - 0.47, HIGH + 2.03, 0.01], [DOOR + 0.47, HIGH + 2.13, 0.12], WOOD, { bevel: 0.006 }); s.box([DOOR - 0.38, HIGH, 0.01], [DOOR + 0.38, HIGH + 2.04, 0.05], LEAF, { bevel: 0.006 });
  for (const [y0, y1] of [[0.15, 0.9], [1.05, 1.9]] as const) s.box([DOOR - 0.29, HIGH + y0, 0.05], [DOOR + 0.29, HIGH + y1, 0.062], p('metal-green', [0.62, 0.34, 0.27], { grime: 0.7 }), { bevel: 0.005 }); s.tube([[DOOR + 0.3, HIGH + 1, 0.05], [DOOR + 0.3, HIGH + 1, 0.1]], 0.018, BRASS, 10);
  s.tube([[DOOR, HIGH + 2.3, 0], [DOOR, HIGH + 2.36, 0.2], [DOOR, HIGH + 2.28, 0.26]], 0.011, BLACK, 6);
}
const hatch = (s: Shape): void => { s.box([0, 0.02, -0.02], [END - LAND - 0.2, HIGH - 0.14, 0.02], RUST, { bevel: 0.006 }); for (const y of [0.16, 0.52]) s.box([0.03, y, 0.02], [END - LAND - 0.23, y + 0.05, 0.034], RUST); s.tube([[0.52, 0.3, 0.02], [0.52, 0.3, 0.06], [0.52, 0.42, 0.06], [0.52, 0.42, 0.02]], 0.009, INOX, 6); };
const candle = (s: Shape, x: number, y: number, z: number, high: number): void => { can(s, [x, y, z], 0.016, high, WAX, 9); ball(s, [x, y + high + 0.018, z], 0.011, FLAME, 8, 1.9); turned(s, [x, y, z], [[0.035, 0], [0.045, 0.008], [0.03, 0.01], [0, 0.01]], INOX, 12); };
/** supper: bowls, a pot, and a candle wherever somebody would step into something */
function supper(s: Shape): void {
  for (const [x, y, z, h] of [[-1, 0.17, 0.24, 0.12], [-0.36, 0.51, 0.3, 0.08], [0.27, 0.85, 0.22, 0.14], [-0.2, 0, 1.75, 0.1]] as const) candle(s, x, y, z, h);
  for (const [x, y, z] of [[-0.7, 0.34, 0.62], [-0.42, 0.51, 0.72], [0.28, 0.85, 0.62], [-0.62, 0.005, 1.7], [0.42, 0.005, 1.5]] as const) { turned(s, [x, y, z], [[0.028, 0], [0.032, 0.012], [0.062, 0.058], [0.058, 0.058], [0.026, 0.016], [0, 0.016]], CHINA, 18); turned(s, [x, y + 0.036, z], [[0.045, 0], [0, 0.012]], plain([0.66, 0.63, 0.54]), 12); s.tube([[x - 0.09, y + 0.066, z + 0.02], [x + 0.09, y + 0.062, z - 0.01]], 0.0035, WOOD, 5); }
  turned(s, [0.02, 0, 1.95], [[0.09, 0], [0.13, 0.03], [0.135, 0.13], [0.125, 0.13], [0.12, 0.05], [0, 0.05]], INOX, 22); turned(s, [0.02, 0.09, 1.95], [[0.12, 0], [0, 0.004]], plain([0.24, 0.12, 0.05], { wet: 0.9 }), 18);
}
const lit = (s: Shape): void => ball(s, [DOOR, HIGH + 2.22, 0.26], 0.045, BULB, 12);
/** a tray with so many big cups, all with their lids on: its middle at the origin */
const tray = (n: number) => (s: Shape): void => { s.box([-0.24, 0, -0.16], [0.24, 0.012, 0.16], RED_WOOD, { bevel: 0.004 }); for (const z of [-0.155, 0.155]) s.box([-0.24, 0.012, z - 0.006], [0.24, 0.035, z + 0.006], RED_WOOD); for (const x of [-0.235, 0.235]) s.box([x - 0.006, 0.012, -0.16], [x + 0.006, 0.035, 0.16], RED_WOOD); for (let i = 0; i < n; i++) cup(s, n === 1 ? 0 : -0.165 + (i % 4) * 0.11, 0.012, n === 1 ? 0 : i < 4 ? -0.065 : 0.065); };
function cup(s: Shape, x: number, y: number, z: number): void { turned(s, [x, y, z], [[0.03, 0], [0.041, 0.012], [0.045, 0.1], [0.041, 0.1], [0, 0.09]], CHINA, 20); turned(s, [x, y + 0.1, z], [[0.049, 0], [0.047, 0.01], [0.012, 0.022], [0.01, 0.034], [0, 0.037]], CHINA, 20); for (const h of [0.03, 0.035]) turned(s, [x, y + h, z], [[0.0435, 0], [0.0438, 0.003]], plain([0.03, 0.08, 0.26], { wet: 0.9 }), 20); }
/** all sixty beside her with a band round them, one by itself, the inkpad and the stamp */
function cards(s: Shape): void { for (let i = 0; i < 12; i++) s.box([-0.07 + (i % 3) * 0.002, i * 0.0075, -0.1 + (i % 2) * 0.002], [0.07, i * 0.0075 + 0.0065, 0.1], PAPER); s.box([-0.073, 0, -0.012], [0.073, 0.092, 0.012], plain([0.3, 0.04, 0.03])); s.box([0.13, 0, -0.1], [0.27, 0.003, 0.1], PAPER); s.box([-0.24, 0, -0.05], [-0.12, 0.014, 0.05], INOX, { bevel: 0.004 }); s.box([-0.23, 0.014, -0.042], [-0.13, 0.017, 0.042], INKPAD); }
const stampOf = (s: Shape): void => { s.box([-0.03, 0, -0.016], [0.03, 0.022, 0.016], WOOD, { bevel: 0.003 }); turned(s, [0, 0.022, 0], [[0.011, 0], [0.009, 0.03], [0.017, 0.05], [0.012, 0.066], [0, 0.07]], WOOD, 14); };
/** the frame before the city's own pane; and one of its two leaves, hung at the origin along +x */
const frame = (s: Shape): void => { const { half: h, y0, y1 } = WINDOW; for (const x of [-h, h]) s.box([x - 0.04, y0 - 0.04, 0.02], [x + 0.04, y1 + 0.04, 0.1], WOOD, { bevel: 0.005 }); for (const y of [y0, y1]) s.box([-h - 0.09, y - 0.04, 0.02], [h + 0.09, y + 0.04, y === y0 ? 0.2 : 0.11], WOOD, { bevel: 0.005 }); };
const leaf = (s: Shape): void => { const w = WINDOW.half - 0.05, h = WINDOW.y1 - WINDOW.y0 - 0.1; for (const x of [0.02, w - 0.02]) s.box([x - 0.02, 0, -0.012], [x + 0.02, h, 0.012], WOOD); for (const y of [0.02, h / 2, h - 0.02]) s.box([0, y - 0.02, -0.012], [w, y + 0.02, 0.012], WOOD); };
/** the way into the hall: a grey door that is shut, and rungs beside it that go up out of sight. Its middle on the ground, its back to the rock */
function gate(s: Shape): void { s.box([-0.75, 0, -0.5], [0.75, 2.5, 0.04], STONE, { bevel: 0.02 }); s.box([-0.6, 0.02, 0.04], [0.2, 2.1, 0.08], p('metal-flaking', [0.6, 0.64, 0.68], { grime: 0.6 }), { bevel: 0.006 }); for (const x of [-0.5, 0.1]) s.box([x - 0.03, 0.2, 0.08], [x + 0.03, 1.95, 0.09], RUST); s.box([-0.02, 0.98, 0.08], [0.1, 1.12, 0.1], BRASS); for (let i = 0; i < 14; i++) s.tube([[0.34, 0.35 + i * 0.3, 0.02], [0.34, 0.35 + i * 0.3, 0.13], [0.66, 0.35 + i * 0.3, 0.13], [0.66, 0.35 + i * 0.3, 0.02]], 0.013, INOX, 6); s.box([0.3, 2.5, -0.5], [0.7, 4.6, 0], STONE); }
const loose = (s: Shape): void => { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.35 + (i % 11) * 0.17; s.at([Math.cos(a) * r, 0.002 + (i % 4) * 0.002, 0.9 + Math.abs(Math.sin(a)) * r], (i * 47) % 360, () => s.box([-0.07, 0, -0.1], [0.07, 0.002, 0.1], PAPER)); } };

// ---------------------------------------------------------------- the closed rooms
type Box = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, paint: Paint];
const LIME = p('plaster-mossy', [0.92, 0.9, 0.82], { grime: 0.7 }), OIL = p('plaster-teal', [0.6, 0.84, 0.72], { grime: 0.9, wet: 0.3 }), SLAB = p('concrete-stained', [0.66, 0.65, 0.62], { grime: 0.8, wet: 0.2 }), OAK = p('wood-dark', [1.9, 1.25, 0.85], { grime: 0.5, wet: 0.2 }), FACE = p('wood-dark', [2.3, 1.6, 1.1], { grime: 0.4, wet: 0.25 });
/** a room of flat walls round a floor: x0 x1 z0 z1, height */
const walls = (x0: number, x1: number, z0: number, z1: number, h: number, wall: Paint, floor: Paint): Box[] => [[x0, x1, -0.2, 0, z0, z1, floor], [x0, x1, h, h + 0.15, z0, z1, LIME], [x0 - 0.15, x0, -0.2, h, z0, z1, wall], [x1, x1 + 0.15, -0.2, h, z0, z1, wall], [x0 - 0.15, x1 + 0.15, -0.2, h, z0 - 0.15, z0, wall], [x0 - 0.15, x1 + 0.15, -0.2, h, z1, z1 + 0.15, wall]];
const solid = (o: Vec, all: readonly Box[]): BoxCol[] => all.map(([x0, x1, y0, y1, z0, z1]) => ({ x: o.x + (x0 + x1) / 2, y: o.y + (y0 + y1) / 2, z: o.z + (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 }));
const holds = (o: Vec, x: number, z0: number, z1: number, h: number) => (q: Vec): boolean => Math.abs(q.x - o.x) < x + 0.5 && q.z > o.z + z0 - 0.5 && q.z < o.z + z1 + 0.5 && q.y > o.y - 0.8 && q.y < o.y + h + 0.5;

/** the records hall, to the numbers of its game (story/games.json, five-that-dont-fit): six rows of drawers, a table at the far end, the ladder by the wall */
const TALL = 3.4, ROWS: readonly (readonly [number, number, number, number])[] = [-4.5, 0, 4.5].flatMap((x) => [-6, -15].map((z) => [x, z, 0.6, 3] as const)), DESK = { z: -22.35, high: 0.78, half: 0.95, deep: 0.4 } as const, LADDER = V(-7, 0, 1.4), LAMPS = [-1.5, -10.5, -19.8] as const;
/** where lamps hang in it: two to each aisle, one at each end of the cross aisle, one over the table */ const HUNG: readonly (readonly [number, number])[] = [[-2.25, -1.5], [2.25, -1.5], [-2.25, -10.5], [2.25, -10.5], [-5, -20.3], [5, -20.3], [0, DESK.z]];
const hallBoxes = (): Box[] => [...walls(-7.9, 7.9, -23.5, 3.3, TALL + 0.3, OIL, SLAB), ...ROWS.map(([x, z, hx, hz]): Box => [x - hx, x + hx, 0, TALL, z - hz, z + hz, OAK]), [-7.9, -7.3, 0, TALL, -23, -0.4, OAK], [7.3, 7.9, 0, TALL, -23, 3, OAK], [-DESK.half, DESK.half, 0, DESK.high, DESK.z - DESK.deep, DESK.z + DESK.deep, WOOD]];
function records(s: Shape): void {
  for (const [x0, x1, y0, y1, z0, z1, paint] of hallBoxes().slice(0, -1)) s.box([x0, y0, z0], [x1, y1, z1], paint);
  // every drawer has a brass pull, and a slip of paper over it
  const front = (x: number, e: number, z0: number, z1: number): void => { const n = Math.round((z1 - z0) / 0.5), w = (z1 - z0) / n; for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const a = z0 + i * w, y = 0.12 + k * 0.405; s.box([Math.min(x, x + e * 0.018), y, a + 0.02], [Math.max(x, x + e * 0.018), y + 0.375, a + w - 0.02], (i * 7 + k * 3) % 11 ? FACE : OAK); s.box([Math.min(x + e * 0.018, x + e * 0.04), y + 0.12, a + w / 2 - 0.05], [Math.max(x + e * 0.018, x + e * 0.04), y + 0.145, a + w / 2 + 0.05], BRASS); s.box([Math.min(x + e * 0.018, x + e * 0.022), y + 0.2, a + w / 2 - 0.06], [Math.max(x + e * 0.018, x + e * 0.022), y + 0.28, a + w / 2 + 0.06], PALE); } };
  for (const [x, z, hx, hz] of ROWS) for (const e of [-1, 1]) front(x + e * hx, e, z - hz, z + hz); front(-7.3, 1, -23, -0.4); front(7.3, -1, -23, 3);
  // the doors the others come through, the table, its lamp, a lamp to each aisle, and the ladder on its rail
  for (const x of [-0.52, 0.52]) s.box([x - 0.5, 0, 3.22], [x + 0.5, 2.3, 3.3], p('metal-green', [0.55, 0.7, 0.66], { grime: 0.6 }), { bevel: 0.01 }); s.box([-1.12, 2.3, 3.18], [1.12, 2.42, 3.3], WOOD); for (const x of [-0.1, 0.1]) s.box([x - 0.02, 0.95, 3.16], [x + 0.02, 1.2, 3.22], BRASS);
  s.box([-DESK.half, DESK.high - 0.05, DESK.z - DESK.deep], [DESK.half, DESK.high, DESK.z + DESK.deep], RED_WOOD, { bevel: 0.012 }); for (const x of [-0.88, 0.88]) for (const z of [-0.33, 0.33]) s.box([x - 0.035, 0, DESK.z + z - 0.035], [x + 0.035, DESK.high - 0.05, DESK.z + z + 0.035], WOOD); s.box([-0.9, DESK.high - 0.2, DESK.z + 0.3], [0.9, DESK.high - 0.05, DESK.z + 0.36], WOOD);
  for (const [x, z] of HUNG) { const y = z === DESK.z ? 2 : 2.7; s.tube([[x, TALL + 0.3, z], [x, y + 0.16, z]], 0.007, BLACK, 5); turned(s, [x, y, z], [[0.2, 0], [0.1, 0.11], [0.03, 0.17]], p('metal-green', [0.7, 0.9, 0.8]), 20); ball(s, [x, y + 0.02, z], z === DESK.z ? 0.05 : 0.032, BULB, 10); }
  s.tube([[LADDER.x - 0.25, 3.2, -22.5], [LADDER.x - 0.25, 3.2, 3]], 0.02, BRASS, 8); for (const z of [-0.24, 0.24]) s.tube([[LADDER.x + 0.42, 0.02, LADDER.z + z], [LADDER.x - 0.22, TALL + 0.28, LADDER.z + z]], 0.026, WOOD, 7); for (let i = 1; i < 12; i++) { const k = i / 12; s.tube([[LADDER.x + 0.42 - 0.64 * k, k * 3.66, LADDER.z - 0.24], [LADDER.x + 0.42 - 0.64 * k, k * 3.66, LADDER.z + 0.24]], 0.017, WOOD, 6); }
  s.box([LADDER.x - 0.5, TALL + 0.28, LADDER.z - 0.6], [LADDER.x + 0.7, TALL + 0.302, LADDER.z + 0.6], plain([0.2, 0.28, 0.42], { glow: 0.35 })); for (const x of [-0.1, 0.3]) s.box([LADDER.x + x - 0.02, TALL + 0.26, LADDER.z - 0.6], [LADDER.x + x + 0.02, TALL + 0.29, LADDER.z + 0.6], BLACK);
}
/** the old man's room: a door open behind one, a chair at the window with its back to it, and a sill */
const roomBoxes = (): Box[] => [...walls(-1.6, 1.6, -2.4, 1.6, 2.6, OIL, p('wood-planks', [0.8, 0.62, 0.46], { grime: 0.7 })), [-0.32, 0.32, 0, 1, -1.75, -1.2, WOOD], [-0.75, 0.75, 0.8, 0.86, -2.4, -2.05, WOOD]];
const SILL = -2.2;
function home(s: Shape): void {
  for (const [x0, x1, y0, y1, z0, z1, paint] of roomBoxes().slice(0, 6)) s.box([x0, y0, z0], [x1, y1, z1], paint); s.box([-0.8, 0.8, -2.4], [0.8, 0.86, -2.02], WOOD, { bevel: 0.01 });
  // the bed that somebody makes every morning, a shelf, the lamp
  s.box([0.75, 0, -1.5], [1.58, 0.42, 0.5], WOOD); s.box([0.77, 0.42, -1.48], [1.57, 0.52, 0.48], dyed([0.24, 0.23, 0.2]), { bevel: 0.03 }); s.box([0.77, 0.52, -0.6], [1.57, 0.56, 0.48], dyed([0.08, 0.12, 0.16]), { bevel: 0.015 }); s.box([0.9, 0.52, -1.42], [1.45, 0.62, -1.08], dyed([0.4, 0.38, 0.33]), { bevel: 0.04 });
  s.box([-1.6, 1.4, -1], [-1.36, 1.43, 0.3], WOOD); for (let i = 0; i < 5; i++) can(s, [-1.48, 1.43, -0.85 + i * 0.22], 0.045, 0.1 + (i % 3) * 0.03, i % 2 ? INOX : CARD, 12); s.tube([[0, 2.6, -0.3], [0, 2.3, -0.3]], 0.006, BLACK, 5); ball(s, [0, 2.26, -0.3], 0.036, BULB, 10); s.box([-0.45, 0, 1.55], [0.45, 2.1, 1.6], LEAF, { bevel: 0.006 });
}
const pane = (open: boolean) => (s: Shape): void => { s.box([-0.62, 0.9, SILL - 0.19], [0.62, 2.1, SILL - 0.16], plain(open ? [0.3, 0.38, 0.5] : [0.09, 0.12, 0.19], { glow: open ? 0.6 : 0.25 })); for (const x of [-0.62, 0.62]) s.box([x - 0.04, 0.86, SILL - 0.18], [x + 0.04, 2.14, SILL - 0.08], WOOD); s.box([-0.66, 2.1, SILL - 0.18], [0.66, 2.18, SILL - 0.08], WOOD); if (open) for (const e of [-1, 1]) s.at([e * 0.62, 0.9, SILL - 0.1], e * 75, () => { for (const y of [0, 0.57, 1.16]) s.box([e < 0 ? 0 : -0.58, y, -0.012], [e < 0 ? 0.58 : 0, y + 0.04, 0.012], WOOD); }); else { s.box([-0.025, 0.9, SILL - 0.16], [0.025, 2.1, SILL - 0.12], WOOD); s.box([-0.62, 1.48, SILL - 0.16], [0.62, 1.52, SILL - 0.12], WOOD); } };
const cups = (n: number) => (s: Shape): void => { for (let i = 0; i < n; i++) cup(s, -0.62 + i * 0.2, 0.86, SILL + (i % 2) * 0.05 + 0.04); };
/** the cellar: a few steps down, and a wheel taller than a man */
const cellarBoxes = (): Box[] => [...walls(-2.6, 2.6, -2.8, 2.4, 2.7, p('concrete-dark', [0.9, 0.78, 0.68], { grime: 0.9, wet: 0.3 }), SLAB), [-1.3, 1.3, 0, 2.3, -2.8, -1.5, RUST]];
const HUB = { y: 1.18, z: -1.32, r: 1.05, grip: 0.62 } as const;
function vault(s: Shape): void {
  for (const [x0, x1, y0, y1, z0, z1, paint] of cellarBoxes().slice(0, 6)) s.box([x0, y0, z0], [x1, y1, z1], paint); for (let i = 0; i < 4; i++) s.box([1.5, 0, 0.9 + i * 0.3], [2.6, 0.18 * (i + 1), 2.4], SLAB, { bevel: 0.012 });
  // the housing with its slats, and the pipe that goes up to all their rooms
  s.box([-1.25, 0, -2.8], [1.25, 2.3, -1.85], RUST, { bevel: 0.02 }); for (let i = 0; i < 9; i++) s.box([-1.05, 0.2 + i * 0.23, -1.85], [1.05, 0.25 + i * 0.23, -1.81], DARKER); s.tube([[0, 2.2, -2.3], [0, 2.7, -2.3]], 0.3, RUST, 18, true); for (const x of [-0.72, 0.72]) s.box([x - 0.07, 0, -1.6], [x + 0.07, HUB.y + 0.1, -1.44], RUST, { bevel: 0.01 }); s.box([-0.8, HUB.y - 0.07, -1.6], [0.8, HUB.y + 0.07, -1.46], RUST, { bevel: 0.01 }); candle(s, -2.1, 0, 0.4, 0.16); candle(s, 1.7, 0.18, 1.02, 0.09);
}
const DARKER = p('metal-flaking', [0.28, 0.24, 0.22], { grime: 0.9 });
/** a rim, eight spokes, and the handle that somebody wore bright a hundred years ago: its axle at the origin, along z */
function wheel(s: Shape): void { const ring = Array.from({ length: 41 }, (_, i): [number, number, number] => [Math.cos((i * PI) / 20) * HUB.r, Math.sin((i * PI) / 20) * HUB.r, 0]); s.tube(ring, 0.045, DARKER, 9); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; s.tube([[0, 0, 0], [Math.cos(a) * HUB.r, Math.sin(a) * HUB.r, 0]], 0.022, DARKER, 7); } s.tube([[0, 0, -0.16], [0, 0, 0.07]], 0.09, DARKER, 14); s.tube([[HUB.grip, 0, 0], [HUB.grip, 0, 0.3]], 0.024, INOX, 12); }

// ---------------------------------------------------------------- the five cards on the table
/** Where the game thinks of a table one wide and one deep, there is this one: its things as pictures lying on it, drawn by side/pictures.ts */
class Laid {
  readonly group = new THREE.Group(); private readonly all = new Map<string, THREE.Mesh>(); private readonly flat = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2); private shown = '';
  /** where each thing lies now: the buttons over them look here too */ readonly spots: Record<string, { at: Vec; says: string }> = {};
  constructor(ids: readonly string[]) { for (const id of ids) this.spots[id] = { at: hall(0, DESK.z, DESK.high), says: id }; this.group.visible = false; }
  private card(name: string, svg: string): THREE.Mesh {
    let m = this.all.get(name); if (m) return m; const skin = new THREE.MeshStandardNodeMaterial({ color: 0xcfc4ab, roughness: 0.85 }); m = new THREE.Mesh(this.flat, skin); m.receiveShadow = true; this.group.add(m); this.all.set(name, m);
    if (typeof Image !== 'undefined' && typeof document !== 'undefined') { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = 400; c.height = 560; c.getContext('2d')!.drawImage(img, 0, 0, 400, 560); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; skin.map = t; skin.color.set(0xa39c90); /* (right under the lamp white paper washed out all that is drawn on it) */ skin.transparent = true; skin.needsUpdate = true; }; img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="560"'))}`; }
    return m;
  }
  private lay(m: THREE.Mesh, x: number, y: number, wide: number, up = 0): void { const w = DESK.half * 1.56; m.visible = true; m.scale.set(wide * w, 1, wide * w * 1.4); m.position.set(HALL.x + (x - 0.5) * w, HALL.y + DESK.high + 0.004 + up, HALL.z + DESK.z + (y - 0.47) * DESK.deep * 1.9); }
  /** every card of theirs, as it lies this moment. The fifth, with nothing wrong on it, lies there all the time */
  shows(show: Show | null, table: { back: string; spots: readonly { id: string; draw: string; x: number; y: number; w: number; h: number }[]; taken: readonly string[] } | null): void {
    const key = JSON.stringify([show?.light, table?.back, table?.spots.map((q) => q.draw), table?.taken]); if (key === this.shown) return; this.shown = key; for (const m of this.all.values()) m.visible = false;
    this.lay(this.card('old man', under('table old-man')), 1.05, 0.2, 0.12); const back = table && under(table.back); if (back) this.lay(this.card(table.back, back), 0.5, 0.24, 0.17);
    for (const q of table?.spots ?? []) { const x = q.x + q.w / 2, y = q.y + q.h / 2, on = table!.taken.includes(q.id), m = this.card(q.draw, picture(q.draw)); this.lay(m, x, y, q.w, on ? 0.03 : 0.002); const spot = this.spots[q.id]; if (spot) { spot.at = V(m.position.x, m.position.y, m.position.z); spot.says = q.draw; } }
  }
  stop(): void { this.group.removeFromParent(); this.flat.dispose(); for (const m of this.all.values()) { const s = m.material as THREE.MeshStandardNodeMaterial; s.map?.dispose(); s.dispose(); } }
}
/** all things that lie on that table in one of its rounds */
const ONCE = ['lee', 'wong', 'chan', 'ho', 'fong', 'mak', 'glasses', 'cap', 'twin', 'plait', 'bald', 'stuck', 'grey', 'girl', 'mother', 'stamp', 'pencil', 'rubber', 'drawer'];

// ---------------------------------------------------------------- what is there now
interface Things {
  hall: Inside; room: Inside; cellar: Inside; out: THREE.Group[]; supper: THREE.Group; lit: THREE.Group; hatch: THREE.Group; leaves: THREE.Group[]; cards: THREE.Group; stamp: THREE.Group; tray: THREE.Group; seven: THREE.Group; loose: THREE.Group;
  chair: THREE.Group; panes: THREE.Group[]; cups: THREE.Group[]; wheel: THREE.Group; laid: Laid; sneaks: Side; sorts: Side; /** which of the hall's two games he is at */ part: 0 | 1; /** how fast the wheel goes (rad/s) */ goes: number; carries: 'tray' | 'seven' | null;
}
const things = new WeakMap<Tools, Things>(), stops = new WeakMap<Tools, () => void>();
const chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'cards') ?? null, past = (t: Tools, step: string): boolean => t.o.visit.quests.done(ID) || !!t.o.visit.quests.past(ID, step);
const face = (f: number): number => OUT + f;
/** who sits in his window, and what stands on its sill: only while one is in that room */
function upstairs(t: Tools): void {
  const it = things.get(t)!, { cast } = t, on = it.room.on, gone = t.o.visit.quests.done(ID) && chose(t) === 'back'; if (!cast.made(DAD)) return;
  it.chair.visible = on; it.panes[0]!.visible = on && !gone; it.panes[1]!.visible = on && gone; it.cups[0]!.visible = on && !gone; if (on && !gone) { cast.put(DAD, { ...room(0, -1.35), facing: PI, sits: 0.46 }).looks = null; if (!past(t, 'hall')) { const s = cast.put(SON, { ...room(-0.85, -1.75), facing: PI + 0.5 }); s.bears = null; s.looks = () => room(-0.3, SILL); } } else cast.hide(DAD);
}
/** up the steps after the young man, and down again */
const up = (t: Tools) => ({ id: `${ID} up`, at: at(DOOR, 1.15, 0.4), reach: 1.9, word: 'Go up', press: () => things.get(t)!.room.moves({ at: room(0, 1), facing: PI }) });
const down = (t: Tools) => ({ id: `${ID} down`, at: room(0, 1.35), reach: 1.3, word: 'Go down', press: () => things.get(t)!.room.leaves({ at: at(DOOR - 0.4, 1.7), facing: OUT }) });
/** into the hall by the light in its roof, and out by the ladder */
const climbs = (t: Tools) => ({ id: `${ID} in`, at: RUNGS, reach: 2, word: 'Climb up', press: () => things.get(t)!.hall.moves({ at: hall(-6, 1.5, 0.05), facing: PI }) });
const leaves = (t: Tools, then?: () => void) => ({ id: `${ID} out`, at: hall(LADDER.x + 0.5, LADDER.z), reach: 1.7, word: 'Climb out', press: () => things.get(t)!.hall.leaves({ at: FOOT, facing: OUT }, then) });

/** the small games know the story only by these: when one of them is over, its next part follows */
const lends = (t: Tools, done: () => void): Tools => ({ o: t.o, quest: t.quest, cast: t.cast, props: t.props, begins: () => t.begins(), done, talks: (id, then) => t.talks(id, then), scene: (id) => t.scene(id), cue: (n) => t.cue(n), get quiet() { return t.quiet; } });
/** he goes past two lamps to the table, and there puts right what does not fit */
function sorting(t: Tools): Act {
  const it = things.get(t)!, { cast } = t, in_ = climbs(t), out = leaves(t), rise = up(t), fall = down(t); it.part = 0; let act: Act | null = null, was = 0, time = 0, leg = 0;
  return {
    tick(dt) {
      // the young man goes by with a tray, up to his father
      time += dt; const s = cast.get(SON); if (leg === 0 && time > 0.8 && !it.hall.on) { leg = 1; const q = at(-1.35, 1.35), a = at(-1.9, 2.5); s.put(a.x, a.z, face(-2.2)); cast.put(SON, { ...a, facing: face(-2.2) }).bears = 'load'; it.carries = 'tray'; t.scene('tray'); s.goes(q.x, q.z, face(PI / 2), 1); } else if (leg === 1 && !s.walking) { leg = 2; t.cue('tray-goes-by'); } else if (leg === 2 && t.quiet && time > 4) { leg = 3; const q = at(DOOR - 0.15, 1.2); s.goes(q.x, q.z, face(PI), 0.9); } else if (leg === 3 && !s.walking) { leg = 4; it.carries = null; if (!it.room.on) cast.hide(SON); t.o.game.sound('door', at(DOOR, 0.2, 1)); }
      if (!it.hall.on) { act?.end?.(); act = null; it.part = 0; return; } if (it.hall.busy) return; if (!act || was !== it.part) { act?.end?.(); was = it.part; act = (it.part ? it.sorts : it.sneaks).act(); } act.tick?.(dt);
    },
    draw: (dt) => { if (it.hall.on) act?.draw?.(dt); }, offers: () => (it.hall.on ? [...(act?.offers?.() ?? []), out] : it.room.on ? [fall] : [in_, rise]), to: () => (it.hall.on ? act?.to?.() ?? hall(0, -21) : RUNGS), end: () => { act?.end?.(); it.carries = null; },
  };
}
/** the drawer squeaked: four more are on the stairs. He is out of it when they lie there and he has climbed the ladder */
function fights(t: Tools): Act {
  const it = things.get(t)!, { o } = t, in_ = climbs(t); let band: Band | null = null, nav: GridNav | null = null, over = false; const all = 4, done = (): boolean => (o.visit.won.fallen['records-guards'] ?? []).length >= all, ends = (): void => { if (!over && done()) { over = true; t.done(); } }, out = leaves(t, ends);
  const begins = (): Band => new Band(t, { foes: 'records-guards', den: ID, groups: [2, 2], turns: true, near: 40, out: () => !it.hall.on, sends: (i, as) => { const { fight } = o; nav ??= new GridNav(fight.phys, { min: hall(-7.9, -23.5, -0.4), max: hall(7.9, 3.3, 1.8) }); if (i % 2 === 0) o.game.sound('door', hall(0, 3)); return send(fight, 'baton', shownLevel(t.quest), hall(i % 2 ? 0.6 : -0.6, 2.4, 0.03), { facing: PI, ...as, nav: nav as never }); } });
  return {
    tick() { if (it.hall.busy) return; if (!it.hall.on) { band?.end(); band = null; nav = null; ends(); return; } if (!done()) { band ??= begins(); band.tick(); } },
    offers: () => (it.hall.on ? [out] : [in_]), to: () => (!it.hall.on ? RUNGS : done() ? hall(LADDER.x + 0.5, LADDER.z) : band?.to ?? hall(0, 2.6)), count: () => ({ have: (o.visit.won.fallen['records-guards'] ?? []).length, of: all }), end: () => { band?.end(); },
  };
}
/** heavy for three turns, and then it isn't */
const TURNS = 6, PACE = 2.6;
function turning(t: Tools): Act {
  const it = things.get(t)!, { cast, o } = t, by = cellar(HUB.grip * 0.4, HUB.z, 1), go = { id: `${ID} turns`, at: by, reach: 1.9, word: 'Turn the wheel', hold: TURNS, press: () => { leg = 1; } }; let leg = 0, time = 0, near = false;
  const in_ = { id: `${ID} cellar`, at: at((LAND + END) / 2, STEP.deep + 0.15, 0.4), reach: 1.9, word: 'Go down', press: () => it.cellar.moves({ at: cellar(1, 1, 0.03), facing: PI + 0.5 }) }, out = rises(t);
  return {
    tick(dt) {
      if (!it.cellar.on) { if (leg < 2) { leg = 0; it.goes = 0; } return; } near = o.near(by, 2); const held = leg === 0 && near && o.game.hand.isHeld('interact');
      it.goes += Math.max(-1.4 * dt, Math.min((leg ? 1.1 : 0.5) * dt, (leg ? PACE : held ? 2 : 0) - it.goes)); if (leg === 0) return; time += dt;
      if (leg === 1 && time > 1.6) { leg = 2; t.scene('fan'); const a = cellar(2, 1.7), q = cellar(0.95, -0.55); cast.put(SON, { ...a, facing: PI }).bears = null; cast.get(SON).goes(q.x, q.z, PI + 0.6, 1.1); } else if (leg === 2 && !cast.get(SON).walking) { leg = 3; time = 0; t.cue('turns-by-itself'); } else if (leg === 3 && time > 1 && t.quiet) { leg = 4; t.done(); }
    },
    offers: () => (it.cellar.on ? (leg === 0 ? [go, out] : [out]) : [in_]), to: () => (it.cellar.on ? by : in_.at),
  };
}
const rises = (t: Tools) => ({ id: `${ID} rises`, at: cellar(2.05, 1.1, 0.2), reach: 1.5, word: 'Go up', press: () => things.get(t)!.cellar.leaves({ at: at((LAND + END) / 2, 1.9), facing: OUT }) });
/** he sees it from over the table, and the table is lit */
const lens = (aspect: number): { eye: Vec; look: { yaw: number; pitch: number }; fov: number } => (aspect < 1 ? { eye: hall(0, DESK.z + 1.3, DESK.high + 1.9), look: { yaw: 0, pitch: -0.98 }, fov: 78 } : { eye: hall(0, DESK.z + 0.85, DESK.high + 1.22), look: { yaw: 0, pitch: -0.97 }, fov: 52 });

// ---------------------------------------------------------------- its lamps
type Burn = { at: readonly [number, number, number]; colour: RGB; power: number };
const WARM: RGB = [1, 0.78, 0.5], COOL: RGB = [0.5, 0.68, 1], FIRE: RGB = [1, 0.6, 0.28], burn = (q: Vec, power: number, colour: RGB): Burn => ({ at: [q.x, q.y, q.z], colour, power });
/** the four of the hall's eight (one is the night in its roof) that are nearest to him: more can't burn in a room, and the others are out of reach */
const HANGS: readonly Burn[] = [...HUNG.map(([x, z]) => (z === DESK.z ? burn(hall(x, z + 0.1, 1.9), 13, WARM) : burn(hall(x, z, 2.62), 26, WARM))), burn(hall(LADDER.x + 0.7, LADDER.z - 0.2, 2.7), 14, COOL)];
const burnsNear = (h: Vec): Burn[] => { const off = ({ at: [x, , z] }: Burn): number => Math.hypot(x - h.x, z - h.z); return [...HANGS].sort((a, b) => off(a) - off(b)).slice(0, 4); };

const PAPERS = 'temple-street.papers';
export const story: Story = {
  /* (the paper patrol walks the only ledge between her steps and the rungs) */ rests: [PAPERS], quest: ID, giver: HER, roles: ROLES, places: { 'dead-stair': at(0, 1.6), 'records-hall': RUNGS, 'cellar-fan': at((LAND + END) / 2, 1.3) }, apart: ['the-red-scarf'],
  stands: { [`${ID}/stair`]: { at: at(0.05, 2.45), facing: face(PI) }, [`${ID}/cards`]: { at: at(0.05, 2.45), facing: face(PI) } }, acts: { hall: sorting, out: fights, fan: turning },
  async begin(t) {
    const { props, o } = t, { extras, scene } = o.game, add = (draw: (s: Shape) => void, where: Vec = FRONT, yaw = OUT): THREE.Group => props.add(draw, where, yaw), inside = (draw: (s: Shape) => void, where: Vec): THREE.Group => props.add(draw, where), laid = new Laid(ONCE); scene.add(laid.group);
    const shells = [inside(records, HALL), inside(home, ROOM), inside(vault, CELLAR)], wheel_ = inside(wheel, cellar(0, HUB.z, HUB.y)), it = {
      out: [add(steps), add(frame), add((s) => stool(s), at(-1.05, 2.05), face(PI - 0.7)), add((s) => stool(s), at(0.95, 1.75), face(PI + 0.55)), add(gate, RUNGS)], supper: add(supper), lit: add(lit), hatch: add(hatch, at(LAND + 0.1, STEP.deep - 0.02)), leaves: [-1, 1].map((e) => { const g = add((s) => s.at([0, 0, 0], e < 0 ? 0 : 180, () => leaf(s)), at(e * (WINDOW.half - 0.04), 0.13, WINDOW.y0 + 0.05)); return g; }),
      cards: add(cards, at(0.62, 0.62, HIGH + 0.002)), stamp: add(stampOf), tray: add(tray(1)), seven: add(tray(7)), loose: add(loose, RUNGS), chair: inside((s) => chair(s), room(0, -1.35)), panes: [inside(pane(false), ROOM), inside(pane(true), ROOM)], cups: [inside(cups(6), ROOM)], wheel: wheel_, laid, part: 0, goes: 0, carries: null,
    } as unknown as Things; it.chair.rotation.y = PI; things.set(t, it);
    // (the lamp hangs over the aisle he is in: there is one to each)
    let hangs: Vec = hall(0, LAMPS[0], 2.6); it.hall = new Inside(t, { door: hall(LADDER.x + 0.5, LADDER.z), sunless: true, burns: () => burnsNear(o.game.hero.pos), solids: () => solid(HALL, hallBoxes()), shows: [shells[0]!, laid.group], holds: holds(HALL, 7.9, -23.5, 3.3, TALL), lamp: () => { const h = o.game.hero.pos, z = LAMPS.reduce((a, b) => (Math.abs(h.z - HALL.z - b) < Math.abs(h.z - HALL.z - a) ? b : a)), to = z === LAMPS[2] ? hall(0, DESK.z + 0.25, 1.95) : hall(Math.sign(h.x - HALL.x || 1) * 2.25, z, 2.6); hangs = V(hangs.x + (to.x - hangs.x) * 0.06, hangs.y + (to.y - hangs.y) * 0.06, hangs.z + (to.z - hangs.z) * 0.06); return { at: hangs, power: 15, reach: 13 }; } });
    it.room = new Inside(t, { door: room(0, 1.35), sunless: true, burns: () => [burn(room(0, -0.3, 2.1), 9, WARM), burn(room(0, SILL + 0.1, 1.6), 2.5, COOL)], solids: () => solid(ROOM, roomBoxes()), shows: [shells[1]!], holds: holds(ROOM, 1.6, -2.4, 1.6, 2.6), turned: () => upstairs(t), lamp: () => ({ at: room(0, -0.3, 2.15), power: 7, reach: 6 }) });
    it.cellar = new Inside(t, { door: cellar(2.05, 1.1, 0.2), sunless: true, burns: () => [burn(cellar(-2, 0.5, 0.75), 9, FIRE), burn(cellar(1.6, 1, 0.8), 7, FIRE), burn(cellar(0, -0.6, 2.4), 2.5, COOL)], solids: () => solid(CELLAR, cellarBoxes()), shows: [shells[2]!, wheel_], holds: holds(CELLAR, 2.6, -2.8, 2.4, 2.7), turned: (on) => { if (!on) t.cast.hide(SON); }, lamp: () => ({ at: cellar(-1.6, 0.4, 1.2), power: 9, reach: 8 }) });
    if (!past(t, 'hall')) {
      it.sneaks = await Side.make(lends(t, () => { it.part = 1; }), { game: 'five-that-dont-fit', at: HALL, near: 6, wears: (m) => ({ ...CREW[m.id.endsWith('1') ? 3 : 0]!, seed: 9400 + m.id.length + Number(m.id.slice(-1)) }) });
      it.sorts = await Side.make(lends(t, () => { t.o.game.sound('plank', hall(0, DESK.z)); t.done(); }), { game: 'five-that-dont-fit', part: 1, at: hall(0, -22.3), press: 'Look at the cards', without: [], pins: { lens: () => lens(o.game.camera.aspect), /* (at the table's end: before it his hat lay over all the cards) */ body: () => ({ pos: hall(-1.42, DESK.z + 0.05), facing: PI / 2, vel: V(0, 0, 0), grounded: true, mode: 'move', armed: false }) as never, picks: laid.spots }, shows: (show, side) => laid.shows(show, side.game.table) });
    }
    laid.shows(null, null);
    const keep = {
      tick() { it.hall.tick(); it.room.tick(); it.cellar.tick(); },
      draw(dt: number) { it.wheel.rotation.z -= it.goes * dt; for (const [k, g] of [['tray', it.tray], ['seven', it.seven]] as const) { g.visible = it.carries === k && t.cast.has(SON); if (g.visible) { const s = t.cast.get(SON), f = s.facing; g.position.set(s.pos.x + Math.sin(f) * 0.36, s.pos.y + 1.0, s.pos.z + Math.cos(f) * 0.36); g.rotation.y = f; } } }, stop() { /* nothing */ },
    };
    extras.add(keep); stops.set(t, () => { extras.delete(keep); it.sneaks?.stop(); it.sorts?.stop(); /* (each has hung itself behind the last one) */ it.cellar.stop(); it.room.stop(); it.hall.stop(); laid.stop(); });
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o: { visit: { quests } } } = t, over = step === null && quests.done(ID), late = step === null && !over && quests.late(ID), back = over && chose(t) === 'back', dead = over && !back; cast.hide(...Object.keys(ROLES)); it.carries = null; it.goes = dead ? PACE : 0;
    for (const g of it.out) g.visible = true; it.hatch.visible = true; it.hatch.rotation.y = OUT + (step === 'fan' || dead ? -1.9 : 0); it.supper.visible = !back && !late; it.lit.visible = back; it.cards.visible = step === 'cards'; it.stamp.visible = false; it.loose.visible = late; for (const [i, g] of it.leaves.entries()) { g.visible = true; g.rotation.y = OUT + (back ? (i ? 1 : -1) * 1.7 : 0); }
    if (late) { cast.put(HER, { ...at2(1.15), facing: OUT + PI, sits: 0.12 }); return; }
    if (!back) for (const who of COOKS) { const c = TABLE[who]!; cast.put(who, { ...c.at, facing: face(c.turn), sits: c.sits }); }
    if (dead) cast.put(HER, { ...at((LAND + END) / 2 - 0.75, 1.45), facing: face(0.5), sits: 0.12 }).bears = null; else cast.put(HER, { x: HERS.x, z: HERS.z, y: HERS.y, facing: OUT, sits: HERS.sits });
  },
  after(t, fresh) {
    /* (he has his own death certificate now: who asks for papers in this street lets him by, until he strikes) */ t.o.fight.dens.passes.add(PAPERS);
    const it = things.get(t)!, { cast, o } = t, back = chose(t) === 'back', rise = up(t), fall = down(t), out = rises(t); let time = 0, leg = fresh ? 0 : 9, n = 0; if (!fresh) t.scene('week-later'); else if (back) { t.scene('stamped'); it.cards.visible = it.stamp.visible = true; }
    return {
      tick(dt) {
        time += dt; if (leg === 9) { if (time > 0.5 && o.near(at(0, 1.6), 5)) t.cue('passing-by'); return; } if (!back) { if (!it.cellar.on) { leg = 9; time = -20; story.sets(t, null); } return; }
        const s = cast.get(SON), pad = at(0.44, 0.62, HIGH), card = at(0.66, 0.62, HIGH), g = it.stamp;
        // fifty-nine times: slowly at first, and then as somebody does it who has done it for thirty years
        if (leg === 0) { const beat = 0.16 + 0.3 * Math.max(0, 1 - n / 6), k = Math.min(1, time / beat), h = Math.sin(k * PI) * 0.07, q = n % 5 === 4 ? pad : card; g.position.set(q.x, q.y + 0.09 + h, q.z); g.rotation.y = OUT; if (k >= 1) { time = 0; n++; o.game.sound('hit_wood', q); } if (n >= 59) { leg = 1; time = 0; g.visible = false; } }
        else if (leg === 1 && time > 1) { leg = 2; t.cue('last-stamp'); } else if (leg === 2 && time > 3 && t.quiet) { leg = 3; time = 0; const a = at(DOOR - 0.1, 1.25), q = at(-0.3, 1.75); cast.put(SON, { ...a, facing: OUT }).bears = 'load'; it.carries = 'seven'; s.goes(q.x, q.z, face(-0.5), 0.8); o.game.sound('door', at(DOOR, 0.2, 1)); }
        // (she gets up, and takes one end)
        else if (leg === 3 && !s.walking) { leg = 4; time = 0; t.cue('seven-cups'); } else if (leg === 4 && time > 2.2) { leg = 5; const f = s.facing, q = V(s.pos.x + Math.sin(f) * 0.72, 0, s.pos.z + Math.cos(f) * 0.72); cast.put(HER, { x: q.x, z: q.z, facing: f + PI }).bears = 'load'; }
      },
      offers: () => (it.room.on ? [fall] : it.cellar.on ? [out] : [rise]), to: () => null,
    };
  },
  end(t) { t.o.fight.dens.passes.delete(PAPERS); stops.get(t)?.(); },
};
/** on her knees among the cards, before the open hall */
const at2 = (v: number): Vec => V(RUNGS.x + Math.sin(OUT) * v, RUNGS.y, RUNGS.z + Math.cos(OUT) * v);
