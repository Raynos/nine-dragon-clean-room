// The temple of Dragon Gate Square: a hall on six red pillars with two tiled roofs, one over the other, whose corners turn up; and the gate he comes in
// by, which has a small roof of the same kind. The hall's box and its pillars are the city's own (plan.ts, TEMPLE): this is what one sees of them.
import type { Block } from '../../look/kit/block';
import { lanterns } from '../../look/doors/fronts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { FLOOR, TEMPLE } from './plan';

const RED: Paint = { scan: 'plaster-pink', tint: [1.25, .25, .15], wet: .75, grime: .55 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.5, .46, .3], wet: .5, grime: .5 }, TILE: Paint = { scan: 'roof-tiles', tint: [1.15, .74, .3], wet: 1, grime: .45 };
const GOLD: Paint = { scan: 'plain', tint: [.78, .5, .16], metal: .9, wet: .7, grime: .35 }, STONE: Paint = { scan: 'paving-granite', tint: [.82, .8, .76], wet: .8, grime: .6 }, UNDER: Paint = { scan: 'wood-dark', tint: [.62, .3, .22], wet: .2, grime: .6 }, JADE: Paint = { scan: 'plain', tint: [.05, .28, .22], wet: .5, grime: .4 };
/** the upper storey glows a little by itself: it is the first red one sees of the square, from 45 m */
const LIT: Paint = { ...RED, tint: [1.5, .2, .11], glow: .012 };
const IRONWORK: Paint = { scan: 'metal-flaking', tint: [.34, .33, .34], wet: .6, grime: .7 };
const WARM = [1, .6, .28] as const;

