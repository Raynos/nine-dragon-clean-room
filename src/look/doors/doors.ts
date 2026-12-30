// Doorways (row L24b): every one is made up from a seed, so that no two are alike, and all of them speak one language.
//   open   light comes out over a step worn pale, nothing at all crosses the way, and something moves: a curtain, a lamp
//   shut   no light of its own, and something plain to see lies across it: a gate, a chain, boards, bricks
// The origin is the lower middle of the hole at the face of the wall (z = 0); the hole reaches `thick` behind it.
import * as THREE from 'three/webgpu';
import type { Paint, Shape, V3 } from '../parts/shape';
import { GOLD, WARM } from '../parts/parts';
import { BARE, BLACK, BLUE_RIM, BRASS, CARD, CLOTHS, DARK, ENAMEL, INOX, PALE, PAPER, PLANK, PLASTICS, RED_WOOD, RUB, STEEL, WOOD, ZINC, between, can, cloth, dye, dyed, hung, least, p, painted, pick, plain, plastic, soft, turned, wire, worn, type Dice, type RGB } from '../things/make';
import { shoe } from '../things/work';
import { dice } from '../stand/street';
import { vestibule } from './vestibule';

export const FRAMES = ['steel', 'tiles', 'timber', 'concrete', 'stone', 'tin', 'brass', 'brick'] as const;
export const LEAVES = ['panels', 'plate', 'glazed', 'slats', 'planks', 'louvres'] as const;
export const VEILS = ['split cloth', 'strips', 'beads', 'long cloth', 'none'] as const;
export const BARS = ['gate', 'chain', 'boards', 'bricks', 'roller', 'seals', 'crossbar'] as const;
export const LAMPS = ['cage', 'tube', 'shade', 'lantern', 'bulb'] as const;
export const HOODS = ['none', 'tin', 'tiles', 'cloth', 'light', 'slab'] as const;
export const STEPS = ['stone', 'two', 'tiled', 'ramp', 'mat'] as const;
export const MENDS = ['patch', 'plank', 'tin', 'tiles gone', 'pipe'] as const;
export const ODDS = ['umbrella', 'shoes', 'bird cage', 'broom', 'bucket', 'bottles', 'stool', 'pot', 'bag', 'gas bottle', 'letters', 'incense', 'mirror', 'cat', 'radio', 'slippers and a paper'] as const;
export interface DoorPlan { open: boolean; frame: typeof FRAMES[number]; leaf: typeof LEAVES[number]; veil: typeof VEILS[number]; bar: typeof BARS[number]; lamp: typeof LAMPS[number]; hood: typeof HOODS[number]; step: typeof STEPS[number]; mend: typeof MENDS[number]; odd: typeof ODDS[number]; paint: RGB; under: RGB; light: RGB; left: boolean; number: number }
export interface DoorSet { seed: number; open: boolean; /** the rooms' doors are 1.2 x 2.5, those of fight rooms and shops 2.4 x 2.5 */ wide?: number; high?: number; thick?: number; /** a painted hall behind, where no real room is */ hall?: boolean; recess?: number; lamp?: boolean; plan?: Partial<DoorPlan>; /** nothing stands beside it, so that the ground before it is free */ clear?: boolean }
/** a piece of a doorway that swings from `at`; draw it on its own and move it with `sway` */
export interface Swing { at: V3; far: number; every: number; seed: number; draw(s: Shape): void }

const PAINTS: readonly RGB[] = [[.09, .22, .16], [.3, .05, .035], [.06, .2, .24], [.05, .1, .24], [.22, .13, .06], [.26, .27, .24], [.32, .22, .06], [.12, .12, .13], [.28, .14, .16]];
const LIGHTS: readonly RGB[] = [WARM, WARM, GOLD, [1, .72, .42], [.8, .95, 1], [1, .45, .3]];
/** What a door is made of. Doors that stand side by side should have seeds side by side: those never share a frame. */
export function doorPlan(seed: number, open: boolean): DoorPlan {
  const r = dice(seed * 77 + 5), at = <T>(of: readonly T[], k: number): T => of[((seed * k + Math.floor(seed / of.length)) % of.length + of.length) % of.length]!;
  return { open, frame: at(FRAMES, 3), leaf: at(LEAVES, 5), veil: at(VEILS, 2), bar: at(BARS, 3), lamp: at(LAMPS, 3), hood: at(HOODS, 5), step: at(STEPS, 4), mend: at(MENDS, 3), odd: at(ODDS, 7), paint: at(PAINTS, 4), under: at(PAINTS, 7), light: pick(r, LIGHTS), left: r() < .5, number: 1 + Math.floor(r() * 98) };
}
const tilted = (s: Shape, where: V3, degrees: number, draw: () => void): void => s.at(where, 0, draw, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), degrees * Math.PI / 180));
/** what leans on the wall behind it: turned sideways, and back by eight degrees, so that from .14 m out its head at .7 to .9 m touches the wall */
const leaning = (s: Shape, where: V3, degrees: number, draw: () => void): void => s.at(where, 0, draw, new THREE.Quaternion().setFromEuler(new THREE.Euler(-8 * Math.PI / 180, 0, degrees * Math.PI / 180)));
/** (a pale umbrella by a dark wall reads as a spindle) */
const DEEP = CLOTHS.filter((c) => Math.max(...c) - Math.min(...c) > .12 && c[2] < .2 || c[2] > c[0]);
const small = (s: Shape): boolean => least(s) > .1;

/** Where a swinging piece stands: hung from its upper edge, never still, never far. */
export function sway(w: Swing, seconds: number, into: THREE.Matrix4, where?: THREE.Matrix4): THREE.Matrix4 {
  const t = seconds / w.every + w.seed * 1.7, a = (Math.sin(t * 6.283) * .6 + Math.sin(t * 14.1 + 1) * .25 + .35) * w.far;
  into.makeRotationX(-a).setPosition(...w.at as [number, number, number]); return where ? into.premultiply(where) : into;
}

