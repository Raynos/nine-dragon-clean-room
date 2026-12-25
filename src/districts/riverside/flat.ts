// The flat over the noodle cart, at the height of the ledge outside: one room and the landing before its door. Behind the wall at its end, bricked up by somebody
// who learned it on the way, is a place a metre deep in which a man has lived for years, and at the height of the table a hole the size of a bowl.
// Its own metres (src/zone/rooms/card.ts): x to the right and z towards the landing for whoever looks at the bricks; the floor is y 0.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import type { Paint, Shape } from '../../look/parts/shape';
import { sizeOf } from '../../look/things/all';
import { ball, BLACK, bowl, BRASS, can, CHINA, cloth, DARK, dyed, ENAMEL, PAPER, p, plain, soft, turned, WOOD, worn } from '../../look/things/make';
import type { RoomCard } from '../../zone/rooms/card';
import { finishOf, lookOf } from '../../zone/rooms/shell';
import type { Home, StoryRoom } from '../../zone/rooms/story-room';
import { FACE, gable, LEDGE, TURN } from './end-wall';

const STREET = 64, OUT = TURN * Math.PI / 180, W = 2.6, D = 2.95, H = 2.6, RED = p('concrete-plain', [1.25, .5, .33], { grime: .6, wet: .1 }), MORTAR = p('plaster-mossy', [.72, .68, .6], { grime: .6 }), PLASTER = p('plaster-mossy', [.9, .85, .75], { grime: 1 });
/** the stair's door in the yard under the bricks, and where he stands before it */
export const DOOR = gable(2.3, FACE, STREET), BEFORE_DOOR = gable(2.3, FACE + .95, STREET + .05);
/** The room lies in the house as it would: its end wall towards the yard. So its door looks away from it, and he is put before the house by hand (OUTSIDE) */
export const FLAT: RoomCard = {
  id: 'walled-up-flat', name: 'The flat over the noodle stall', only: 'A hole in the wall, the size of a bowl.', door: { at: [DOOR.x, STREET, DOOR.z], out: OUT + Math.PI }, up: LEDGE - STREET, behind: -1.15 - D * 2 - FACE, aside: 2.3, size: [W * 2, D * 2, H], taste: 'poor', finish: 0,
  lamps: [{ at: [.15, 2.02, -.95], colour: [1, .74, .46], power: 8.5 }, { at: [-1.75, 1.35, -1.5], colour: [1, .58, .28], power: 2.6, bare: true }, { at: [.7, 2.1, 2.25], colour: [1, .8, .58], power: 4.4 }, { at: [1.5, 2.2, .3], colour: [1, .84, .66], power: 3, bare: true }],
  pieces: [{ it: 'two rings on a tiled block', at: [-2.24, -1.45], turn: 90 }, { it: 'iron bed', at: [2.08, -.42] }, { it: 'enamel basin on a stand', at: [-2.27, -.35], turn: 90 }, { it: 'bamboo stool', at: [-.55, -1.75], thin: true }, { it: 'laundry bags', at: [-2.1, .95], turn: 90 }], does: [],
};
export const OUTSIDE = { at: BEFORE_DOOR, facing: OUT };
/** the bricks: from, to, how high; the hole in them; the table under it; the part he comes out by; the wall to the landing, with its doorway */
export const BRICKS = { x0: -1.05, x1: .95, y1: 2.12, z: -D } as const, HOLE = { x: .42, y: .86, half: .11, high: .15 } as const, TABLE = { x0: -.08, x1: 1, z0: -D, z1: -2.3, y: .77 } as const, WAY = { x0: -.98, x1: -.2, y1: 1.98 } as const, WALL = { z: 1.5, x0: -.2, x1: 1.05, high: 2.12 } as const;
/** where they stand: she before the hole and beside the table, on the landing; he when he has come out; her coat's hook; the rail over the stair */
export const HERS = { hole: [.42, -2.02], table: [.95, -2.0], landing: [1.75, 2.1] } as const, HIS = { inside: [-.55, -3.4], out: [-.72, -2.35] } as const, HOOK = { x: -1.55, y: 1.78 } as const, STAIR = { x0: -2.6, x1: -1, z0: 1.56, z1: D } as const, STOVE = { x: -2.24, z: -1.45, top: sizeOf(lookOf('two rings on a tiled block'))[2] } as const;

