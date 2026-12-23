// What Nine Misses brings to the roofs: rings of brass in the woodwork, the paper on a post, a grey blanket on a line with a lamp, a mirror and a string beside it, and what
// lies about there afterwards. Who is there, and what is done, is in src/one/stories/kite-roofs/nine-misses.ts.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ball, BARE, BLACK, BRASS, can, CHINA, cloth, dyed, hung, INOX, PAPER, plain, RED_WOOD, wire, WOOD } from '../../look/things/make';
import { CLOCK, HALF, HOUSES, STACK, STREET, middle } from './where';

const PI = Math.PI, ROOF = 404.215, WEST = -PI / 2, EAST = PI / 2;
const at = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** the post on the street, across from the stop; and the bullet in it, at the height of his head */
export const POST = at(middle(-160.6) + HALF - .55, STREET, -160.6), NOTE = 1.62;
/** She lies in wait beside the tank on the clock's roof, and he keeps behind it. From here he goes; `HIS`: where her teacher sits, on the third roof from this one */
export const HERS = at(180.7, ROOF, -155.95), BEHIND = at(180.5, ROOF, -157.1), HIS = at(201.3, ROOF, -162.3);
/** his line, from post to post, and what hangs on it: from x to x */
export const LINE = { x0: 199.55, x1: 203.35, z: -161, high: 2.05, left: [199.72, 201.18], right: [201.42, 203.05] } as const;
/** the end of the line, where he comes round; the edge of that roof over the lane, where she looks down */ export const ROUND = at(198.95, ROOF, -161.9), EDGE = at(197.6, ROOF, -163.5);
/** Six more, on the way up: in w1's shutter over the street, under its roof's edge, in the turret, in the tank, and in two chimneys. `turn`: out of the wall it sits in */
const w1 = HOUSES.find((h) => h.id === 'w1')!;
export const RINGS: readonly (readonly [at: Vec, turn: number, rag?: true])[] = [
  [at(w1.x - w1.hx - .17, STREET + 1.55, -158.1), WEST], [at(w1.x - w1.hx - .15, 404.1, -156.1), WEST], [at(CLOCK.x + CLOCK.half - .04, ROOF + 1.72, CLOCK.z + .55), EAST], [at(181.0, ROOF + 1.25, -157.2), WEST, true], [at(187 - .42, STACK.y + 1.7, -155.5), WEST], [at(197.0, STACK.y + 1.68, -154.28), 0],
];
/** a bullet that has gone in as far as the ring that is filed round it, and what it has split off; out of the wall is +z */
export const bullet = (rag: boolean) => (s: Shape): void => {
  const dark = plain([.02, .017, .014]), raw = plain([.5, .36, .2]); s.tube([[0, 0, .002], [0, 0, .006]], .034, dark, 12, true); for (let i = 0; i < 7; i++) { const a = i * .9 + .3, r = .04 + (i % 3) * .016; s.quad([Math.cos(a) * .018, Math.sin(a) * .018, .008], [Math.cos(a + .35) * .026, Math.sin(a + .35) * .026, .008], [Math.cos(a + .12) * r, Math.sin(a + .12) * r, .014], [Math.cos(a) * .018, Math.sin(a) * .018, .008], raw); }
  s.tube([[0, 0, 0], [0, 0, .045]], .013, BRASS, 12, true); s.tube([[0, 0, .022], [0, 0, .029]], .0165, plain([.85, .55, .2], { metal: 1, wet: .8, glow: .02 }), 14, true); s.tube([[0, 0, .045], [0, 0, .05]], .009, INOX, 10, true);
  // (somebody has pushed a rag into the hole of his tank, and it still drips)
  if (rag) { ball(s, [.02, -.03, .03], .045, dyed([.32, .1, .07]), 8); s.quad([-.02, -.04, .04], [.06, -.04, .045], [.07, -.2, .02], [0, -.17, .02], dyed([.32, .1, .07])); s.quad([.06, -.04, .044], [-.02, -.04, .039], [0, -.17, .019], [.07, -.2, .019], dyed([.32, .1, .07])); }
};
/** a post with a cap, two old bills on it, its foot at the origin */
export const post = (s: Shape): void => { s.box([-.09, 0, -.09], [.09, 2.5, .09], WOOD, { bevel: .015 }); s.box([-.13, 2.5, -.13], [.13, 2.56, .13], RED_WOOD, { bevel: .01 }); s.box([-.14, 0, -.14], [.14, .16, .14], BLACK, { bevel: .02 }); s.box([-.095, .9, -.07], [-.09, 1.2, .06], plain([.4, .3, .18])); wire(s, [0, 2.42, .09], [0, 2.9, 2.1], .16, .008); };
/** the paper under the bullet: four columns, by hand. Its face to +z */
export function paper(words: string): THREE.Object3D {
  const g = new THREE.Group(); if (typeof document === 'undefined') return g; const c = document.createElement('canvas'); c.width = 256; c.height = 320; const q = c.getContext('2d'); if (!q) return g;
  q.fillStyle = '#e6d9b8'; q.fillRect(0, 0, 256, 320); q.fillStyle = 'rgba(120,90,50,.18)'; for (let i = 0; i < 6; i++) q.fillRect(0, i * 58 + 12, 256, 2); q.fillStyle = '#1f1b18'; q.font = '700 46px "Kaiti TC", "Songti SC", "Noto Serif CJK TC", serif'; q.textAlign = 'center'; q.textBaseline = 'middle';
  words.split('。').filter(Boolean).forEach((col, i) => { [...col].forEach((ch, k) => q.fillText(ch, 206 - i * 74, 92 + k * 47)); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(.24, .3), new THREE.MeshStandardNodeMaterial({ map, roughness: .9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .05 })); g.add(m); return g;
}

// ---------------------------------------------------------------- the roof with the grey blanket (all in metres from the line's middle, on the roof)
const MID = (LINE.x0 + LINE.x1) / 2, GREY = plain([.27, .28, .29], { grime: .35 }), GREY2 = plain([.23, .245, .265], { grime: .4 }), HEMP = plain([.45, .36, .22]);
export const LINE_AT = at(MID, ROOF, LINE.z);
/** two posts in tins of cement, and the line */
export const line = (s: Shape): void => { for (const x of [LINE.x0 - MID, LINE.x1 - MID]) { can(s, [x, 0, 0], .17, .26, plain([.2, .22, .2], { grime: .6 })); s.tube([[x, .1, 0], [x, LINE.high + .1, 0]], .035, WOOD, 8, true); } wire(s, [LINE.x0 - MID, LINE.high, 0], [LINE.x1 - MID, LINE.high, 0], .035, .009, HEMP, 12); };
const blanket = (s: Shape, [a, b]: readonly [number, number], seed: number, paint: Paint): void => { hung(s, [a - MID, b - MID], LINE.high - .015, 1.7, 0, paint, { folds: 2, deep: .028, seed }); /* (two dark bands along its hem, as army blankets have) */ for (const y of [.42, .5]) hung(s, [a - MID, b - MID], LINE.high - 1.7 + y - .02, .035, .034, plain([.07, .08, .1]), { folds: 2, deep: .028, seed }); for (const x of [a + .12, (a + b) / 2, b - .12]) s.box([x - MID - .012, LINE.high - .06, -.02], [x - MID + .012, LINE.high + .035, .02], BARE); };
export const left = (s: Shape): void => blanket(s, LINE.left, 3, GREY); export const right = (s: Shape): void => blanket(s, LINE.right, 8, GREY2);
/** the right one when its string is shot through: in a heap under the line */
export const heap = (s: Shape): void => cloth(s, (u, v) => { const x = LINE.right[0] - MID + u * 1.55, z = (v - .5) * .8; return [x + Math.sin(v * 9) * .05, .03 + .16 * Math.abs(Math.sin(u * 7 + v * 4)) * Math.sin(v * PI) * Math.sin(u * PI), z + Math.sin(u * 8) * .07]; }, 16, 10, GREY2);
/** what he aims with, and what she takes from him one after the other: a lamp on the left post, a mirror on the right one, and the string of the blanket. Where she hits: */
export const AIMS: readonly Vec[] = [at(LINE.x0, ROOF + 1.62, LINE.z - .16), at(LINE.x1, ROOF + 1.5, LINE.z - .1), at((LINE.right[0] + LINE.right[1]) / 2, ROOF + LINE.high, LINE.z)];
export const lamp = (s: Shape): void => { const x = LINE.x0 - MID, z = -.16; s.tube([[x, 1.86, 0], [x, 1.86, z], [x, 1.78, z]], .01, INOX, 6); can(s, [x, 1.5, z], .055, .05, BRASS); s.box([x - .042, 1.55, z - .042], [x + .042, 1.7, z + .042], plain([1, .72, .38], { glow: .8 }), { bevel: .02 }); can(s, [x, 1.7, z], .06, .06, BRASS); };
export const mirror = (s: Shape): void => { const x = LINE.x1 - MID; s.box([x - .11, 1.34, -.12], [x + .11, 1.66, -.08], RED_WOOD, { bevel: .012 }); s.box([x - .09, 1.36, -.125], [x + .09, 1.64, -.118], plain([.55, .62, .66], { metal: 1, wet: 1 })); s.box([x - .09, 1.36, -.082], [x + .09, 1.64, -.075], plain([.55, .62, .66], { metal: 1, wet: 1 })); };
/** glass on the ground under one of them */
export const splinters = (s: Shape): void => { const g = plain([.5, .58, .6], { metal: .6, wet: 1 }); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .06 + (i % 5) * .055, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .014 + (i % 3) * .012; s.quad([x, .008, z + w], [x + w, .01, z], [x, .012, z - w], [x - w * .6, .009, z], g, { normal: [0, 1, 0] }); } };
/** his crate, the flask with its cup, and the school notebook with a pencil on a string: the crate's middle at the origin, he sits facing -x */
export function crate(s: Shape): void {
  for (const y of [0, .15, .3]) for (const z of [-.23, .21]) s.box([-.24, y + .01, z], [.24, y + .12, z + .02], BARE, { bevel: .004 }); for (const x of [-.24, .22]) for (const z of [-.21, .19]) s.box([x, 0, z], [x + .02, .42, z + .02], WOOD); for (let i = 0; i < 4; i++) s.box([-.25 + i * .127, .42, -.24], [-.135 + i * .127, .44, .24], BARE, { bevel: .004 });
  can(s, [.1, 0, .48], .05, .27, plain([.12, .2, .17], { wet: .5 })); can(s, [.1, .27, .48], .042, .05, INOX); can(s, [-.12, 0, .46], .036, .055, CHINA);
}
/** open, its spine at the origin: nine marks, and a date by each */
export function notebook(s: Shape): void {
  const ink = plain([.02, .03, .09]); s.box([-.16, 0, -.11], [.16, .006, .11], dyed([.05, .09, .16])); for (const e of [-1, 1]) s.box([e > 0 ? .004 : -.152, .006, -.103], [e > 0 ? .152 : -.004, .014, .103], PAPER);
  for (let i = 0; i < 9; i++) { const x = i < 5 ? -.12 : .036, z = -.08 + (i % 5) * .038; s.box([x, .014, z], [x + .008, .0146, z + .02], ink); s.box([x + .02, .014, z + .008], [x + .03 + (i % 3) * .014, .0146, z + .012], ink); s.box([x + .066, .014, z + .008], [x + .092, .0146, z + .012], ink); }
  s.tube([[0, .01, -.1], [.06, .03, -.15], [.13, .012, -.14]], .002, HEMP, 4); s.tube([[.13, .012, -.14], [.02, .016, -.155]], .004, plain([.55, .3, .04]), 6);
}
/** his glasses, broken at the bridge: one half, for one hand */
export const half = (s: Shape): void => { s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = i / 12 * PI * 2; return [Math.cos(a) * .023, Math.sin(a) * .02, 0]; }), .0022, BLACK, 5); s.tube([[.023, .006, 0], [.026, .006, -.1], [.024, -.012, -.125]], .002, BLACK, 5); };
/** three shirts and a pair of trousers, on a line along the roof's western edge: she hangs them for him now */
export const shirts = (s: Shape): void => {
  const L = 4.4; for (const z of [0, L]) { can(s, [0, 0, z], .15, .22, plain([.24, .2, .17], { grime: .6 })); s.tube([[0, .1, z], [0, 2.05, z]], .03, WOOD, 7, true); } wire(s, [0, 2, 0], [0, 2, L], .06, .007, HEMP, 12);
  for (const [i, tint] of ([[.5, .48, .42], [.16, .24, .33], [.5, .46, .36]] as const).entries()) { const z = .55 + i * 1.12; cloth(s, (u, v) => { const w = v > .78 ? .72 : .5, y = 1.95 - (1 - v) * .82; return [Math.sin(u * 7 + i) * .035 * (1 - v) + .02, y - (v > .78 ? Math.abs(u - .5) * .16 : 0), z + .36 + (u - .5) * w]; }, 12, 10, plain(tint, { grime: .25 })); for (const u of [.18, .54]) s.box([-.012, 1.9, z + u - .01], [.012, 1.99, z + u + .01], BARE); }
};
/** oranges in a crate, and a scale's pan beside it: a stall's corner */
export const oranges = (s: Shape): void => { const o = plain([.75, .24, .02], { wet: .35 }); for (const [x, z] of [[-.34, 0], [.34, .03]] as const) { s.box([x - .3, 0, z - .22], [x + .3, .5, z + .22], BARE, { bevel: .01 }); s.box([x - .27, .44, z - .19], [x + .27, .505, z + .19], BLACK); for (let i = 0; i < 14; i++) ball(s, [x - .2 + (i % 5) * .1 + (Math.floor(i / 5) % 2) * .03, .53 + (i % 4 === 1 ? .05 : 0), z - .12 + Math.floor(i / 5) * .115], .048, o, 9); } };
export const orange = (s: Shape): void => { ball(s, [0, 0, 0], .042, plain([.78, .26, .02], { wet: .4 }), 12); s.box([-.004, .038, -.004], [.004, .046, .004], plain([.08, .12, .03])); };
/** nine cases on their feet in a row, a hand's breadth apart */
export const cases = (s: Shape): void => { for (let i = 0; i < 9; i++) { can(s, [0, 0, i * .07], .0085, .062, BRASS, 10, BLACK); } };
/** a bullet on its end with a ring round it, and a corner of paper under it */
export const onTheSill = (s: Shape): void => { s.quad([-.09, .003, .07], [.08, .003, .08], [.09, .003, -.05], [-.08, .003, -.06], PAPER, { normal: [0, 1, 0] }); for (let i = 0; i < 6; i++) s.box([-.05 + i * .017, .0035, -.02], [-.04 + i * .017, .004, .03], BLACK); can(s, [.05, .003, .03], .013, .036, BRASS, 12); s.tube([[.05, .018, .03], [.05, .024, .03]], .0155, plain([.85, .55, .2], { metal: 1, wet: .8 }), 14, true); ball(s, [.05, .039, .03], .0125, INOX, 10); };
/** a barrel without its rifle, 0.62 m, along x */
export const barrel = (s: Shape): void => { s.tube([[-.31, .015, 0], [.31, .015, 0]], .011, plain([.09, .1, .11], { metal: 1, wet: .5 }), 12, true); s.tube([[.27, .015, 0], [.31, .015, 0]], .016, plain([.09, .1, .11], { metal: 1, wet: .5 }), 12, true); };
/** the window under the clock, with a light behind it; from the sill's middle, out to +z */
export const lit = (s: Shape): void => { s.box([-.33, .02, 0], [.33, .63, .012], plain([1, .74, .4], { glow: .9 })); s.box([-.02, .02, .012], [.02, .63, .03], WOOD); };
export { EAST, ROOF, WEST };