function frame(s: Shape, k: DoorPlan, r: Dice, w: number, h: number): void {
  const face = painted(k.under, { wet: .4, grime: .7 });
  const posts = (t: number, out: number, paint: Paint, edge: Paint, wide = .06, over = 0): void => { for (const a of [-1, 1]) worn(s, [a > 0 ? w - .05 : -w - wide + .05, 0, -.12], [a > 0 ? w + wide - .05 : -w + .05, h + over, out], paint, edge, .012); worn(s, [-w - wide + .05 - over, h - .05, -.12], [w + wide - .05 + over, h - .05 + t, out + (over ? .02 : 0)], paint, edge, .012); };
  switch (k.frame) {
    case 'steel': posts(.1, .04, face, RUB); for (const a of [-1, 1]) for (const y of [.3, h - .4]) s.box([a * (w + .01) - .03, y, .04], [a * (w + .01) + .03, y + .13, .052], RUB); break;
    case 'tiles': { const t = p('tile-worn', pick(r, [[.45, 1.05, .75], [.4, .85, 1.1], [1.4, .75, .5]] as RGB[]), { wet: .6, grime: .6 }), W = .34; for (const a of [-1, 1]) s.box([a > 0 ? w : -w - W, 0, 0], [a > 0 ? w + W : -w, h + .02, .035], t, { bevel: .006, skip: 'z' }); s.box([-w - W, h + .02, 0], [w + W, h + .36, .035], t, { bevel: .006, skip: 'z' }); posts(.06, .05, DARK, RUB, .05); break; }
    case 'timber': posts(.14, .06, WOOD, BARE, .16, .06); s.box([-w - .2, h + .14, 0], [w + .2, h + .19, .13], WOOD, { bevel: .01 }); for (let i = 0; i < 5; i++) s.box([-w * .8 + i * w * .4 - .035, h - .03, .08], [-w * .8 + i * w * .4 + .035, h + .07, .1], RED_WOOD, { bevel: .012 }); break;
    case 'concrete': { const c = p('concrete-plain', [.95, .97, 1], { wet: .7, grime: .9 }); for (const a of [-1, 1]) s.box([a > 0 ? w : -w - .2, 0, 0], [a > 0 ? w + .2 : -w, h, .1], c, { bevel: .04, skip: 'z' }); s.box([-w - .28, h, 0], [w + .28, h + .24, .15], c, { bevel: .04, skip: 'z' }); posts(.05, .02, STEEL, RUB, .04); break; }
    case 'stone': { const c = p('paving-slabs', [.85, .86, .9], { wet: .6, grime: .8 }); for (const a of [-1, 1]) for (let i = 0, n = small(s) ? 1 : 6; i < n; i++) { const H = h / n, y = i * H, x = (i % 2 ? .24 : .32); s.box([a > 0 ? w : -w - x, y + .008, 0], [a > 0 ? w + x : -w, y + H - .008, .07 + (i % 2) * .015], dye(c, between(r, .8, 1.15)), { bevel: .015, skip: 'z' }); } s.box([-w - .38, h, 0], [w + .38, h + .3, .12], c, { bevel: .03, skip: 'z' });
      posts(.05, .0, DARK, RUB, .05); for (const a of [-1, 1]) s.box([a * (w + .13) - .065, .9, .086], [a * (w + .13) + .065, h - .12, .09], dyed([.42, .035, .025], { grime: .5 }), { skip: 'z' }); break; } // red paper down both sides
    case 'tin': { for (const [a, b, c, d] of [[-w - .3, 0, -w, h * .55], [-w - .22, h * .5, -w, h + .1], [w, 0, w + .24, h * .7], [w, h * .64, w + .32, h + .1], [-w - .22, h, w + .32, h + .3]] as const) s.box([a, b, 0], [c, d, .02 + r() * .03], p('roof-tin', dye(PALE, between(r, .4, .8)).tint, { grime: 1, turn: r() < .3 }), { skip: 'z' }); posts(.08, .06, PLANK, BARE, .07); break; }
    case 'brass': posts(.09, .05, plain([.03, .035, .035], { wet: .8 }), BRASS, .12, .05); for (const a of [-1, 1]) s.box([a * (w + .045) - .008, .12, .05], [a * (w + .045) + .008, h - .02, .058], BRASS); for (let i = 0; i < 3; i++) s.box([-w - .1 + i * .05, h + .1 + i * .05, 0], [w + .1 - i * .05, h + .15 + i * .05, .1 - i * .02], plain([.03, .035, .035], { wet: .8 }), { bevel: .008 }); break;
    default: { const c = p('paving-blocks', [1.5, .8, .6], { wet: .6, grime: .8 }), n = least(s) ? 5 : 11, R = w + .02; for (const a of [-1, 1]) s.box([a > 0 ? w : -w - .24, 0, 0], [a > 0 ? w + .24 : -w, h, .05], c, { bevel: .01, skip: 'z' }); for (let i = 0; i < n; i++) { const a = Math.PI * (i + .5) / n; tilted(s, [Math.cos(a) * R, h + Math.sin(a) * R * .22, 0], a * 57.3 - 90, () => s.box([-R * 1.45 / n, -.02, 0], [R * 1.45 / n, .24, .07], dye(c, between(r, .7, 1.2)), { bevel: .01, skip: 'z' })); } posts(.05, .03, DARK, RUB, .04); }
  }
}

