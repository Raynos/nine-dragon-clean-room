// What Complaint Number One needs on the square and round it: the company's front hall with its forty thousand complaints, behind a door in the south; a small green room behind one in the west; the market's
// sign, hung again over the stair to the Night Market, half of it dark; and two things on that stair that somebody wrote in about. Who is there, and what is done, is in src/one/stories/city/complaint-number-one.ts.
// A room lies in the house behind its door, as every room one can go into (src/zone/rooms/card.ts): x to the right and z to the door for whoever stands at its back.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { neonSign } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { drawers } from '../../look/things/home';
import { ball, BARE, BLACK, BRASS, can, cloth, dyed, INOX, p, PAPER, plain, RED_WOOD, turned, wire, WOOD } from '../../look/things/make';
import type { Look } from '../../look/things/thing';
import type { RoomCard } from '../../zone/rooms/card';
import { windowOf } from '../../zone/rooms/own';
import { FLOOR } from './plan';

const PI = Math.PI, at = (x: number, y: number, z: number): Vec => ({ x, y, z });
const own = (name: string, size: readonly [number, number, number], draw: Look['draw']): Look => ({ kind: 'own', name, taste: [], use: 'none', size, draw });
/** a sheet with something written or drawn on it, its face to +z */
function sheet(wide: number, tall: number, px: number, draw: (q: CanvasRenderingContext2D, w: number, h: number) => void, glow = .06): THREE.Group {
  const g = new THREE.Group(); g.visible = false; if (typeof document === 'undefined') return g; const c = document.createElement('canvas'); c.width = Math.round(wide * px); c.height = Math.round(tall * px); const q = c.getContext('2d'); if (!q) return g; draw(q, c.width, c.height);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshStandardNodeMaterial({ map, roughness: .9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow })); m.receiveShadow = true; g.add(m); return g;
}
const KAI = '"Kaiti TC", "Songti SC", "Noto Serif CJK TC", serif';