/** A roof with four slopes about `at`: from half sizes `eave` (x, z) at height 0 up to half sizes `top` at `high`, hollow as such roofs are, its four corners `lift` metres higher than the middle of its edge */
export function hip(s: Shape, at: V3, eave: readonly [number, number], top: readonly [number, number], high: number, lift: number, o: { cuts?: number } = {}): void {
  const cuts = o.cuts ?? 12, rows = 5, THICK = .16;
  /** a point of the slope that looks +z, for half sizes along and across it: t from -1 to 1 along the edge, v from 0 at the edge to 1 at the top */
  const point = (a: 0 | 1, t: number, v: number, down = 0): V3 => { const long = eave[a] + (top[a] - eave[a]) * v, off = eave[1 - a]! + (top[1 - a]! - eave[1 - a]!) * v; return [t * long, high * v ** 1.55 + lift * Math.abs(t) ** 5 * (1 - v) ** 2.2 - down, off]; };
  for (let k = 0; k < 4; k++) s.at(at, k * 90, () => { const a = (k % 2) as 0 | 1;
    for (let i = 0; i < cuts; i++) { const t0 = -1 + 2 * i / cuts, t1 = -1 + 2 * (i + 1) / cuts, far = eave[1 - a]! - top[1 - a]!;
      for (let j = 0; j < rows; j++) { const v0 = j / rows, v1 = (j + 1) / rows, run = Math.hypot(far, high); s.quad(point(a, t0, v0), point(a, t1, v0), point(a, t1, v1), point(a, t0, v1), TILE, { uv: [[t0 * eave[a], v0 * run], [t1 * eave[a], v0 * run], [t1 * eave[a], v1 * run], [t0 * eave[a], v1 * run]], top: 9, base: 9 }); }
      s.quad(point(a, t0, 0, THICK), point(a, t1, 0, THICK), point(a, t1, 0), point(a, t0, 0), GOLD, { top: 9, base: 9 });
      s.quad(point(a, t0, .5, THICK), point(a, t1, .5, THICK), point(a, t1, 0, THICK), point(a, t0, 0, THICK), UNDER, { top: 9, base: 9 });
    }
    // the ribs of round tiles down the slope, and the rafters' ends under the edge
    const n = Math.round(eave[a] * 2 / .62); for (let i = 1; i < n; i++) { const t = -1 + 2 * i / n; s.tube([0, .3, .65, 1].map((v): V3 => { const p = point(a, t, v); return [p[0], p[1] + .02, p[2]]; }), .055, TILE, 5); const e = point(a, t, .03, THICK + .1); s.box([e[0] - .05, e[1] - .05, e[2] - .5], [e[0] + .05, e[1] + .06, e[2] - .04], WOOD, { skip: 'z' }); }
    // the ridge down the corner, thicker at its foot, with its end in the air
    s.tube([1, .75, .5, .25, .06, -.05].map((v): V3 => { const p = point(a, 1, Math.max(0, v)), more = v < 0 ? .3 : 0; return [p[0] + more, p[1] + .1 + more * .9, p[2] + more]; }), .12, TILE, 7, true); const e = point(a, 1, 0); s.tube([[e[0] + .28, e[1] + .36, e[2] + .28], [e[0] + .36, e[1] + .62, e[2] + .36]], .07, GOLD, 6, true);
  });
}
/** a red pillar on its stone foot, with a gold band under the beam */
function pillar(s: Shape, x: number, z: number, from: number, to: number, r = .31): void {
  s.tube([[x, from, z], [x, from + .34, z]], r * 1.45, STONE, 12, true); s.tube([[x, from + .34, z], [x, to, z]], r, { scan: 'plaster-pink', tint: [1.05, .16, .1], wet: 1, grime: .45 }, 16); s.tube([[x, to - .5, z], [x, to - .38, z]], r * 1.08, GOLD, 16); s.tube([[x, from + .34, z], [x, from + .46, z]], r * 1.08, GOLD, 16);
}
/** a wall of carved lattice between two pillars, lit from behind: `wide` metres about the middle, facing +z */
function lattice(s: Shape, x: number, y: number, z: number, wide: number, high: number, lit: number): void {
  s.at([x, y, z], 0, () => {
    const w = wide / 2; s.box([-w, 0, -.02], [w, .72, .06], WOOD, { skip: 'z' }); s.pane({ at: [-w, .72, -.03], wide, tall: high - .72, room: 6, lit, colour: WARM });
    for (let i = 0; i <= Math.round(wide / .22); i++) { const a = -w + wide * i / Math.round(wide / .22); s.box([a - .014, .72, 0], [a + .014, high, .04], WOOD, { skip: 'zyY' }); } for (let i = 1; i < 8; i++) { const h = .72 + (high - .72) * i / 8; s.box([-w, h - .013, .005], [w, h + .013, .045], WOOD, { skip: 'zxX' }); }
    for (const a of [-w, w]) s.box([a - .07, 0, -.02], [a + .07, high, .1], WOOD, { skip: 'z' }); s.box([-w, high - .06, -.02], [w, high + .1, .1], WOOD, { skip: 'z' });
  });
}
/** black behind the crack */
function darkBehind(s: Shape, half: number, z: number): void {
  const back = z - .15;
  s.box([-half, 0, back - .06], [half, 3.5, back - .04], { scan: 'plain', tint: [.01, .008, .008] }, { skip: 'xXyYz' });
}
/** one leaf, shut: `e` -1 the left one, 1 the right one; its outer face at z = 0 */
function leafOf(s: Shape, e: number, half: number, plank: number, low: number, high: number): void {
  const back = -.08, face = 0;
  for (let i = 0; i < 5; i++) { const x0 = e * (.014 + i * plank), x1 = e * (.014 + (i + 1) * plank - .007), k = ((i * 37 + (e > 0 ? 11 : 0)) % 10) / 10, dull = .72 + k * .5, top = high - (i * 13 % 3) * .012; s.box([Math.min(x0, x1), low + .02 + k * .015, back], [Math.max(x0, x1), top, face], { scan: 'wood-dark', tint: [1.5 * dull, .42 * dull, .26 * dull], wet: .4, grime: .55 + k * .3 }, { bevel: .006, skip: 'z' }); }
  for (const y of [.5, 1.72, 3.05]) { s.box([Math.min(e * .05, e * (half - .05)), y - .075, face], [Math.max(e * .05, e * (half - .05)), y + .075, face + .035], UNDER, { bevel: .008, skip: 'z' }); for (let i = 0; i < 5; i++) { const x = e * (.014 + (i + .5) * plank); s.box([x - .024, y - .024, face + .035], [x + .024, y + .024, face + .055], GOLD, { bevel: .01, skip: 'z' }); } }
  // a plate with a ring, at a man's hand
  const x = e * .27; s.tube([[x, 1.45, face], [x, 1.45, face + .03]], .085, GOLD, 10, true); s.tube([[x, 1.47, face + .02], [x, 1.47, face + .075]], .022, GOLD, 6, true); s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = i * Math.PI / 5; return [x + Math.sin(a) * .095, 1.375 + Math.cos(a) * .095, face + .062]; }), .012, GOLD, 5);
  // the iron the bar lies in
  const at = e * .82; s.box([at - .035, 1.02, face], [at + .035, 1.26, face + .025], IRONWORK, { skip: 'z' }); s.box([at - .035, 1.02, face + .025], [at + .035, 1.05, face + .16], IRONWORK, { skip: 'z' }); s.box([at - .035, 1.05, face + .135], [at + .035, 1.23, face + .16], IRONWORK);
}
/** The temple's back door, `half` metres to either side of its middle, facing +z at z: two leaves of old planks behind three battens with gold studs, ring handles, a bar across with a padlock, and black behind the crack. `open`: degrees each leaf is turned out on its hinge (then no bar lies across): for the day the hall behind it is a real room */
function shutDoor(s: Shape, half: number, z: number, open = 0): void {
  const low = .17, high = 3.46, plank = (half - .02) / 5; if (!open) darkBehind(s, half, z);
  for (const e of [-1, 1]) s.at([e * half, 0, z - .07], e * open, () => s.at([-e * half, 0, 0], 0, () => leafOf(s, e, half, plank, low, high)));
  if (open) return; const face = z - .07;
  s.box([-1.08, 1.05, face + .03], [1.1, 1.18, face + .13], { ...WOOD, tint: [1.05, .5, .3], grime: .75 }, { bevel: .014 });
  // the lock on the bar, in the middle, over the crack
  s.box([-.055, .9, face + .1], [.055, 1.02, face + .145], GOLD, { bevel: .01 }); s.tube([[-.034, 1.01, face + .122], [-.034, 1.13, face + .15], [0, 1.16, face + .15], [.034, 1.13, face + .15], [.034, 1.01, face + .122]], .01, IRONWORK, 5);
}
export function temple(b: Block): void {
  const s = b.walls, { x, z, hall: [hx, hz], upper: [ux, uz], pillars, low, floor, high } = TEMPLE, y = FLOOR;
  // the stone it stands on, a hand high, and the hall
  s.box([x - 9.6, y, z - 6.2], [x + 9.6, y + .06, z + 6.2], STONE, { skip: 'y' }); s.box([x - hx, y, z - hz], [x + hx, low, z + hz], RED, { skip: 'yYZz' });
  for (const k of [0, 180]) s.at([x, y, z], k, () => { // its two long sides are alike: five bays, the middle one a door
    const w = hx * 2 / 5; for (let i = 0; i < 5; i++) if (i !== 2) lattice(s, -hx + w * (i + .5), 0, hz, w - .3, 3.5, .7);
    s.box([-hx, 3.6, hz - .1], [hx, low - y, hz + .02], RED, { skip: 'z' }); s.box([-hx, 3.55, hz - .05], [hx, 3.8, hz + .12], GOLD, { skip: 'z' }); for (let i = 0; i <= 5; i++) { const a = -hx + w * i; s.box([a - .15, 0, hz - .1], [a + .15, 3.6, hz + .06], RED, { skip: 'z' }); }
    // the door: to the square open, with the altar's red light in it; the back one is shut (it stood open before a painted room, and he ran against the pillar there)
    if (k === 0) shutDoor(s, w / 2 - .15, hz); else { s.pane({ at: [-w / 2 + .15, 0, hz - .3], wide: w - .3, tall: 3.5, room: 6, lit: 1.5, colour: [1, .42, .18] }); for (const e of [-1, 1]) s.at([e * (w / 2 - .15), 0, hz], e * 72, () => s.box([e > 0 ? -1.25 : 0, 0, -.03], [e > 0 ? 0 : 1.25, 3.45, .03], WOOD)); } s.box([-w / 2 + .1, 0, hz - .1], [w / 2 - .1, .16, hz + .2], STONE, { skip: 'y' });
    s.lamp({ at: [0, 2.2, hz + .9], colour: WARM, power: 120, reach: 12, kind: 'room' }); for (const e of [-1, 1]) s.lamp({ at: [e * 5, 2.2, hz + .8], colour: WARM, power: 70, reach: 9, kind: 'room' });
  });
  for (const [px, pz] of pillars) pillar(s, px, pz, y, low); for (const e of [-1, 1]) { const at = z + e * 5.2; s.box([x - 9.1, low - .62, at - .16], [x + 9.1, low - .16, at + .16], WOOD); s.box([x - 9.1, low - .7, at - .19], [x + 9.1, low - .62, at + .19], JADE); } for (const e of [-1, 1]) s.box([x + e * 8.7 - .16, low - .6, z - 5.2], [x + e * 8.7 + .16, low - .18, z + 5.2], WOOD);
  s.quad([x - 9, low - .02, z + 5.6], [x - 9, low - .02, z - 5.6], [x + 9, low - .02, z - 5.6], [x + 9, low - .02, z + 5.6], UNDER, { normal: [0, -1, 0], top: 9, base: 9 });
  hip(s, [x, low + .1, z], [10.5, 7], [ux + .1, uz + .1], floor + 1.1 - low - .1, .95, { cuts: 14 });
  // (the walls go on up into the roofs, or the sky shows through between the rafters)
  s.box([x - hx, low, z - hz], [x + hx, low + .95, z + hz], RED, { skip: 'yY' }); s.box([x - ux, high, z - uz], [x + ux, high + 1.1, z + uz], RED, { skip: 'yY' }); s.quad([x - 7.4, high + .16, z + 4.7], [x - 7.4, high + .16, z - 4.7], [x + 7.4, high + .16, z - 4.7], [x + 7.4, high + .16, z + 4.7], UNDER, { normal: [0, -1, 0], top: 9, base: 9 });
  // the upper storey, its windows all round, and the great roof
  s.box([x - ux, floor, z - uz], [x + ux, high, z + uz], LIT, { skip: 'yY' }); for (const [k, wide, off] of [[0, ux, uz], [90, uz, ux], [180, ux, uz], [270, uz, ux]] as const) s.at([x, floor + 1.35, z], k, () => { const n = Math.round(wide * 2 / 1.9), w = wide * 2 / n; for (let i = 0; i < n; i++) lattice(s, -wide + w * (i + .5), 0, off + .06, w - .35, 2.6, .8); s.box([-wide - .1, 2.85, off - .02], [wide + .1, 3.05, off + .16], GOLD, { skip: 'z' }); s.box([-wide, -.28, off], [wide, -.06, off + .5], WOOD, { skip: 'z' }); });
  hip(s, [x, high - .15, z], [8.7, 6], [4.4, .05], 3.7, 1.15, { cuts: 14 });
  const ridge = high + 3.55; s.box([x - 4.5, ridge - .1, z - .16], [x + 4.5, ridge + .42, z + .16], TILE, { skip: 'y' }); s.box([x - 4.6, ridge + .42, z - .2], [x + 4.6, ridge + .5, z + .2], GOLD); for (const e of [-1, 1]) s.tube([[x + e * 4.4, ridge + .4, z], [x + e * 4.75, ridge + .85, z], [x + e * 4.55, ridge + 1.3, z], [x + e * 4.15, ridge + 1.42, z]], .13, GOLD, 7, true); s.tube([[x, ridge + .5, z], [x, ridge + .8, z]], .3, GOLD, 12, true); s.tube([[x, ridge + .8, z], [x, ridge + 1.35, z]], .15, GOLD, 10, true);
  // lamps on the lower roof throw their light up the storey above it
  for (const [lx, lz] of [[-4, -4.4], [4, -4.4], [-4, 4.4], [4, 4.4], [-7.2, 0], [7.2, 0]] as const) s.lamp({ at: [x + lx, floor + .7, z + lz], colour: WARM, power: 44, reach: 8, kind: 'lamp' });
  // and three hang out before its boards, so that the gold dragons are seen from across the square
  for (const e of [-3.6, 0, 3.6]) s.lamp({ at: [x + e, high - .9, z - uz - 2.3], colour: WARM, power: 34, reach: 6, kind: 'lamp' });
  // its name, the two lines beside the door, lanterns under the eaves, and the bronze bowl where people leave their incense
  s.at([x, 0, z - 5.42], 180, () => { s.box([-1.9, low - 1.55, -.06], [1.9, low - .5, .06], GOLD); s.board({ id: 'temple', at: [-1.8, low - 1.47, .075], wide: 3.6, tall: .9, glow: .22 }); });
  s.at([x, y, z - hz], 180, () => { for (const [id, e] of [['couplet-a', 1], ['couplet-b', -1]] as const) s.board({ id, at: [e * 1.52 - .19, .9, .1], wide: .38, tall: 2.3, glow: .12 }); });
  for (const e of [-1, 1]) for (const [a, c] of [[-8.2, -.6], [.6, 8.2]] as const) lanterns(s, [x + a, low - .5, z + e * 5.55], [x + c, low - .5, z + e * 5.55], { seed: 3 + e, count: 5 });
  s.at([x, y, z - 8], 0, () => { for (let i = 0; i < 3; i++) { const t = i * 2.0944; s.tube([[Math.cos(t) * .42, 0, Math.sin(t) * .42], [Math.cos(t) * .5, .5, Math.sin(t) * .5]], .07, GOLD, 6, true); } s.tube([[0, .42, 0], [0, .95, 0]], .62, { ...GOLD, tint: [.32, .25, .13] }, 18, true); s.tube([[0, .93, 0], [0, 1.02, 0]], .69, GOLD, 18, true); for (let i = 0; i < 9; i++) { const t = i * 2.4, r = .1 + i * .045; s.tube([[Math.cos(t) * r, 1, Math.sin(t) * r], [Math.cos(t) * r, 1.42, Math.sin(t) * r]], .008, { scan: 'plain', tint: [.5, .14, .06] }, 4); s.tube([[Math.cos(t) * r, 1.42, Math.sin(t) * r], [Math.cos(t) * r, 1.45, Math.sin(t) * r]], .012, { scan: 'plain', tint: [1, .35, .1], glow: .8 }, 4, true); } s.lamp({ at: [0, 1.7, -.3], colour: [1, .5, .2], power: 9, reach: 4, kind: 'lamp' }); });
}
/** The gate at the end of the neck: two red pillars, a beam with the square's name to both sides, a small roof. The free way under it is 6 m wide */
export function gate(b: Block): void {
  const s = b.walls, x = -9.05, z = 83.6, y = FLOOR, half = 3.75, high = 5.3;
  for (const e of [-1, 1]) { pillar(s, x + e * half, z, y, y + high, .34); s.box([x + e * half - .55, y, z - .75], [x + e * half + .55, y + .5, z + .75], STONE, { skip: 'y', bevel: .06 }); }
  s.box([x - half - .9, y + high - .1, z - .22], [x + half + .9, y + high + .4, z + .22], WOOD); s.box([x - half, y + high - 1.5, z - .14], [x + half, y + high - 1.2, z + .14], WOOD); s.box([x - half - .9, y + high + .4, z - .26], [x + half + .9, y + high + .5, z + .26], JADE);
  for (const k of [0, 180]) s.at([x, y + high - 1.12, z], k, () => { s.box([-1.5, -.04, .06], [1.5, 1.02, .24], GOLD, { skip: 'z' }); s.board({ id: 'dragon-gate', at: [-1.42, .03, .25], wide: 2.84, tall: .92, glow: .3 }); });
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) s.box([x + e * (half - .4 - i * .55) - .12, y + high + .5, z - .5], [x + e * (half - .4 - i * .55) + .12, y + high + .78, z + .5], WOOD);
  hip(s, [x, y + high + .72, z], [half + 1.7, 1.75], [half + .1, .05], 1.5, .7, { cuts: 10 }); s.box([x - half - .1, y + high + 2.15, z - .13], [x + half + .1, y + high + 2.5, z + .13], TILE); for (const e of [-1, 1]) s.tube([[x + e * (half + .05), y + high + 2.4, z], [x + e * (half + .4), y + high + 2.8, z], [x + e * (half + .1), y + high + 3.15, z]], .1, GOLD, 6, true);
  for (const e of [-1, 1]) lanterns(s, [x + e * (half - .5), y + high - 1.5, z + .35], [x + e * 1.7, y + high - 1.5, z + .35], { seed: 5 + e, count: 2 });
}