const INK = plain([.03, .03, .036]);
/** yesterday's newspaper, folded once: columns, and a picture nobody can make out */
const news = (s: Shape, w: number, d: number): void => { s.box([-w / 2, 0, -d / 2], [w / 2, .006, d / 2], PAPER); for (let c = 0; c < 3; c++) for (let i = 0; i < 7; i++) if (c || i > 3) s.box([-w / 2 + .015 + c * w / 3, .006, -d / 2 + .02 + i * d / 7.6], [-w / 2 + (c + 1) * w / 3 - .008, .0066, -d / 2 + .03 + i * d / 7.6], INK); s.box([-w / 2 + .015, .006, -d / 2 + .015], [-w / 6 - .01, .0066, 0], plain([.16, .14, .12])); };
const LONG = .235, TALL = .075, JOINT = .014, ROW = TALL + JOINT;
/** the rows start level and end lower, as on the other side of it. Those of the way out are drawn by themselves, for they fall */
function bricks(s: Shape, x0: number, x1: number, y0: number, y1: number, hole = true): void {
  const { z } = BRICKS; s.box([x0, y0, z - .1], [x1, y1, z + .004], MORTAR);
  for (let r = Math.round(y0 / ROW); r * ROW < y1 - .02; r++) for (let k = -6; k <= 6; k++) {
    const u = k * (LONG + JOINT) + (r % 2 ? .125 : 0), lo = Math.max(x0, u - LONG / 2), hi = Math.min(x1, u + LONG / 2), y = r * ROW - (u + 1) * .012 * r / 24; if (hi - lo < .04 || (hole && hi > HOLE.x - HOLE.half && lo < HOLE.x + HOLE.half && y + TALL > HOLE.y && y < HOLE.y + HOLE.high)) continue;
    const c = .7 + .5 * hash2(k * 3 + 1, r * 5); s.box([lo, y, z], [hi, y + TALL, z + .02 + .014 * hash2(r, k)], { ...RED, tint: [1.4 * c, .56 * c, .37 * c] }, { skip: 'z' });
  }
}
/** the end wall: what is left of the old one, and the bricks that stay */
function back(s: Shape): void {
  const f = finishOf(FLAT), { x0, x1, y1, z } = BRICKS, quad = (a: number, b: number, lo: number, hi: number): void => { if (lo < f.rise) s.quad([a, lo, z], [b, lo, z], [b, Math.min(hi, f.rise), z], [a, Math.min(hi, f.rise), z], f.low, { base: 0 }); if (hi > f.rise) s.quad([a, Math.max(lo, f.rise), z], [b, Math.max(lo, f.rise), z], [b, hi, z], [a, hi, z], f.wall, { v0: f.rise, top: H }); };
  quad(-W, x0, 0, H); quad(x1, W, 0, H); quad(x0, x1, y1, H); for (const [a, b] of [[-W, x0], [x1, W]] as const) { s.box([a, f.rise - .025, z], [b, f.rise + .025, z + .022], f.band, { skip: 'zxX' }); s.box([a, 0, z], [b, .09, z + .016], f.band, { skip: 'zyxX' }); }
  bricks(s, WAY.x1, x1, 0, y1); bricks(s, x0, WAY.x1, WAY.y1, y1); bricks(s, x0, WAY.x0, 0, WAY.y1);
  // the edge of the hole, rubbed smooth by a bowl twice a day, and the dark in it
  const { x, y, half, high } = HOLE; s.box([x - half, y, z - .1], [x + half, y + .012, z + .03], plain([.2, .1, .07], { wet: .6 })); s.quad([x - half, y, z - .09], [x + half, y, z - .09], [x + half, y + high, z - .09], [x - half, y + high, z - .09], plain([.02, .012, .008]));
  s.box([x + half - .05, y + .02, z - .088], [x + half - .035, y + .1, z - .085], plain([1, .55, .2], { glow: .35 }));
  // the table under it, its cloth of oiled paper, a pair of chopsticks, the paper from yesterday
  const { x0: a, x1: b, z0, z1, y: top } = TABLE; for (const q of [a + .05, b - .05]) for (const w of [z0 + .06, z1 - .06]) s.box([q - .025, 0, w - .025], [q + .025, top - .03, w + .025], WOOD, { bevel: .006 }); worn(s, [a, top - .035, z0 + .002], [b, top, z1], WOOD, p('wood-planks', [1.9, 1.6, 1.2]), .01); s.box([a + .03, top, z0 + .03], [b - .03, top + .003, z1 - .03], plain([.42, .4, .3], { wet: .5 }));
  for (const e of [0, .018]) s.tube([[.72 + e, top + .008, z1 - .34], [.7 + e * 1.6, top + .008, z1 - .1]], .0035, WOOD, 5); s.at([.14, top + .004, z1 - .2], 12, () => { news(s, .3, .22); });
}
/** the left wall: a shelf over the stove, a pan, a calendar */
function left(s: Shape): void {
  s.at([-W, 0, D], 90, () => { const u = D + 1.45; s.box([u - .5, 1.5, 0], [u + .5, 1.53, .2], WOOD, { bevel: .006 }); for (const [q, r, h, c] of [[-.38, .045, .13, [.3, .12, .05]], [-.2, .055, .1, [.36, .34, .26]], [.02, .04, .17, [.1, .16, .1]], [.3, .07, .07, [.42, .4, .34]]] as const) can(s, [u + q, 1.53, .1], r, h, dyed(c as never), 14);
    turned(s, [u + .62, 1.42, .02], [[.13, 0], [.14, .02], [.02, .03]], DARK, 18); s.box([u - 1.35, 1.35, 0], [u - 1.08, 1.75, .008], PAPER); s.box([u - 1.35, 1.62, .008], [u - 1.08, 1.75, .01], dyed([.4, .05, .04])); for (let i = 0; i < 12; i++) s.box([u - 1.32 + (i % 4) * .062, 1.39 + Math.floor(i / 4) * .065, .008], [u - 1.29 + (i % 4) * .062, 1.42 + Math.floor(i / 4) * .065, .0095], INK); });
}
/** the landing: the hole of the stair with its rail, two steps to be seen of it, a lamp, a bucket */
function door(s: Shape): void {
  const { x0, x1, z0, z1 } = STAIR; s.box([x0, .002, z0], [x1, .006, z1], plain([.012, .011, .011])); for (const [i, x] of [[0, x1 - .28], [1, x1 - .56]] as const) s.box([x, .006, z0], [x + .28, .009, z1], plain([.07 - i * .03, .064 - i * .03, .058 - i * .028]));
  for (const z of [z0 + .04, z1 - .04]) s.tube([[x1 - .02, 0, z], [x1 - .02, .95, z]], .022, DARK, 7); s.tube([[x1 - .02, .95, z0 + .04], [x1 - .02, .95, z1 - .04]], .024, WOOD, 7); for (let i = 1; i < 6; i++) { const z = z0 + .04 + i * (z1 - z0 - .08) / 6; s.tube([[x1 - .02, 0, z], [x1 - .02, .94, z]], .008, DARK, 5); }
}
/** The wall between the room and the landing, seen from both sides, its door open against it. It is drawn by itself: the lens looks over it */
function wall(s: Shape): void {
  const { z, x0, x1, high } = WALL, t = .05, f = finishOf(FLAT); for (const [a, b, lo] of [[-W, x0, 0], [x1, W, 0], [x0, x1, high]] as const) { s.box([a, lo, z - t], [b, H, z + t], PLASTER); if (!lo) for (const e of [-1, 1]) s.box([a, f.rise - .025, z + e * (t + .008) - .008], [b, f.rise + .025, z + e * (t + .008) + .008], f.band); }
  for (const x of [x0 - .06, x1]) s.box([x, 0, z - t - .02], [x + .06, high + .06, z + t + .02], WOOD, { bevel: .008 }); s.box([x0 - .06, high, z - t - .02], [x1 + .06, high + .06, z + t + .02], WOOD, { bevel: .008 });
  s.box([x1 + .05, .02, z + t + .02], [x1 + 1.22, high - .02, z + t + .06], p('wood-dark', [1.5, 1, .75], { grime: .6 }), { bevel: .008 }); ball(s, [x1 + 1.12, 1, z + t + .085], .026, BRASS);
  const { x, y } = HOOK; s.box([x - .3, y, z - t - .03], [x + .3, y + .06, z - t], WOOD, { bevel: .005 }); for (const e of [-.22, 0, .22]) s.tube([[x + e, y + .02, z - t - .03], [x + e, y - .01, z - t - .08], [x + e, y + .03, z - t - .095]], .007, BRASS, 6);
}
/** what is behind the bricks: a chair, a lamp no bigger than an egg, the radio whose wire goes out between two of them, and years of newspaper */
function inside(s: Shape): void {
  const z = -D - .1, z0 = -D - 1.15, a = BRICKS.x0, b = BRICKS.x1, dark = p('concrete-plain', [.5, .42, .36], { grime: .9 }); s.quad([a, 0, z], [b, 0, z], [b, 0, z0], [a, 0, z0], p('wood-planks', [.6, .5, .42])); s.quad([a, 0, z0], [b, 0, z0], [b, 2.3, z0], [a, 2.3, z0], dark); s.quad([a, 0, z], [a, 0, z0], [a, 2.3, z0], [a, 2.3, z], dark); s.quad([b, 0, z0], [b, 0, z], [b, 2.3, z], [b, 2.3, z0], dark); s.quad([a, 2.3, z0], [b, 2.3, z0], [b, 2.3, z], [a, 2.3, z], dark);
  for (let i = 0; i < 9; i++) s.box([.45 - (i % 3) * .02, i * .06, z0 + .06 + (i % 2) * .02], [.88 - (i % 2) * .03, i * .06 + .055, z0 + .42], plain([.36 - .02 * (i % 4), .32 - .02 * (i % 3), .23])); s.box([.5, .54, z0 + .1], [.84, .76, z0 + .3], WOOD, { bevel: .02 }); s.box([.54, .6, z0 + .3], [.7, .72, z0 + .306], dyed([.2, .16, .1])); s.box([.73, .64, z0 + .3], [.81, .7, z0 + .307], plain([1, .6, .22], { glow: .8 }));
  ball(s, [-.2, 1.72, z0 + .1], .03, plain([1, .7, .38], { glow: 1 })); s.tube([[-.2, 2.3, z0 + .1], [-.2, 1.75, z0 + .1]], .005, BLACK, 4); for (let i = 0; i < 7; i++) s.box([-.95 + i * .13, 1.2 + (i % 2) * .16, z0 + .002], [-.85 + i * .13, 1.33 + (i % 2) * .16, z0 + .006], PAPER);
}
const soup = (s: Shape): void => { bowl(s, [0, 0, 0], .088, .066, CHINA, plain([.4, .22, .07], { wet: .9 }), 22); };
/** on the ring a pan with its lid, and the flame under it */
const pan = (s: Shape): void => { can(s, [0, .035, 0], .12, .1, ENAMEL, 22); turned(s, [0, .135, 0], [[.122, 0], [.1, .018], [.014, .03], [.014, .05], [0, .052]], ENAMEL, 22); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; s.tube([[Math.cos(a) * .05, .004, Math.sin(a) * .05], [Math.cos(a) * .066, .02, Math.sin(a) * .066], [Math.cos(a) * .07, .034, Math.sin(a) * .07]], .006, plain([.25, .5, 1], { glow: .9 }), 4); } };
/** a woman's coat, padded, one that has been mended */
const coat = (s: Shape): void => { const c = dyed([.2, .07, .075], { grime: .4 }); cloth(s, (u, v) => { const w = .15 + .11 * Math.min(1, v * 3) + .03 * v; return [(u - .5) * 2 * w, -v * .92, .06 + .055 * Math.cos((u - .5) * 3) + .012 * Math.sin(u * 19 + v * 3)]; }, 9, 9, c, { wide: .5, tall: .9 }); for (const e of [-1, 1]) cloth(s, (u, v) => [e * (.21 + .03 * v + .05 * Math.cos(u * Math.PI)), -.08 - v * .58, .06 + .05 * Math.sin(u * Math.PI)], 5, 5, c, { wide: .15, tall: .6 }); s.box([.05, -.62, .118], [.15, -.52, .122], dyed([.1, .11, .16])); };
/** A big hand, its fingers a little bent, and as much of the arm as comes through the hole. The wrist is 0 */
function hand(s: Shape): void {
  const skin = plain([.33, .2, .135], { wet: .25 }), nail = plain([.42, .3, .22], { wet: .5 }), sleeve = dyed([.2, .18, .15]); s.tube([[0, 0, -.2], [0, .003, -.06], [0, 0, .01]], .033, skin, 12); s.tube([[0, 0, -.24], [0, 0, -.1]], .046, sleeve, 12); soft(s, [0, -.026, .062], [.104, .042, .12], skin, 3, 14, 2.4);
  for (const [x, long, up] of [[-.04, .085, 0], [-.014, .1, .004], [.013, .094, .003], [.038, .074, 0]] as const) { s.tube([[x, .004, .105], [x * 1.12, .014 + up, .105 + long * .45], [x * 1.18, .002, .105 + long * .82], [x * 1.18, -.016, .105 + long]], .0118, skin, 8); s.box([x * 1.18 - .006, -.007, .1 + long], [x * 1.18 + .006, -.004, .108 + long], nail); } s.tube([[-.05, -.008, .03], [-.082, -.006, .066], [-.09, -.018, .1]], .0135, skin, 8);
}
const one = (s: Shape): void => { s.box([-LONG / 2, 0, -.05], [LONG / 2, TALL, .05], RED, { bevel: .006 }); };
const heap = (s: Shape): void => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .1 + .34 * Math.sqrt(hash2(i, 4)); s.at([Math.cos(a) * r * .8, Math.max(0, .15 - r * .3) * (i % 3) * .55, Math.sin(a) * r * .55], a * 57, () => { const w = LONG * (i % 4 ? .5 : .3); s.box([-w, 0, -.05], [w, TALL, .05], { ...RED, tint: [1.2 - .3 * hash2(i, 1), .5, .34] }); }); } };