// ---------------------------------------------------------------- the front hall
/** its door: the middle one of the southern row, by the bridge to the West Market */
const HALL_DOOR = { x: -21.85, z: 151.57 } as const;
const GREY = p('metal-green', [1.1, 1.25, 1.15], { grime: .7, wet: .3 }), EDGE = plain([.3, .31, .28], { metal: .4 });
const HIGH = 3.15, BACK = { across: 19, down: 13 } as const, WIDE = 6.1;
/** every hundred complaints have a drawer, from the floor to the ceiling */
const cabinet = (wide: number, across: number): Look => own(`drawers up to the ceiling, ${across} across`, [wide, .5, HIGH], (s, r) => {
  const x = wide / 2, z = .25; s.box([-x, 0, -z], [x, HIGH, z - .02], WOOD, { skip: 'z' }); s.box([-x, 0, z - .02], [x, .1, z + .01], BLACK); drawers(s, [-x + .02, .11, x - .02, HIGH - .03], z - .02, across, BACK.down, GREY, EDGE, BRASS, r);
  const w = (wide - .04) / across, h = (HIGH - .14) / BACK.down; for (let j = 0; j < BACK.down; j++) for (let i = 0; i < across; i++) { const u = -x + .02 + (i + .5) * w, v = .11 + (j + .72) * h; s.quad([u - .05, v - .018, z + .022], [u + .05, v - .018, z + .022], [u + .05, v + .018, z + .022], [u - .05, v + .018, z + .022], PAPER); }
});
/** the counter with a brass rail, a bell, a lamp, her stamp on its pad, and three trays of paper */
export const COUNTER = { x: 0, z: -.52, wide: 3, deep: .78, high: 1.04 } as const;
const counter: Look = own('the complaints counter', [COUNTER.wide, COUNTER.deep, 1.5], (s) => {
  const x = COUNTER.wide / 2, z = COUNTER.deep / 2, y = COUNTER.high; s.box([-x + .06, 0, -z + .06], [x - .06, y - .06, z - .06], RED_WOOD, { bevel: .01 }); s.box([-x, y - .06, -z], [x, y, z], WOOD, { bevel: .014 }); s.box([-x + .03, 0, -z + .03], [x - .03, .1, z - .03], BLACK);
  for (let i = 0; i < 5; i++) { const a = -x + .16 + i * .55; s.box([a, .22, z - .062], [a + .47, .86, z - .04], WOOD, { bevel: .012 }); }
  s.tube([[-x + .1, .2, z + .03], [x - .1, .2, z + .03]], .02, BRASS, 8, true); for (const u of [-x + .1, 0, x - .1]) s.tube([[u, .2, z - .05], [u, .2, z + .03]], .012, BRASS, 6);
  can(s, [.42, y, .2], .045, .012, BLACK); turned(s, [.42, y + .012, .2], [[.042, 0], [.036, .025], [.012, .038], [.008, .05], [0, .052]], BRASS, 14); s.box([.62, y, -.02], [.76, y + .018, .09], BLACK, { bevel: .003 }); s.box([.64, y + .018, 0], [.74, y + .022, .07], plain([.3, .03, .025]));
  s.box([.66, y + .022, .015], [.72, y + .045, .055], RED_WOOD); turned(s, [.69, y + .045, .035], [[.012, 0], [.01, .05], [.018, .062], [.016, .085], [0, .092]], RED_WOOD, 10);
  for (const [u, h] of [[-1.24, .16], [-.86, .24], [1.3, .2]] as const) { for (let i = 0; i < h / .02; i++) s.box([u - .14 + (i % 3) * .004, y + i * .02, -.2 + (i % 2) * .006], [u + .14 + (i % 3) * .004, y + i * .02 + .017, .02], PAPER); }
  // the lamp, its shade of green glass over her papers
  can(s, [.98, y, -.2], .065, .018, BRASS); s.tube([[.98, y + .018, -.2], [.98, y + .27, -.2]], .008, BRASS, 8); s.box([.87, y + .25, -.25], [1.09, y + .3, -.15], plain([.02, .13, .06], { glow: .1, wet: .9 }), { bevel: .02 });
});
/** the post where one takes a number */
const post: Look = own('take a number', [.3, .3, 1.2], (s) => { can(s, [0, 0, 0], .13, .025, BLACK, 16); s.tube([[0, .02, 0], [0, 1, 0]], .018, BRASS, 8); s.box([-.09, .98, -.05], [.09, 1.18, .05], p('metal-flaking', [.95, .16, .1], { wet: .6 }), { bevel: .012 }); s.quad([-.03, .96, .055], [.03, .96, .055], [.03, 1.04, .052], [-.03, 1.04, .052], PAPER); });
/** two posts and a rope before the counter, for a queue that nobody stands in */
const rope: Look = own('a rope for the queue', [1.9, .3, .95], (s) => { for (const x of [-.85, .85]) { can(s, [x, 0, 0], .14, .03, BRASS, 16); s.tube([[x, .02, 0], [x, .9, 0]], .02, BRASS, 8); ball(s, [x, .92, 0], .035, BRASS); } wire(s, [-.85, .84, 0], [.85, .84, 0], .2, .017, plain([.36, .03, .03]), 12); });
/** where the chairs stood that people have carried home: four marks in the dust for each */
const marks: Look = own('where the chairs were', [2.4, .7, .02], (s) => { const pale = plain([.21, .2, .17]); for (let i = 0; i < 4; i++) for (const [a, b] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]] as const) { const x = -.9 + i * .6 + a + (i % 2) * .03, z = b + (i % 3) * .05; s.quad([x - .022, .006, z + .022], [x + .022, .006, z + .022], [x + .022, .006, z - .022], [x - .022, .006, z - .022], pale, { normal: [0, 1, 0] }); } });
/** the ladder to the upper drawers, on its rail */
const ladder: Look = own('the ladder to the upper drawers', [.5, .6, 2.9], (s) => { for (const x of [-.2, .2]) s.tube([[x, 0, .28], [x, 2.85, -.2]], .022, BARE, 7, true); for (let i = 1; i < 10; i++) { const k = i / 10; s.tube([[-.2, 2.85 * k, .28 - .48 * k], [.2, 2.85 * k, .28 - .48 * k]], .014, BARE, 6); } });
const WARM = [1, .76, .46] as const, DAY = [.62, .66, .85] as const;
export const HALL: RoomCard = {
  id: 'front-hall', name: 'The front hall', only: 'Forty thousand complaints lie in its drawers, and one woman has read them all.', door: { at: [HALL_DOOR.x, FLOOR, HALL_DOOR.z], out: PI }, up: 0, behind: .8, size: [WIDE + .1, 4.7, 3.25], taste: 'company', finish: 0,
  lamps: [{ at: [-.44, 1.85, -.4], colour: WARM, power: 7 }, { at: [1.9, 2.6, .9], colour: WARM, power: 5 }, { at: [-1.9, 2.6, 1], colour: WARM, power: 6, bare: true }, { at: [0, 2.7, -1.35], colour: DAY, power: 4.5, bare: true }],
  pieces: [
    { it: cabinet(WIDE, BACK.across), at: [0, -2.08] }, { it: cabinet(2.7, 8), at: [-2.83, -.45], turn: 90 }, { it: counter, at: [COUNTER.x, COUNTER.z] }, { it: ladder, at: [1.75, -1.5], thin: true }, { it: post, at: [1.05, .55] }, { it: rope, at: [-1.75, .62] }, { it: marks, at: [1.55, 1.75], thin: true },
    { it: windowOf(DAY, 1.1, 1.25), at: [3.03, -.3], turn: -90, up: 1.1, thin: true }, { it: 'round clock', at: [2.98, 1.2], turn: -90, up: 2.1 }, { it: 'slatted bench', at: [2.72, .95], turn: -90 },
  ],
  does: [],
};
/** her place behind it, and his before it */ export const DESK = { hers: { x: .1, z: -1.2 }, his: { x: .05, z: .42 } } as const;
/** the bag of tools, with the price still on it. On the counter */
export const bag = (s: Shape): void => { const hide = dyed([.2, .1, .05], { wet: .3 }); s.box([-.2, 0, -.1], [.2, .19, .1], hide, { bevel: .035 }); s.tube([[-.1, .18, 0], [-.09, .27, 0], [.09, .27, 0], [.1, .18, 0]], .011, BLACK, 7); for (const [x, h] of [[-.13, .12], [-.03, .16], [.07, .1]] as const) s.tube([[x, .15, -.03], [x + .03, .19 + h, -.05]], .012, x < 0 ? RED_WOOD : INOX, 7, true); wire(s, [.1, .2, .1], [.16, .1, .13], .02, .003, PAPER); s.box([.12, .03, .118], [.22, .1, .122], plain([.7, .66, .5])); };
/** drawers that stand open now, and what has come out of them: tied in bundles on the counter and the floor */
export const emptied = (s: Shape): void => {
  const w = (WIDE - .04) / BACK.across, h = (HIGH - .14) / BACK.down; for (let n = 0; n < 34; n++) { const i = (n * 7 + 3) % BACK.across, j = (n * 5 + (n >> 2)) % BACK.down, x = -WIDE / 2 + .02 + i * w, y = .11 + j * h, out = .16 + (n % 4) * .06, z = -1.84; s.box([x + .012, y + .012, z], [x + w - .012, y + h * .7, z + out], WOOD, { skip: 'z' }); s.box([x + .004, y + .006, z + out], [x + w - .004, y + h - .006, z + out + .02], GREY, { bevel: .004 }); }
  for (const [x, y, z, n] of [[-1.05, COUNTER.high, -.3, 5], [1.15, COUNTER.high, -.35, 7], [2.2, 0, -1.2, 9], [-1.6, 0, -1.25, 8], [2.3, 0, -.7, 5]] as const) for (let k = 0; k < n; k++) { const a = (k % 3 - 1) * .012; s.box([x - .15 + a, y + k * .062, z - .11], [x + .15 + a, y + k * .062 + .056, z + .11], PAPER, { bevel: .003 }); s.box([x - .012 + a, y + k * .062, z - .113], [x + .012 + a, y + k * .062 + .059, z + .113], plain([.4, .06, .04])); }
};
/** over its door still hangs the company's name (the word mission 20 has for it), in brass on black. Its middle at the origin */
export const nameplate = (): THREE.Group => sheet(1.9, .5, 260, (q, w, h) => { q.fillStyle = '#14110f'; q.fillRect(0, 0, w, h); q.strokeStyle = '#a57b36'; q.lineWidth = 5; q.strokeRect(9, 9, w - 18, h - 18); q.fillStyle = '#c4954a'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `700 ${h * .56}px ${KAI}`; q.fillText('公', w * .36, h * .53); q.fillText('司', w * .64, h * .53); }, .12);
export const HALL_NAME = at(HALL_DOOR.x, FLOOR + 3.72, HALL_DOOR.z - .22);