/** One leaf from its hinge at the origin towards +x, its face at z = 0. */
function leaf(s: Shape, k: DoorPlan, r: Dice, w: number, h: number, dull: number): void {
  const c = dye(painted(k.paint, { grime: dull ? 1 : .6, wet: .2 }), dull ? .62 : 1), edge = k.leaf === 'plate' ? RUB : BARE, wood = dull ? dye(WOOD, .55) : WOOD;
  const slab = (paint: Paint): void => worn(s, [0, .02, -.045], [w, h, 0], paint, dull ? dye(edge, .5) : edge, .006), both = (lo: V3, hi: V3, paint: Paint, bevel = .008): void => { s.box(lo, hi, paint, { bevel, skip: 'z' }); s.box([lo[0], lo[1], -.045 - hi[2]], [hi[0], hi[1], -.045], paint, { skip: 'Z' }); };
  if (small(s)) { s.box([0, .02, -.045], [w, h, 0], c); return; }
  if (k.leaf === 'panels') { slab(c); for (const [y0, y1] of [[.14, .85], [1, h - .55], [h - .47, h - .12]]) for (const i of w > .9 ? [0, 1] : [0]) { const W = w > .9 ? w / 2 : w; both([i * W + .1, y0, 0], [(i + 1) * W - .1, y1, .012], c); s.box([i * W + .16, y0 + .06, .012], [(i + 1) * W - .16, y1 - .06, .016], dye(c, .7), { skip: 'z' }); } }
  else if (k.leaf === 'plate') { slab(c); for (const y of [.1, h / 2, h - .12]) { both([.02, y - .04, 0], [w - .02, y + .04, .014], dye(c, .8)); for (let x = .08; x < w - .04; x += .14) s.box([x - .011, y - .011, .014], [x + .011, y + .011, .024], RUB, { skip: 'z' }); } }
  else if (k.leaf === 'glazed') { for (const [a, b, d, e] of [[0, .02, w, .8], [0, h - .14, w, h], [0, .8, .11, h - .14], [w - .11, .8, w, h - .14], [w / 2 - .02, .8, w / 2 + .02, h - .14]]) s.box([a, b, -.045], [d, e, 0], c, { bevel: .006 }); for (const y of [1.25, 1.75]) s.box([.11, y - .015, -.035], [w - .11, y + .015, -.01], c); const g = dull ? plain([.018, .022, .024], { wet: .5 }) : plain([.2, .16, .1], { wet: .9 }); s.box([.11, .8, -.026], [w - .11, h - .14, -.02], g); s.box([w / 2 + .02, 1.76, -.02], [w - .11, h - .14, -.016], CARD, { skip: 'z' }); } // one pane is card
  else if (k.leaf === 'slats') { slab(dye(c, .6)); for (let x = .012; x < w - .05; x += .092) s.box([x, .03, 0], [x + .084, h - .01, .012 + (Math.floor(x * 31) % 3) * .003], dye(c, between(r, .8, 1.15)), { bevel: .004, skip: 'z' }); }
  else if (k.leaf === 'planks') { for (let i = 0, n = Math.round(w / .19); i < n; i++) s.box([i * w / n + .003, .02 + r() * .02, -.04], [(i + 1) * w / n - .003, h - r() * .03, 0], dye(i === 1 ? PALE : wood, between(r, .7, 1.2)), { bevel: .005 }); for (const y of [.35, h - .4]) both([.02, y - .06, 0], [w - .02, y + .06, .022], wood); }
  else { slab(dye(c, .5)); for (let y = .16; y < h - .12; y += .075) s.quad([.08, y, .018], [w - .08, y, .018], [w - .08, y + .066, .002], [.08, y + .066, .002], c); for (const [a, b, d, e] of [[0, .02, .08, h], [w - .08, .02, w, h], [.08, .02, w - .08, .16], [.08, h - .12, w - .08, h]]) s.box([a, b, 0], [d, e, .02], c, { skip: 'z' }); }
  const y = 1.02; s.box([w - .1, y - .09, .012], [w - .055, y + .09, .03], k.leaf === 'plate' ? INOX : BRASS); s.tube([[w - .078, y, .03], [w - .078, y, .062], [w - .16, y, .062]], .009, BRASS, 6, true);
  s.box([.1, .03, .012], [w - .08, .2, .02], dull ? dye(ZINC, .5) : ZINC, { skip: 'z' }); // the kick plate
}

/** a folding steel gate from x0 to x1 */
export function gate(s: Shape, x0: number, x1: number, h: number, z: number, step = .15): void {
  const g = p('metal-flaking', [.8, .8, .84], { wet: .8, grime: .6 }), n = Math.max(2, Math.round((x1 - x0) / step)), W = (x1 - x0) / n, coarse = least(s) > 0;
  for (let i = 0; i <= n; i++) s.box([x0 + i * W - .012, .03, z], [x0 + i * W + .012, h - .05, z + .022], g, { skip: 'yY' });
  if (!coarse) for (let i = 0; i < n; i++) for (let y = .1; y < h - .6; y += .62) { s.quad([x0 + i * W, y - .01, z + .024], [x0 + (i + 1) * W, y + .56, z + .024], [x0 + (i + 1) * W, y + .58, z + .024], [x0 + i * W, y + .012, z + .024], g); s.quad([x0 + i * W, y + .56, z + .026], [x0 + (i + 1) * W, y - .01, z + .026], [x0 + (i + 1) * W, y + .012, z + .026], [x0 + i * W, y + .58, z + .026], g); }
  for (const y of [.02, h - .06]) s.box([x0 - .02, y, z - .02], [x1 + .02, y + .045, z + .035], g);
}
const padlock = (s: Shape, x: number, y: number, z: number): void => { s.box([x - .045, y - .09, z], [x + .045, y, z + .035], BRASS, { bevel: .01 }); s.tube([[x - .026, y - .01, z + .017], [x - .026, y + .05, z + .017], [x, y + .075, z + .017], [x + .026, y + .05, z + .017], [x + .026, y - .01, z + .017]], .008, INOX, 5); };
function chain(s: Shape, a: V3, b: V3, sag: number, n = 15): void { if (least(s)) return wire(s, a, b, sag, .02, DARK); for (let i = 0; i < n; i++) { const t = (i + .5) / n, at: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t], tilt = Math.atan2(b[1] - a[1] - Math.cos(t * Math.PI) * Math.PI * sag, b[0] - a[0]) * 57.3; tilted(s, at, tilt, () => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) / n * .7, q = .017; s.tube(i % 2 ? [[-L, 0, -q], [L, 0, -q], [L, 0, q], [-L, 0, q], [-L, 0, -q]] : [[-L, -q, 0], [L, -q, 0], [L, q, 0], [-L, q, 0], [-L, -q, 0]], .0065, INOX, 4); }); } }