/** all that moves in it */
export interface Moves { wall: THREE.Group; /** the rows of the way out, from the top one down */ rows: readonly THREE.Group[]; /** the first two bricks, on their way to the table */ first: readonly THREE.Group[]; heap: THREE.Group; inside: THREE.Group; hand: THREE.Group; bowl: THREE.Group; coat: THREE.Group; pan: THREE.Group }
/** m, their feet from its floor */ const PIECES = 6;
export const HOME: Home = {
  card: FLAT, outside: OUTSIDE, way: [-.35, 2.45], own: { back, left, door }, alone: ['back'],
  blocks: [[TABLE.x0, TABLE.x1, TABLE.y, TABLE.z0, TABLE.z1], [-W, WALL.x0, H, WALL.z - .06, WALL.z + .06], [WALL.x1, W, H, WALL.z - .06, WALL.z + .06], [WALL.x0, WALL.x1, H, WALL.z - .06, WALL.z + .06, WALL.high], [STAIR.x0, STAIR.x1, 1.1, STAIR.z0, STAIR.z1]],
};
export function furnishes(room: StoryRoom): Moves {
  const h = WAY.y1 / PIECES;
  return {
    wall: room.put(wall), rows: Array.from({ length: PIECES }, (_, i) => room.put((s) => { bricks(s, WAY.x0, WAY.x1, WAY.y1 - h * (i + 1), WAY.y1 - h * i, false); }, [0, 0, 0], 'back')), first: [0, 1].map(() => room.put(one)), heap: room.put(heap, [-.5, 0, -2.62]), inside: room.put(inside, [0, 0, 0], 'back'),
    hand: room.put(hand), bowl: room.put(soup), coat: room.put(coat, [HOOK.x, HOOK.y, WALL.z - .07]), pan: room.put(pan, [STOVE.x + .02, STOVE.top, STOVE.z + .16]),
  };
}
/** is the lens on the other side of that wall than he is? Then it isn't drawn */
export const between = (room: StoryRoom, eye: Vec, him: Vec): boolean => { const o = room.spot(0, WALL.z), n = room.spot(0, WALL.z + 1), side = (q: Vec): number => (q.x - o.x) * (n.x - o.x) + (q.z - o.z) * (n.z - o.z); return side(eye) * side(him) < 0; };
/** the cart outside, by day: a lantern under its roof, bowls in a row, two stools before it, and the stair's door open beside it. In the cart's own metres, it sells to +z */
export function open(s: Shape): void {
  for (const x of [-.7, .72]) { s.tube([[x, 2.05, .5], [x, 1.86, .5]], .004, BLACK, 4); turned(s, [x, 1.6, .5], [[.05, 0], [.1, .05], [.115, .13], [.1, .21], [.05, .26], [0, .26]], plain([1, .34, .12], { glow: .75 }), 18); for (const y of [1.59, 1.85]) can(s, [x, y, .5], .052, .02, BLACK, 12); }
  for (const [i, x] of [-.12, .1, .86].entries()) bowl(s, [x, 1.03, .3 - (i % 2) * .05], .085, .062, CHINA, i < 2 ? plain([.4, .22, .07], { wet: .9 }) : CHINA, 18); can(s, [-.86, 1.03, .28], .042, .1, dyed([.3, .1, .06]), 12); for (let i = 0; i < 9; i++) s.tube([[-.86, 1.05, .28], [-.86 + Math.cos(i * 2.4) * .045, 1.26 + (i % 3) * .01, .28 + Math.sin(i * 2.4) * .04]], .0035, WOOD, 4);
  for (const x of [-.55, .45]) s.at([x, 0, .98], x * 40, () => { can(s, [0, .4, 0], .16, .03, WOOD, 18); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .7; s.tube([[Math.cos(a) * .1, .4, Math.sin(a) * .1], [Math.cos(a) * .16, 0, Math.sin(a) * .16]], .013, WOOD, 6); } });
}
/** the stair's door, open: the dark in it, a step, the leaf against the wall */
export function ajar(s: Shape): void {
  const dark: Paint = plain([.014, .012, .011]); s.quad([-.52, .02, .055], [.52, .02, .055], [.52, 2.24, .055], [-.52, 2.24, .055], dark); for (let i = 0; i < 3; i++) s.box([-.5, .02 + i * .19, .05], [.5, .2 + i * .19, .075 - i * .006], plain([.1 - i * .03, .09 - i * .027, .08 - i * .025])); s.at([.55, 0, .07], -14, () => { s.box([0, .02, 0], [1.02, 2.2, .045], p('wood-dark', [1.5, 1, .75], { grime: .6 }), { bevel: .008 }); ball(s, [.92, 1.02, .07], .026, BRASS); });
  turned(s, [0, 2.02, .02], [[0, 0], [.03, .01], [.036, .04], [0, .07]], plain([1, .7, .4], { glow: .7 }), 12);
}