// ---------------------------------------------------------------- the room with the orchids
const TAP: V3 = [.1, 2.0, -1.42], SHELVES = [1.62, 1.24, .87, .5, .14] as const, BLOOMS: readonly (readonly [number, number, number])[] = [[.7, .66, .6], [.62, .2, .4], [.66, .5, .12], [.42, .16, .5], [.68, .36, .2]];
const LEAF = plain([.05, .17, .05], { wet: .5 }), LEAF2 = plain([.09, .24, .06], { wet: .5 }), STEM = plain([.14, .2, .07]), CLAY = p('concrete-plain', [2.2, 1.05, .6], { grime: .7 });
/** one of them: a pot, leaves like straps to both sides, and a bow of flowers that nod */
function orchid(s: Shape, x: number, y: number, z: number, n: number): void {
  const k = 1.15 + (n * 37 % 10) / 18, lean = n % 2 ? 1 : -1, paint = plain(BLOOMS[n % BLOOMS.length]!, { wet: .2, glow: .03 }), heart = plain([.6, .4, .05]); turned(s, [x, y, z], [[.04, 0], [.055, .085], [.06, .09]], CLAY, 10);
  for (let i = 0; i < 5; i++) { const a = i * 2.51 + n, dx = Math.cos(a), dz = Math.sin(a) * .7 + .25, l = (.13 + (i % 3) * .035) * k, green = i % 2 ? LEAF : LEAF2, w = .017; let q: V3 = [x, y + .085, z]; for (let j = 1; j <= 3; j++) { const u = j / 3, to: V3 = [x + dx * l * u, y + .085 + Math.sin(u * 2.3) * l * .55, z + dz * l * u], e = w * (1 - u * .55), f = w * (1 - (j - 1) / 3 * .55); s.quad([q[0] - dz * f, q[1], q[2] + dx * f], [q[0] + dz * f, q[1], q[2] - dx * f], [to[0] + dz * e, to[1], to[2] - dx * e], [to[0] - dz * e, to[1], to[2] + dx * e], green, { normal: [0, .8, .6] }); q = to; } }
  const bow = (u: number): V3 => [x + lean * Math.sin(u * 1.9) * .11 * k, y + .09 + Math.sin(u * 2.2) * .24 * k, z + .03 + u * .1]; s.tube(Array.from({ length: 7 }, (_, i) => bow(i / 6)), .0035, STEM, 5);
  for (let i = 0; i < 5; i++) { const [a, b, c] = bow(.45 + i * .135), r = .027 * k * (1 - i * .08); for (let j = 0; j < 5; j++) { const t = j * PI * .4 + PI / 2, g = t - .5, e = t + .5; s.quad([a, b, c + .008], [a + Math.cos(g) * r * .75, b + Math.sin(g) * r * .75, c + .016], [a + Math.cos(t) * r * 1.25, b + Math.sin(t) * r * 1.25, c + .012], [a + Math.cos(e) * r * .75, b + Math.sin(e) * r * .75, c + .016], paint, { normal: [0, .2, 1] }); } ball(s, [a, b - .004, c + .016], .0075, heart, 6); }
}
const wallOfThem: Look = own('orchids under a tap', [3.1, .5, 2.2], (s, r) => {
  SHELVES.forEach((y, j) => { s.box([-1.5, y - .03, -.2], [1.5, y, .2], j % 2 ? BARE : WOOD, { bevel: .004 }); for (const x of [-1.42, 1.42]) s.box([x - .02, y - .13, -.2], [x + .02, y - .03, .12], WOOD); for (let i = 0; i < 9; i++) orchid(s, -1.34 + i * .335 + (r() - .5) * .07, y, -.04 + (r() - .5) * .13, j * 9 + i + 1); });
  // moss and bark where the water runs, and a tin that catches it at last
  for (let i = 0; i < 24; i++) { const y = SHELVES[i % 5]!; ball(s, [-1.3 + (i * .61) % 2.6, y + .005, .1 + (i % 3) * .03], .025 + (i % 4) * .008, i % 2 ? LEAF : plain([.07, .1, .03]), 7, .5); }
});
const tap: Look = own('a tap that drips', [.3, .4, .8], (s) => { const pipe = p('metal-flaking', [.8, .74, .7], { grime: .8 }); s.tube([[0, .62, -.16], [0, .08, -.16], [0, .08, -.02]], .016, pipe, 8, true); s.tube([[0, .08, -.02], [0, .085, .04], [0, .04, .065], [0, 0, .068]], .015, BRASS, 9); can(s, [0, .1, 0], .014, .03, BRASS); s.tube([[-.045, .135, 0], [.045, .135, 0]], .008, BRASS, 7, true); });
const GREEN = [.62, .95, .55] as const;
export const ORCHIDS: RoomCard = {
  id: 'green-room', name: 'The green room', only: 'A tap has dripped in it for thirty-one years, and everything under it flowers.', door: { at: [-18.77, FLOOR, 141.7], out: PI / 2 }, up: 0, behind: .8, aside: .5, size: [3.4, 3.5, 2.6], taste: 'old', finish: 0,
  lamps: [{ at: [.5, 2.25, -.35], colour: [1, .84, .56], power: 7 }, { at: [-1, 1.5, -.7], colour: GREEN, power: 5.5, bare: true }, { at: [.9, 1.3, .7], colour: [1, .74, .44], power: 3, bare: true }],
  pieces: [
    { it: wallOfThem, at: [0, -1.5] }, { it: tap, at: [TAP[0], TAP[2] - .068], up: TAP[1] }, { it: windowOf(GREEN, .8, .9), at: [-1.63, .3], turn: 90, up: 1.15, thin: true }, { it: 'wooden stool', at: [-1.2, .75] }, { it: 'tear-off calendar', at: [1.66, .5], turn: -90, up: 1.4 },
  ],
  does: [],
};
/** he by his flowers, and Tao with a hand out to the tap */ export const GROWS = { his: { x: 1.02, z: -.62 }, tao: { x: .02, z: -.78 } } as const;
/** the way of a drop: from the tap, and from leaf to leaf all the way down, in the room's metres */
export const DROPS: readonly V3[] = [TAP, [.1, 1.76, -1.4], [.24, 1.4, -1.36], [.06, 1.02, -1.34], [.2, .65, -1.32], [.08, .28, -1.3], [.08, .03, -1.22]];
export const drop = (s: Shape): void => turned(s, [0, 0, 0], [[0, -.014], [.009, -.008], [.011, 0], [.006, .012], [0, .024]], plain([.6, .72, .75], { wet: 1, glow: .25 }), 10);