function shut(s: Shape, k: DoorPlan, r: Dice, w: number, h: number): void {
  s.box([-w, 0, -.27], [w, h, -.255], BLACK, { skip: 'xXyYz' }); // no light through the cracks
  const z = -.13, two = w > .8, W = two ? w - .055 : w * 2 - .11;
  if (k.bar === 'bricks') { const c = p('paving-blocks', [1.15, .95, .85], { wet: .5, grime: .8 }); s.box([-w + .05, 0, z - .1], [w - .05, h - .05, z], c, { skip: 'yYxXz' }); if (!small(s)) for (let j = 0; j < 14; j++) for (let i = 0; i < Math.round(w * 2 / .24); i++) if (r() < .16) { const x = -w + .06 + i * .24 + (j % 2) * .06; if (x < w - .28) s.box([x, .03 + j * h / 15, z], [x + .2, .12 + j * h / 15, z + .025], dye(c, between(r, .6, 1.3)), { skip: 'z', bevel: .006 }); } s.box([-w * .5, h * .55, z + .001], [w * .2, h * .8, z + .006], p('concrete-plain', [1.2, 1.2, 1.15], { grime: .3 }), { skip: 'z' }); return; }
  if (k.bar === 'roller') { const q = p('metal-shutter', dye(painted(k.paint), .3).tint, { wet: .6, grime: 1 }); s.quad([-w + .05, .05, z], [w - .05, .05, z], [w - .05, h - .05, z], [-w + .05, h - .05, z], q, { v0: 0 }); s.box([-w + .05, .02, z - .02], [w - .05, .1, z + .03], STEEL, { bevel: .008 }); s.box([-w - .04, h - .08, -.12], [w + .04, h + .2, .14], p('metal-sheet', [.7, .72, .74], { wet: .6, grime: 1 }), { bevel: .02 }); for (const x of [-w * .5, w * .5]) padlock(s, x, .14, z + .03); return; }
  for (const a of two ? [0, 1] : [0]) s.at(a ? [w - .055, 0, z] : [-w + .055, 0, z], 0, () => { if (a) s.at([-W, 0, 0], 0, () => leaf(s, k, r, W, h - .06, 1)); else leaf(s, k, r, W, h - .06, 1); });
  switch (k.bar) {
    case 'gate': gate(s, -w + .06, w - .06, h - .04, -.02); chain(s, [-.17, 1.12, .03], [.17, 1.12, .03], .06, 9); padlock(s, 0, 1.04, .03); break;
    case 'chain': for (const [a, b] of [[1.45, .85], [.85, 1.45]]) chain(s, [-w + .08, a!, z + .06], [w - .08, b!, z + .07], .05, 19); padlock(s, 0, 1.08, z + .075); for (const x of [-w + .08, w - .08]) for (const y of [.85, 1.45]) s.box([x - .03, y - .03, z], [x + .03, y + .03, z + .07], INOX, { bevel: .008 }); break;
    case 'boards': for (const [y, t] of [[.55, 9], [1.05, -13], [1.5, 5], [2.0, -7]] as const) tilted(s, [between(r, -.04, .04), Math.min(y, h - .3), .01 + (t > 0 ? .032 : 0)], t, () => { s.box([-w - .12, -.075, 0], [w + between(r, .02, .14), .075, .028], dye(r() < .4 ? PALE : PLANK, between(r, .7, 1.1)), { bevel: .004 }); for (const x of [-w - .06, w - .01]) s.box([x, -.012, .028], [x + .02, .012, .036], RUB); }); break;
    case 'seals': for (const t of [38, -38]) tilted(s, [0, 1.3, z + .026], t, () => s.box([-w * 1.15, -.06, 0], [w * 1.15, .06, .003], dyed([.36, .33, .25]), { skip: 'z' })); s.box([-.13, 1.17, z + .03], [.13, 1.43, z + .034], dyed([.42, .03, .025]), { skip: 'z' }); chain(s, [-.14, 1.02, z + .05], [.2, 1.02, z + .05], .05, 9); padlock(s, .03, .97, z + .05); break;
    default: for (const y of [.72, 1.5]) { s.box([-w - .04, y - .045, .01], [w + .04, y + .045, .055], STEEL, { bevel: .01 }); for (const x of [-w + .02, w - .08]) s.box([x, y - .08, -.1], [x + .06, y + .08, .075], DARK, { bevel: .008 }); } padlock(s, w - .18, .67, .055); padlock(s, -w + .2, 1.45, .055);
  }
}

/** A hall that is only painted scenery with real walls: for doors that stand in a picture and lead nowhere yet. */
function hall(s: Shape, k: DoorPlan, r: Dice, w: number, h: number, thick: number): void {
  const W = w + .22, H = h + .22, z = -thick, long = 3.6, e = z - long, wall = p(pick(r, ['plaster-teal', 'plaster-pink', 'concrete-plain']), [1.1, 1, .85], { grime: .5 }), low = pick(r, [p('tile-white', [.95, .9, .75], { grime: .5 }), p('tile-worn', [.45, 1, .75], { grime: .4 }), p('plaster-mossy', [.95, .9, .75])]), end = Math.floor(r() * 3);
  if (small(s)) { s.quad([-w, 0, z], [w, 0, z], [w, h, z], [-w, h, z], plain([k.light[0], k.light[1] * .8, k.light[2] * .65], { glow: .09 })); return; }
  s.quad([-W, .03, z], [W, .03, z], [W, .03, e], [-W, .03, e], p(pick(r, ['tile-mosaic', 'paving-slabs', 'wood-planks']), [1.15, 1.1, 1], { wet: .25 }));
  for (const f of [-1, 1]) { const q = (y0: number, y1: number, c: Paint): void => f < 0 ? s.quad([-W, y0, z], [-W, y0, e], [-W, y1, e], [-W, y1, z], c, { v0: y0 }) : s.quad([W, y0, e], [W, y0, z], [W, y1, z], [W, y1, e], c, { v0: y0 }); q(.03, 1.15, low); q(1.15, H, wall); s.box([f < 0 ? -W : W - .02, 1.13, e], [f < 0 ? -W + .02 : W, 1.19, z], painted(k.under), { skip: 'zZ' }); }
  s.quad([-W, H, e], [W, H, e], [W, H, z], [-W, H, z], wall); s.quad([-W, .03, e], [W, .03, e], [W, H, e], [-W, H, e], wall);
  if (end === 0) for (let i = 0; i < 8; i++) s.box([-W, .03 + i * .17, e + 1.9 - i * .25 - .25], [W, .2 + i * .17, e + 1.9 - i * .25], p('paving-slabs', [1.25, 1.2, 1.05], { grime: .3 }), { skip: 'yxXz' });
  else if (end === 1) { s.box([-.42, .03, e], [.42, 2.1, e + .05], painted(k.under), { bevel: .01, skip: 'z' }); s.box([-.3, 1.2, e + .05], [.3, 1.9, e + .06], plain([1, .8, .5], { glow: .12 }), { skip: 'z' }); } // a door with light behind its glass
  else { s.box([-W + .02, .03, e + .1], [-W + .4, 1.0, e + 1.4], WOOD, { bevel: .01 }); for (let i = 0; i < 6; i++) s.box([W - .012, 1.45 + (i % 2) * .22, z - .5 - i * .42], [W - .002, 1.65 + (i % 2) * .22, z - .3 - i * .42], pick(r, [PAPER, dyed([.42, .05, .04]), CARD])); }
  s.box([-.32, H - .05, z - 1.3], [.32, H - .01, z - 1.22], plain(k.light, { glow: .5 })); s.lamp({ at: [0, H - .4, z - 1.2], colour: k.light, power: 26, reach: 6.5, kind: 'room' });
}

function step(s: Shape, k: DoorPlan, r: Dice, w: number, thick: number): void {
  const pale = k.open ? 1.45 : .8, c = p('paving-slabs', [pale, pale * .97, pale * .9], { wet: .6, grime: k.open ? .15 : 1 }), W = w + .16;
  if (k.step === 'two') { s.box([-W - .1, 0, 0], [W + .1, .03, .62], c, { bevel: .01, skip: 'yz' }); s.box([-W, 0, -thick], [W, .06, .32], c, { bevel: .015, skip: 'yz' }); }
  else if (k.step === 'tiled') { s.box([-w, 0, -thick], [w, .05, .3], p('tile-mosaic', [pale, pale * .95, pale * .85], { wet: .6 }), { bevel: .01, skip: 'yz' }); s.box([-w, .03, .29], [w, .054, .312], k.open ? BRASS : DARK); }
  else if (k.step === 'ramp') { s.box([-w, 0, -thick], [w, .05, .05], c, { skip: 'yz' }); s.quad([-w * .8, .004, .72], [w * .8, .004, .72], [w * .8, .066, 0], [-w * .8, .066, 0], dye(PLANK, k.open ? 1.4 : .8)); for (const x of [-w * .8, w * .8]) s.box([x - .012, 0, 0], [x + .012, .03, .5], PLANK); }
  else { s.box([-W, 0, -thick], [W, .05, .34], c, { bevel: .02, skip: 'yz' }); if (k.step === 'mat') s.box([-w * .7, .05, .02], [w * .7, .066, .31], k.open ? dyed([.24, .13, .05]) : dyed([.05, .045, .04]), { bevel: .005, skip: 'y' }); }
  // eighty years of feet: the middle of an open door's step is worn to a shine
  if (k.open) s.box([-w * .55, .049, -thick + .02], [w * .45, .068, .2], p('paving-slabs', [1.9, 1.85, 1.75], { wet: .9, grime: 0 }), { bevel: .008, skip: 'y' }); void r;
}

function lamp(s: Shape, k: DoorPlan, w: number, h: number, on: boolean): Swing | null {
  const glow = (c = .5): Paint => on ? plain(k.light, { glow: c }) : plain([.035, .035, .035], { wet: .7 }), y = h + .36, light = (at: V3): void => { if (on) s.lamp({ at, colour: k.light, power: 28, reach: 6.5, kind: 'lamp' }); };
  if (k.lamp === 'cage') { s.box([-.06, y - .1, 0], [.06, y + .1, .06], DARK, { bevel: .01 }); turned(s, [0, y - .15, .13], [[.03, 0], [.06, .05], [.06, .13], [.03, .17]], glow(), 10); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .78; s.tube([[Math.cos(a) * .03, y - .17, .13 + Math.sin(a) * .03], [Math.cos(a) * .078, y - .1, .13 + Math.sin(a) * .078], [Math.cos(a) * .078, y, .13 + Math.sin(a) * .078], [0, y + .05, .13]], .006, DARK, 4); } light([0, y - .3, .35]); return null; }
  if (k.lamp === 'tube') { s.box([-.45, y - .03, 0], [.45, y + .04, .07], plain([.4, .4, .38]), { bevel: .008 }); s.tube([[-.42, y - .05, .05], [.42, y - .05, .05]], .02, glow(.65), 8, true); light([0, y - .25, .35]); return null; }
  if (k.lamp === 'shade') { s.tube([[0, y + .1, 0], [0, y + .2, .12], [0, y + .2, .3], [0, y + .1, .38]], .013, DARK, 6); turned(s, [0, y - .08, .38], [[.17, 0], [.15, .05], [.05, .13], [.03, .2]], painted([.06, .16, .12], { wet: .6 }), 14); turned(s, [0, y - .075, .38], [[.03, .1], [.155, .002]], ENAMEL, 14); can(s, [0, y - .06, .38], .045, .06, glow(.6), 8); light([0, y - .22, .4]); return null; }
  const x = (w + .1) * (k.left ? -1 : 1), arm = .36, top = h + (k.lamp === 'lantern' ? .4 : .12); s.tube([[x, top, 0], [x, top + .05, arm]], .012, DARK, 5, true); if (on) s.lamp({ at: [x * .9, top - .4, arm + .1], colour: k.light, power: 22, reach: 6, kind: 'lamp' });
  const draw = k.lamp === 'lantern' ? (t: Shape): void => { wire(t, [0, 0, 0], [0, -.1, 0], 0, .004); const c = on ? plain([1, .17, .06], { glow: .22 }) : dyed([.12, .03, .025]); turned(t, [0, -.42, 0], [[.07, 0], [.15, .07], [.175, .16], [.15, .25], [.07, .32]], c, 14); for (const v of [-.43, -.115]) can(t, [0, v, 0], .075, .025, GOLDEN, 10); t.tube([[0, -.43, 0], [0, -.62, 0]], .012, dyed([.42, .05, .03]), 5); }
    : (t: Shape): void => { wire(t, [0, 0, 0], [0, -.2, 0], 0, .005); can(t, [0, -.25, 0], .02, .05, BLACK, 7); turned(t, [0, -.33, 0], [[.005, 0], [.035, .025], [.03, .06], [.016, .08]], glow(.8), 9); };
  return { at: [x, top + .04, arm], far: .1, every: 3.1, seed: x, draw };
}
const GOLDEN = plain([.5, .3, .05], { metal: .6, wet: .4 });