// ---------------------------------------------------------------- the market's sign, over the head of the stair
/** Its two halves stand side by side on the roof of the stair house and look over the square: 夜 on the left, 市 on the right. Middle of each half's foot; the way they look; one half's width */
const ROOF = FLOOR + 3.9; export const SIGN = { x: 13.32, legs: 2.5, y: ROOF + 2.5, left: 88.02, right: 89.98, turn: -PI / 2, wide: 1.96 } as const;
const BOARD = p('wood-planks', [.42, .1, .07], { grime: .7, wet: .5 });
export const half = (char: '夜' | '市', lit: boolean) => (s: Shape): void => { neonSign(s, char, { size: 1.4, colour: lit ? [1, .16, .07] : [.36, .1, .07], edge: lit ? [1, .62, .16] : [.15, .1, .05], glow: lit ? .85 : 0, stand: .06, power: 0, board: BOARD }); };
/** the iron it stands on, with an arm and a wheel over the empty side: from the middle of both, on the roof. High enough that one sees it over the red gate from most of the square */
export const frame = (s: Shape): void => {
  const iron = p('metal-flaking', [.42, .34, .33], { wet: .8, grime: .8 }); const up = SIGN.legs - .2; for (const y of [up + .12, up + 2.24]) s.box([-2.05, y - .05, -.2], [2.05, y + .05, -.13], iron); for (const x of [-1.96, 0, 1.96]) { s.box([x - .05, 0, -.22], [x + .05, up + 2.3, -.13], iron); s.tube([[x, up + 1.7, -.2], [x * .94, 0, -2.6]], .03, iron, 6); s.box([x - .14, 0, -.32], [x + .14, .04, .05], iron); }
  for (const e of [-1, 1]) s.tube([[e * 1.96, .1, -.17], [0, up + .1, -.17]], .022, iron, 5); s.tube([[-1, up + 2.3, -.17], [-1, up + 2.85, -.17], [-1, up + 2.85, .62]], .035, iron, 7, true); s.tube([[-1.03, up + 2.72, .6], [-.97, up + 2.72, .6]], .09, iron, 14, true);
};
/** where the rope comes down from the wheel; where the half stands until he hauls it up, leaning on the rail; and he by it */
export const WHEEL = at(SIGN.x - .6, ROOF + SIGN.legs - .2 + 2.72, SIGN.left - .02), LEANS = at(13.0, FLOOR + .03, 87.35), HAULS = { at: at(11.35, FLOOR, 87.6), facing: PI / 2 } as const, SAYS = { at: at(9.9, FLOOR, 90.7), facing: PI / 2 } as const;
/** a line from its foot at the origin, 1 m high */ export const line = (s: Shape): void => s.tube([[0, 0, 0], [0, 1, 0]], .009, plain([.45, .36, .22]), 6);
/** and his own name, small, in blue-green, on the end of the frame (it looks where the sign looks) */
export const ownName = (s: Shape): void => { neonSign(s, '任濤', { size: .74, colour: [.1, .95, .8], edge: [.1, .5, .55], glow: .85, stand: .05, power: 0, upright: true, board: p('wood-planks', [.08, .1, .16], { grime: .5, wet: .5 }) }); };
export const NAME_AT = at(SIGN.x, SIGN.y + .1, SIGN.right + SIGN.wide / 2 + .66);

// ---------------------------------------------------------------- the list, on the back of a very large poster
/** on the corner house's bare north wall, beside the stair's head, its middle; it looks north, at whoever comes up */ export const LIST = at(13.85, FLOOR + 1.5, 95.03);
export const READS = at(13.35, FLOOR, 94.1);
/** `gone`: how many lines have been crossed out. Numbers and strokes: what they say is not to be read from here */
export const list = (gone: number): THREE.Group => sheet(1.5, 2.15, 300, (q, w, h) => {
  q.fillStyle = '#d9cfb4'; q.fillRect(0, 0, w, h);
  // he shines through from the other side: a round head, a collar, a raised hand
  q.fillStyle = 'rgba(120,70,50,.13)'; q.beginPath(); q.ellipse(w * .5, h * .34, w * .24, h * .2, 0, 0, 7); q.fill(); q.beginPath(); q.moveTo(w * .06, h); q.quadraticCurveTo(w * .1, h * .6, w * .5, h * .56); q.quadraticCurveTo(w * .9, h * .6, w * .94, h); q.fill(); q.fillStyle = 'rgba(150,30,20,.12)'; q.fillRect(0, h * .86, w, h * .09);
  q.fillStyle = 'rgba(110,85,50,.2)'; for (const y of [.25, .5, .75]) q.fillRect(0, h * y, w, 2); q.fillRect(w * .5, 0, 2, h);
  const rows = 24, step = h * .92 / rows, long = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24']; q.textBaseline = 'middle';
  for (let i = 0; i < rows; i++) {
    const y = h * .05 + (i + .5) * step; q.fillStyle = q.strokeStyle = '#26211d'; q.font = `700 ${step * .72}px ${KAI}`; q.textAlign = 'right'; q.fillText(long[i]!, w * .16, y); q.lineWidth = 2.6; let x = w * .21; const end = w * (.55 + ((i * 7919) % 100) / 270);
    // (her hand: small, upright, and never tired)
    q.beginPath(); for (let k = 0; x < end; k++) { const c = (i * 31 + k * 17) % 5, s = step * .34; q.moveTo(x, y - s * .7); q.lineTo(x + s * .9, y - s * .7 + (c % 2) * 2); if (c !== 1) { q.moveTo(x + s * .45, y - s); q.lineTo(x + s * .45, y + s * (c === 2 ? .4 : 1)); } if (c > 2) { q.moveTo(x + s * .4, y); q.lineTo(x, y + s); q.moveTo(x + s * .5, y); q.lineTo(x + s, y + s); } if (c === 0) { q.moveTo(x, y + s * .3); q.lineTo(x + s, y + s * .3); } x += s * 1.5; if ((k + i) % 6 === 5) x += s * .9; } q.stroke();
    if (i < gone) { q.strokeStyle = '#9b1c12'; q.lineWidth = 5; q.beginPath(); q.moveTo(w * .07, y + 2); q.bezierCurveTo(w * .3, y - 5, w * .5, y + 6, Math.min(w * .95, end + 16), y - 1); q.stroke(); }
  }
}, .1);