function hood(s: Shape, k: DoorPlan, r: Dice, w: number, h: number): void {
  const y = h + .66, W = w + .3;
  if (k.hood === 'none') return;
  if (k.hood === 'tin') { const c = p('roof-tin', [1.1, 1.05, 1], { wet: .8, grime: 1 }); s.at([0, y, 0], 0, () => { for (let i = 0; i < 2; i++) { const a = i ? -.02 : -W, b = i ? W : .06, o = i * .012; s.quad([a, -.2 + o, .62], [b, -.23 + o, .66], [b, o, 0], [a, o, 0], dye(c, i ? .7 : 1)); s.quad([b, -.24 + o, .66], [a, -.21 + o, .62], [a, -.012 + o, 0], [b, -.012 + o, 0], dye(c, .5)); } for (const x of [-W + .08, W - .08]) s.tube([[x, -.45, 0], [x, -.2, .55]], .013, STEEL, 5); }); }
  else if (k.hood === 'tiles') { const c = p('roof-tiles', [.9, .95, .9], { wet: .8, grime: .8 }); s.quad([-W, y - .2, .55], [W, y - .2, .55], [W, y + .08, 0], [-W, y + .08, 0], c); s.quad([W, y - .25, .55], [-W, y - .25, .55], [-W, y - .02, 0], [W, y - .02, 0], WOOD); s.box([-W, y - .25, .52], [W, y - .19, .56], RED_WOOD); if (!least(s)) for (let x = -W + .06; x < W; x += .17) s.tube([[x, y - .2, .57], [x, y + .08, .0]], .027, dye(c, .8), 6, true); for (const x of [-W + .1, W - .1]) { s.box([x - .03, y - .5, 0], [x + .03, y, .05], WOOD); s.tube([[x, y - .48, .04], [x, y - .24, .44]], .022, WOOD, 5); } }
  else if (k.hood === 'cloth' && small(s)) { const c = dyed(pick(r, CLOTHS), { wet: .7 }); s.quad([-W, y - .46, .75], [W, y - .46, .75], [W, y, 0], [-W, y, 0], c); s.quad([W, y - .46, .75], [-W, y - .46, .75], [-W, y, 0], [W, y, 0], dye(c, .5)); }
  else if (k.hood === 'cloth') { const c = dyed(pick(r, CLOTHS), { wet: .7 }), b = dye(c, .45); cloth(s, (u, v) => [(u - .5) * W * 2, y - (1 - v) * .32 - Math.sin(u * 9.42) ** 2 * .02 * (1 - v), (1 - v) * .75], 12, 4, c, { stripes: b }); cloth(s, (u, v) => [(u - .5) * W * 2, y - .32 - (1 - v) * (.14 + Math.abs(Math.sin(u * 15.7)) * .05), .75 + .01], 20, 1, c, { stripes: b }); for (const x of [-W + .02, W - .02]) s.tube([[x, y - .5, 0], [x, y - .32, .74]], .012, INOX, 5); }
  else if (k.hood === 'light') { const lit = k.open ? plain([k.light[0] * .9, k.light[1] * .75, k.light[2] * .6], { glow: .16 }) : plain([.03, .035, .04], { wet: .7 }), a = h + .06, b = h + .46; s.box([-w + .02, a, .002], [w - .02, b, .012], lit, { skip: 'z' }); worn(s, [-w - .05, a - .05, 0], [w + .05, a, .06], WOOD, BARE); worn(s, [-w - .05, b, 0], [w + .05, b + .05, .06], WOOD, BARE); for (let i = 0; i <= 4; i++) s.box([-w + (w * 2 - .03) * i / 4, a, .012], [-w + (w * 2 - .03) * i / 4 + .03, b, .04], WOOD, { skip: 'z' }); }
  else s.box([-W, y - .12, 0], [W, y + .02, .7], p('concrete-stained', [.9, .92, .95], { wet: .8, grime: 1 }), { bevel: .02, skip: 'z' });
}

function mend(s: Shape, k: DoorPlan, r: Dice, w: number, h: number): void {
  if (small(s)) return; const a = k.left ? 1 : -1, x = a * (w + .32);
  if (k.mend === 'patch') { const c = p('concrete-plain', [1.35, 1.33, 1.28], { wet: .3, grime: .2 }); for (let i = 0; i < 3; i++) s.box([x - .16 + r() * .1, h * .4 + i * .2, 0], [x + .1 + r() * .12, h * .4 + i * .2 + .28, .042 + i * .004], c, { bevel: .015, skip: 'z' }); }
  else if (k.mend === 'plank') tilted(s, [a * w * .96, h * .5, .055], between(r, -3, 3), () => { s.box([-.06, -.42, 0], [.06, .45, .025], BARE, { bevel: .005 }); for (const y of [-.36, .38]) s.box([-.012, y, .025], [.012, y + .024, .031], RUB); });
  else if (k.mend === 'tin') { s.box([x - .2, .1, .005], [x + .16, .62, .05], p('metal-sheet', [1.3, 1.2, 1], { grime: .8 }), { skip: 'z' }); for (const [q, y] of [[-.17, .14], [.11, .14], [-.17, .56], [.11, .56]] as const) s.box([x + q, y, .05], [x + q + .02, y + .02, .057], RUB); }
  else if (k.mend === 'pipe') { s.tube([[x, 0, .09], [x, h * .62, .09], [x, h * .7, .09], [x + a * .12, h * .78, .09], [x + a * .12, h + .8, .09]], .04, p('metal-flaking', [.9, .7, .6], { grime: 1 }), 8); s.tube([[x, h * .3, .09], [x, h * .38, .09]], .053, dyed([.3, .28, .2]), 8, true); }
  else for (let i = 0; i < 4; i++) { const q = x - .15 + (i % 2) * .16, y = .5 + Math.floor(i / 2) * .16 + (i % 3) * .05; s.box([q, y, 0], [q + .14, y + .14, .038], p('concrete-plain', [.7, .7, .72], { grime: 1 }), { skip: 'z' }); }
}

function odd(s: Shape, k: DoorPlan, r: Dice, w: number, h: number): void {
  if (small(s)) return; const a = k.left ? -1 : 1, x = a * (w + .34), z = .2, dead = !k.open && (k.odd === 'radio' || k.odd === 'incense'); // (nothing glows at a shut door)
  switch (dead ? 'letters' : k.odd) {
    case 'umbrella': leaning(s, [x, 0, .14], a * 9, () => { turned(s, [0, .08, 0], [[.006, 0], [.03, .3], [.045, .6], [.01, .68]], dyed(pick(r, DEEP), { wet: .8 }), 8); s.tube([[0, .7, 0], [0, .86, 0], [.03, .9, 0], [.055, .86, 0]], .011, WOOD, 6); s.tube([[0, 0, 0], [0, .1, 0]], .006, INOX, 4); }); break;
    case 'shoes': shoe(s, [x, .002, .26], dyed([.05, .03, .02], { wet: .5 }), 80, true); shoe(s, [x + a * .24, .002, .22], dyed([.35, .04, .05]), 100, true); break;
    case 'bird cage': { const X = a * (w + .3), y = 1.95; s.tube([[X, y + .5, 0], [X, y + .52, .22]], .01, DARK, 5); s.at([X, y, .24], 0, () => { can(s, [0, 0, 0], .13, .02, PALE, 14); for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283; s.tube([[Math.cos(q) * .125, .02, Math.sin(q) * .125], [Math.cos(q) * .125, .24, Math.sin(q) * .125], [Math.cos(q) * .07, .34, Math.sin(q) * .07], [0, .37, 0]], .003, PALE, 3); } soft(s, [.01, .1, 0], [.11, .07, .06], plain([.6, .42, .04]), 1, 8); s.tube([[-.12, .1, 0], [.12, .1, 0]], .004, WOOD, 4); s.tube([[0, .37, 0], [0, .52, -.02]], .004, DARK, 4); }); break; }
    case 'broom': tilted(s, [x, 0, .12], a * 7, () => { s.tube([[0, .3, 0], [0, 1.45, 0]], .013, PALE, 6, true); turned(s, [0, .02, 0], [[.13, 0], [.09, .16], [.03, .3]], dyed([.3, .2, .08]), 9); }); break;
    case 'bucket': turned(s, [x, 0, z], [[.1, 0], [.135, .26], [.145, .27], [.13, .27], [.1, .03], [0, .03]], plastic(pick(r, PLASTICS)), 14); s.tube([[x - .1, .02, z], [x + .12, .75, z - .16]], .011, PALE, 5, true); break;
    case 'bottles': for (let i = 0; i < 5; i++) turned(s, [x + (i % 3) * .09 - .09, 0, z + Math.floor(i / 3) * .1], [[.034, 0], [.036, .15], [.012, .21], [.014, .26], [0, .26]], plain(pick(r, [[.02, .07, .03], [.12, .05, .01], [.4, .4, .36]] as RGB[]), { wet: 1 }), 8); break;
    case 'stool': s.box([x - .16, .38, z - .13], [x + .16, .42, z + .13], RED_WOOD, { bevel: .008 }); for (const q of [-1, 1]) for (const e of [-1, 1]) s.tube([[x + q * .14, 0, z + e * .11], [x + q * .11, .38, z + e * .09]], .016, RED_WOOD, 5); s.box([x - .08, .42, z - .06], [x + .09, .424, z + .07], PAPER); turned(s, [x + .05, .424, z], [[.03, 0], [.036, .07], [.03, .07], [0, .02]], ENAMEL, 9); break;
    case 'pot': turned(s, [x, 0, z], [[.1, 0], [.15, .22], [.165, .23], [.13, .23], [0, .2]], p('tile-brown', [1.6, 1.1, .9]), 12); for (let i = 0; i < 18; i++) { const q = i * 2.4, l = between(r, .2, .45), y = .22 + between(r, .1, .4); s.quad([x, .2, z], [x + Math.cos(q) * l * .5 + .03, y, z + Math.sin(q) * l * .4], [x + Math.cos(q) * l, y - .04, z + Math.sin(q) * l * .5], [x + Math.cos(q) * l * .5 - .03, y + .03, z + Math.sin(q) * l * .4], dyed([.03, .11, .03], { wet: .6 }), { normal: [0, .8, .6] }); } break;
    case 'bag': soft(s, [a * (w + .16), 1.0, .06], [.24, .3, .12], dyed(pick(r, PLASTICS)), 2, 10); wire(s, [a * (w + .16) - .06, 1.27, .08], [a * (w + .16) + .06, 1.27, .08], -.14, .006); break;
    case 'gas bottle': turned(s, [x, 0, z], [[.13, 0], [.15, .05], [.15, .5], [.1, .6], [.04, .64], [.04, .7], [0, .7]], painted([.3, .07, .04], { grime: .9 }), 14); s.tube([[x, .66, z + .03], [x + .1, .5, z + .14], [x - a * .1, .2, .05]], .012, plain([.35, .1, .02]), 5); break;
    case 'letters': s.box([x - .13, 1.3, .0], [x + .13, 1.64, .11], painted([.04, .2, .13]), { bevel: .012 }); s.box([x - .09, 1.55, .111], [x + .09, 1.575, .114], BLACK); for (let i = 0; i < 4; i++) tilted(s, [x - .03 + i * .02, 1.56, .1 + i * .008], between(r, -14, 14), () => s.box([-.07, 0, 0], [.07, .13, .004], pick(r, [PAPER, ENAMEL, dyed([.4, .06, .04])]))); break;
    case 'incense': s.box([x - .11, .0, z - .08], [x + .11, .17, z + .08], dyed([.36, .04, .03]), { bevel: .01 }); can(s, [x, .17, z], .05, .07, BRASS, 10); for (let i = -1; i < 2; i++) { s.tube([[x + i * .015, .22, z], [x + i * .035, .42, z]], .003, dyed([.3, .05, .03]), 3); s.box([x + i * .035 - .004, .418, z - .004], [x + i * .035 + .004, .427, z + .004], plain([1, .2, .03], { glow: .5 })); } break;
    case 'mirror': s.at([a * .02, h + .3 + (k.hood === 'light' ? .32 : 0), .05], 0, () => { for (let i = 0; i < 8; i++) tilted(s, [0, 0, 0], i * 45, () => s.box([-.075, .115, 0], [.075, .17, .018], i % 2 ? dyed([.36, .04, .03]) : GOLDEN)); s.at([0, 0, .004], 0, () => { const n = 14; for (let i = 0; i < n; i++) { const u = i / n * 6.283, v = (i + 1) / n * 6.283; s.quad([0, 0, .008], [Math.cos(u) * .12, Math.sin(u) * .12, .004], [Math.cos(v) * .12, Math.sin(v) * .12, .004], [0, 0, .008], INOX, { normal: [0, 0, 1] }); } }); }); break;
    case 'cat': { const c = dyed(pick(r, [[.3, .16, .06], [.03, .03, .03], [.38, .36, .32]] as RGB[])); s.at([x, 0, z], a * -25, () => { soft(s, [0, 0, 0], [.17, .28, .22], c, 1, 10, 2.2); soft(s, [0, .25, .05], [.12, .11, .12], c, 2, 9, 2.2); for (const q of [-1, 1]) s.quad([q * .035 - .022, .34, .05], [q * .035 + .022, .34, .05], [q * .042, .395, .045], [q * .042 - .001, .395, .045], c); s.tube([[.06, .02, -.08], [.14, .015, 0], [.1, .015, .12]], .017, c, 6, true); }); break; }
    case 'radio': s.box([x - .15, 1.18, 0], [x + .15, 1.2, .17], PLANK); for (const q of [-.1, .1]) s.tube([[x + q, 1.05, 0], [x + q, 1.18, .13]], .008, STEEL, 4); s.box([x - .12, 1.2, .03], [x + .12, 1.35, .12], plastic([.36, .06, .04]), { bevel: .014 }); s.box([x - .1, 1.225, .12], [x + .02, 1.325, .123], BLACK); can(s, [x + .07, 1.35, .07], .006, .22, INOX, 4); s.box([x + .04, 1.29, .12], [x + .1, 1.32, .123], plain([1, .7, .3], { glow: .15 })); break;
    default: shoe(s, [x, .002, .24], dyed([.03, .1, .26]), 84, true); s.box([x + a * .15 - .1, 0, .12], [x + a * .15 + .1, .025, .36], PAPER, { bevel: .006 });
  }
}