// ---------------------------------------------------------------- on the stair: a rail that has come away, and a fan that has stopped
/** the landing at 244, half way down: its floor, the wall beside it (it looks east), and the flight that goes on down from it */
const LANDING = 244, WALL = 11.2; export const DOWN = { x: 13.6, z: 90.575 } as const;
/** the rail along that wall: its fast end, 2.6 m long, and he before it, and she who has the screws */
export const RAIL = { at: at(WALL + .07, LANDING + .98, 88.6), long: 2.6, falls: .345 } as const, RAIL_AT = { at: at(12.15, LANDING, 87.1), facing: -PI / 2 } as const, SCREWS = at(12.5, LANDING, 88.75);
const PIPE = p('metal-flaking', [1.25, .62, .42], { grime: .6, wet: .4 });
/** its fast end at the origin, along -z */
export const rail = (s: Shape): void => { s.tube([[0, 0, .12], [0, 0, -RAIL.long]], .026, PIPE, 9, true); for (const z of [-.1, -1.3, -2.5]) { s.tube([[0, -.02, z], [-.02, -.09, z], [-.065, -.1, z]], .011, PIPE, 6); s.box([-.07, -.15, z - .04], [-.062, -.05, z + .04], PIPE); } };
/** where the plaster came off with it */
export const holes = (s: Shape): void => { const raw = plain([.24, .2, .16]), dark = plain([.03, .025, .02]); for (const z of [-1.3, -2.5]) { for (let i = 0; i < 7; i++) { const a = i * .9, b = a + .95, r = .07 + (i % 3) * .022, q = .07 + ((i + 1) % 3) * .022; s.quad([-.066, -.1, z], [-.066, -.1 + Math.sin(a) * r, z - Math.cos(a) * r], [-.066, -.1 + Math.sin(b) * q, z - Math.cos(b) * q], [-.066, -.1, z], raw, { normal: [1, 0, 0] }); } ball(s, [-.064, -.1, z], .012, dark, 6); } };
/** a tin of screws, in her hands */
export const tin = (s: Shape): void => { can(s, [0, 0, 0], .05, .035, INOX, 14, BLACK); for (let i = 0; i < 6; i++) { const a = i * 1.05; s.tube([[Math.cos(a) * .02, .034, Math.sin(a) * .02], [Math.cos(a) * .034, .046, Math.sin(a) * .034]], .003, BRASS, 5, true); } };
/** the fan: in a square frame high on the same wall, over the head of the flight, and it blows down it. Its middle; its blades turn round the way it looks */
export const FAN = { at: at(WALL + .12, LANDING + 2.2, DOWN.z), turn: PI / 2 } as const, FAN_AT = { at: at(12.25, LANDING, 90.45), facing: -PI / 2 } as const;
export const cage = (s: Shape): void => { const c = p('metal-green', [.8, .95, .9], { grime: .8 }), w = .52; for (const [a, b, d, e] of [[-w, -w, w, -w + .07], [-w, w - .07, w, w], [-w, -w, -w + .07, w], [w - .07, -w, w, w]] as const) s.box([a, b, -.14], [d, e, .16], c, { bevel: .008 }); s.box([-w, -w, -.13], [w, w, -.12], BLACK); for (const r of [.16, .3, .44]) s.tube(Array.from({ length: 25 }, (_, i): V3 => [Math.cos(i * PI / 12) * r, Math.sin(i * PI / 12) * r, .165]), .005, INOX, 5); for (let i = 0; i < 4; i++) { const a = i * PI / 4; s.tube([[Math.cos(a) * -.5, Math.sin(a) * -.5, .168], [Math.cos(a) * .5, Math.sin(a) * .5, .168]], .006, INOX, 5); } };
export const blades = (s: Shape): void => { const b = plain([.2, .26, .27], { metal: .7, wet: .5 }); s.tube([[0, 0, -.06], [0, 0, .07]], .07, BLACK, 14, true); for (let i = 0; i < 4; i++) { const a = i * PI / 2, c = Math.cos(a), n = Math.sin(a), q = (r: number, t: number, z: number): V3 => [c * r - n * t, n * r + c * t, z]; for (const back of [false, true]) { const v = [q(.06, -.045, .04), q(.42, -.13, .05), q(.43, .11, -.04), q(.06, .05, -.03)] as [V3, V3, V3, V3]; if (back) v.reverse(); s.quad(...v, b, { normal: [0, 0, back ? -1 : 1] }); } } };
/** strips of red cloth on its cage: they hang, and when it turns they stand straight out */
export const strips = (s: Shape): void => { const red: Paint = dyed([.5, .05, .03]); for (const [x, y] of [[-.25, .02], [.02, -.1], [.27, .05]] as const) cloth(s, (u, v) => [x + (u - .5) * .035, y + Math.sin(v * 9 + x * 9) * .012 * v, .17 + v * .42], 2, 9, red); };
/** he who knows where to stand; where that is; and two on the steps below him, where the air is */
export const NECK = { from: at(12.0, LANDING, 91.75), to: at(13.05, LANDING, 90.95) } as const, SITTERS: readonly Vec[] = [at(16.05, LANDING - 1.7, 91.55), at(16.75, LANDING - 2.19, 90.0)];