/** seven strokes make a figure; brushed on enamel, it need not be better than that */
const FIGURES = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
export function plate(s: Shape, n: number, x: number, y: number, z: number, ground: Paint = BLUE_RIM, ink: Paint = ENAMEL): void {
  if (small(s)) return; const text = String(n), W = text.length * .06 + .05; s.box([x - W / 2, y - .07, z], [x + W / 2, y + .07, z + .006], ground, { bevel: .002 });
  [...text].forEach((c, i) => { const X = x - (text.length - 1) * .03 + i * .06, q = z + .0065, bar = (a: number, b: number, d: number, e: number): void => s.quad([X + a, y + b, q], [X + d, y + b, q], [X + d, y + e, q], [X + a, y + e, q], ink); const f = FIGURES[Number(c)]!, w = .018, t = .009, h = .04;
    if (f[0] === '1') bar(-w, h - t, w, h); if (f[1] === '1') bar(-w, 0, -w + t, h); if (f[2] === '1') bar(w - t, 0, w, h); if (f[3] === '1') bar(-w, -t / 2, w, t / 2); if (f[4] === '1') bar(-w, -h, -w + t, 0); if (f[5] === '1') bar(w - t, -h, w, 0); if (f[6] === '1') bar(-w, -h, w, -h + t); });
}

/** the curtain of an open door: from above only, so that the way below it is plainly free */
function veil(k: DoorPlan, seed: number, w: number, h: number, split = .72): Swing | null {
  const drop = { 'split cloth': split, strips: 1.15, beads: 1.0, 'long cloth': h - .5, none: 0 }[k.veil]; if (!drop) return null; const c = CLOTHS[(seed * 5) % CLOTHS.length]!, W = w - .08;
  return { at: [0, h - .09, -.05], far: k.veil === 'long cloth' ? .05 : .16, every: 2.7 + (seed % 5) * .35, seed, draw: (s) => {
    const r = dice(seed + 31); s.tube([[-W, 0, 0], [W, 0, 0]], .012, k.veil === 'strips' ? INOX : PALE, 6);
    if (k.veil === 'split cloth') { const n = w > .8 ? 4 : 3; for (let i = 0; i < n; i++) { const a = -W + i * 2 * W / n, b = a + 2 * W / n - .015; hung(s, [a, b], .01, drop * between(r, .96, 1.03), 0, dyed(c), { folds: 1.5, deep: .012, seed: i }); } }
    else if (k.veil === 'strips') { const n = Math.round(W * 2 / .1); for (let i = 0; i < n; i++) { const t = Math.abs(i / (n - 1) - .5) * 2; if (t < .3) continue; const x = -W + i * 2 * W / n; hung(s, [x, x + .07], 0, drop * (.55 + t * .5), between(r, -.01, .01), plastic(pick(r, [PLASTICS[1]!, PLASTICS[2]!, PLASTICS[4]!])), { folds: 1, deep: .006, seed: i, fine: .7 }); } } // parted in the middle by everyone who goes in
    else if (k.veil === 'beads') { const n = Math.round(W * 2 / .055); for (let i = 0; i < n; i++) { const t = Math.abs(i / (n - 1) - .5) * 2, x = -W + .02 + i * (2 * W - .04) / (n - 1), l = drop * (.35 + t * .75); s.tube([[x, 0, 0], [x, -l, 0]], .009, pick(r, [dyed([.32, .05, .03]), GOLDEN, WOOD, plain([.05, .2, .16], { wet: .7 })]), 4, true); } }
    else { const a = k.left ? -W : W * .3; hung(s, [a, a + W * .7], .01, drop, 0, dyed(c), { folds: 4, deep: .035, seed: 2 }); } // drawn to one side
  } };
}

/** Draw a doorway. Gives back what hangs in it and moves. */
export function doorway(s: Shape, o: DoorSet): Swing[] {
  const k: DoorPlan = { ...doorPlan(o.seed, o.open), ...o.plan, open: o.open }, r = dice(o.seed + 900), w = (o.wide ?? 1.2) / 2, h = o.high ?? 2.5, thick = o.thick ?? .3, out: Swing[] = [];
  frame(s, k, r, w, h); step(s, k, r, w, thick); hood(s, k, r, w, h); mend(s, k, r, w, h); if (!o.clear) odd(s, k, r, w, h);
  plate(s, k.number, (k.left ? 1 : -1) * (w + .14), 1.85, k.frame === 'stone' ? .092 : k.frame === 'concrete' ? .102 : .062);
  const lit = lamp(s, k, w, h, o.open && o.lamp !== false); if (lit) out.push(lit);
  if (!o.open) { shut(s, k, r, w, h); return out; }
  if (o.recess) {
    vestibule(s,w,h,o.recess);
    // A short valance clears the brim where the player can walk in.
    const cloth = veil({ ...k, veil:'split cloth' },o.seed,w,h,.3);
    if (cloth) out.push(cloth);
    return out;
  }
  const two = w > .8, W = two ? w - .06 : w * 2 - .12; // the leaf lies flat behind the wall: half open, it would pass for shut
  if (!small(s)) for (const a of two ? [-1, 1] : [k.left ? -1 : 1]) s.at([a * (w - .03), 0, -thick - (o.hall ? 0 : .06)], a < 0 ? (o.hall ? 99 : 177) : (o.hall ? 81 : 3), () => s.at([0, .05, 0], 0, () => leaf(s, k, r, W, h - .12, 0)));
  if (o.hall) hall(s, k, r, w, h, thick);
  else if (small(s)) s.quad([-w, 0, -thick], [w, 0, -thick], [w, h, -thick], [-w, h, -thick], plain([k.light[0], k.light[1] * .8, k.light[2] * .65], { glow: .09 }));
  const v = veil(k, o.seed, w, h); if (v) out.push(v);
  return out;
}
