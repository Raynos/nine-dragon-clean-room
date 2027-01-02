// The Goddess Wants Duck. Behind the temple hangs a steel net that catches what the houses throw away, and lately it answers prayers: it knows where
// stolen things are. The goddess is Choi, a burglar with a broken leg. He took one box too many, and seven men have come for it. One climbs up by two
// cages on the house wall and crosses the net: broad things hold him, small things talk. Then he holds it against the seven, and says whether Choi comes down.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { way } from '../../../foes/field';
import type { Foe } from '../../../foes/foe';
import { OWN } from '../../../foes/kinds';
import { quits, type Mind, type OwnKind } from '../../../foes/mind';
import type { GridNav } from '../../../foes/nav';
import type { BoxCol } from '../../../core/physics';
import type { GangRole } from '../../../hero/gang';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, cloth, dyed, INOX, PALE, PLANK, plain, RED_WOOD, turned, WOOD, worn, BARE } from '../../../look/things/make';
import { floorRound } from '../../../zone/floor';
import { Band } from '../../../zone/stories/band';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { partsOf } from '../../../yard/parts';
import { FoeBody } from '../../../yard/bodies';
import { stool } from '../../../zone/stories/things';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'the-goddess-wants-duck', G = 250;
/** the net: its middle, half its size along x and z, and its height. It hangs from the temple's back to the houses of the south row */
const C = { x: 1, y: 256.7, z: 146.65 }, HX = 5, HZ = 3.45, on = (u: number, v: number, up = 0): Vec => ({ x: C.x + u, y: C.y + up, z: C.z + v });
type Flat = readonly [u: number, v: number, hu: number, hv: number]; const over = (p: Vec, [u, v, a, b]: Flat): boolean => Math.abs(p.x - C.x - u) < a && Math.abs(p.z - C.z - v) < b;
/** where it is torn: a man who has lost his feet goes through */ const GAPS: readonly Flat[] = [[-1.7, 2, 0.65, 0.65], [1.2, -2.2, 0.65, 0.65]];
/** bottles, springs and tins: whoever steps there is heard */ const TALKS: readonly Flat[] = [[-3.4, 2.1, 0.8, 1], [-3, -2.4, 1.3, 0.8], [-0.4, -1.4, 0.8, 0.6], [0.6, 2, 0.9, 1], [2.5, -0.9, 0.55, 0.7], [2.7, 2.6, 0.9, 0.6]];
/** the two cages on the wall of the south row, from the lane up: the middle of each floor; a jump and a pull lead to the next */
const CAGES: readonly Vec[] = [{ x: -8.7, y: G + 2.35, z: 150.5 }, { x: -6.3, y: G + 4.55, z: 150.4 }], CAGE = [0.95, 0.6] as const;
/** where Choi lies, behind a door on its side; the way in from the cages */ const CHOI = on(4.05, 0.15), DOOR: Flat = [3.15, 0.15, 0.05, 0.95], IN = on(-4.2, 0.3);
/** before the temple: the keeper, and where he stands to talk to her */ const KEEPER: Vec = { x: -4.5, y: G + 0.05, z: 128.2 }, ASKS: Vec = { x: -4.3, y: G + 0.05, z: 126.5 };

// ---------------------------------------------------------------- who
const HAIR: RGB = [0.014, 0.012, 0.012], GREY: RGB = [0.22, 0.215, 0.205], INK: RGB = [0.028, 0.03, 0.036], SHOE: RGB = [0.02, 0.017, 0.015];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.06, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const COAT: GangRole = { seed: 6104, params: { sex: 0, age: 50, height: 1.79, build: 0.05, muscle: 0.3, skin: 0.36, face: { cheek: -0.1, jawWidth: 0.2, brow: 0.3 } }, outfit: wears([0.03, 0.028, 0.034], 0.3, 1.85, { col: [0.06, 0.058, 0.06], style: 'short', cut: 'brushed' }, { coat: { col: [0.2, 0.19, 0.18], trim: [0.1, 0.095, 0.09], hem: 0.25, flare: 0.03, sleeve: 1.8, sash: null, belt: [0.03, 0.028, 0.026] } }) };
/** his six: what each of them came in, in the queue and up in the net alike */
const man = (seed: number, age: number, height: number, coat: RGB, more: Partial<Outfit> = {}, params: GangRole['params'] = {}): GangRole => ({ seed, params: { sex: 0, age, height, build: 0.3, muscle: 0.5, skin: 0.42, ...params }, outfit: wears(coat, 0.5, 1.75, { col: HAIR, style: 'short' }, more) });
const MEN: readonly GangRole[] = [
  man(6125, 33, 1.8, [0.085, 0.05, 0.03]), man(6146, 41, 1.74, [0.035, 0.05, 0.065], { cap: { col: [0.045, 0.045, 0.05], band: INK } }, { build: 0.6, skin: 0.5 }), man(6167, 26, 1.77, [0.05, 0.055, 0.035], { scarf: { col: [0.13, 0.05, 0.03], tail: 0.12 } }, { build: -0.2, skin: 0.36 }),
  man(6188, 48, 1.83, [0.075, 0.07, 0.065], { hair: { col: HAIR, style: 'bald' } }, { muscle: 0.8 }), man(6209, 37, 1.71, [0.1, 0.085, 0.05], { hair: { col: [0.05, 0.047, 0.045], style: 'short', cut: 'brushed' } }, { build: 0.7, skin: 0.46 }), man(6230, 24, 1.79, [0.04, 0.035, 0.05], { hair: { col: HAIR, style: 'short', cut: 'parted' } }, { build: -0.35, skin: 0.39 }),
];
/** at the back of the queue since noon, close together, with not one stick lit: from the keeper */
const BACK: readonly (readonly [string, number, number, number, 'folded' | 'behind'])[] = [['man-1', -7.1, 0.1, 0.9, 'folded'], ['man-2', -7.3, 1.05, 1.5, 'behind'], ['man-3', -8.1, -0.35, 0.7, 'folded'], ['man-4', -8.35, 0.6, 1.3, 'folded'], ['man-5', -9.1, 0.05, 1.1, 'behind'], ['man-6', -9.3, 1, 1.6, 'folded']];
const SEVEN = ['good-coat', ...BACK.map(([who]) => who)] as const;
const ROLES: Readonly<Record<string, Role>> = {
  'keeper-yee': { seed: 6011, params: { sex: 1, age: 66, height: 1.57, build: 0.25, muscle: 0.1, skin: 0.44, headScale: 1.04, face: { jawWidth: -0.5, fat: 0.6, brow: -0.6, browTilt: -0.3, eyeSize: 0.3, lips: 0.35, chin: -0.4 } }, outfit: wears([0.19, 0.045, 0.03], 0.62, 0.85, { col: GREY, style: 'bun' }, { coat: { col: [0.19, 0.045, 0.03], trim: [0.3, 0.2, 0.07], hem: 0.62, flare: 0.06, sleeve: 0.85, sash: null, belt: [0.05, 0.035, 0.02] } }) },
  choi: { seed: 6032, params: { sex: 0, age: 40, height: 1.68, build: -0.7, muscle: -0.1, skin: 0.3, headScale: 1.02, face: { cheek: -0.5, jawWidth: -0.3, fat: -0.4, brow: 0.2, noseLen: 0.2 } }, outfit: wears([0.035, 0.04, 0.05], 0.2, 1.85, { col: HAIR, style: 'short', cut: 'parted' }) },
  'temple-old-woman': { seed: 6053, params: { sex: 1, age: 74, height: 1.5, build: 0, muscle: -0.3, skin: 0.46, headScale: 1.05, face: { jawWidth: -0.4, fat: 0.3, brow: -0.6, browTilt: -0.3, eyeSize: 0.2, lips: 0.1, chin: -0.3 } }, outfit: wears([0.06, 0.05, 0.085], 0.8, 1.85, { col: [0.4, 0.39, 0.37], style: 'bun' }, { scarf: { col: [0.12, 0.09, 0.05], tail: 0.15 } }) },
  'temple-young-man': { seed: 6074, params: { sex: 0, age: 26, height: 1.73, build: -0.2, muscle: 0.1, skin: 0.38 }, outfit: wears([0.09, 0.07, 0.03], 0.35, 1.8, { col: HAIR, style: 'short' }) },
  'queue-1': { seed: 6095, params: { sex: 1, age: 38, height: 1.61, build: 0.1, skin: 0.4, face: { jawWidth: -0.5, brow: -0.6, eyeSize: 0.3, lips: 0.3, chin: -0.2 } }, outfit: wears([0.03, 0.085, 0.08], 0.7, 1.85, { col: HAIR, style: 'bun' }) },
  'queue-2': { seed: 6116, params: { sex: 0, age: 61, height: 1.66, build: 0.5, skin: 0.48 }, outfit: wears([0.075, 0.07, 0.065], 0.6, 1.8, { col: GREY, style: 'short' }, { cap: { col: [0.05, 0.048, 0.045], band: INK } }) },
  'good-coat': { ...COAT, outfit: wears([0.055, 0.05, 0.06], 1.05, 1.9, { col: [0.06, 0.058, 0.06], style: 'short', cut: 'brushed' }, { scarf: { col: [0.17, 0.16, 0.15], tail: 0.1 } }) },
};
const QUEUE = ['temple-old-woman', 'temple-young-man', 'queue-1', 'queue-2'] as const;

// ---------------------------------------------------------------- what hangs there
const STEEL = plain([0.2, 0.21, 0.22], { metal: 0.8, wet: 0.5, grime: 0.5 }), RUST = plain([0.062, 0.034, 0.022], { grime: 0.6 }), GLASS = plain([0.06, 0.16, 0.09], { wet: 0.95 }), RED = plain([0.36, 0.03, 0.022], { wet: 0.5 });
const ROPE = dyed([0.2, 0.15, 0.09], { grime: 0.5 });
/** one quarter of it, its middle corner at the origin; `su`, `sv`: which way it goes from there. Its wires leave the torn places out */
function quarter(s: Shape, su: number, sv: number): void {
  const torn = (u: number, v: number): boolean => GAPS.some(([a, b, hu, hv]) => Math.abs(u - a) < hu && Math.abs(v - b) < hv), W = 0.32;
  const wire = (from: (t: number) => readonly [number, number], long: number, thick: number): void => { const n = Math.ceil(long / 0.4); for (let i = 0; i < n; i++) { const [a, b] = from(i / n), [c, d] = from((i + 1) / n); if (!torn((a + c) / 2, (b + d) / 2)) s.tube([[a, 0, b], [c, 0, d]], thick, STEEL, 4); } };
  for (let i = 0; i * W <= HX; i++) wire((t) => [su * i * W, sv * t * HZ], HZ, i % 5 ? 0.009 : 0.024); for (let i = 0; i * W <= HZ; i++) wire((t) => [su * t * HX, sv * i * W], HX, i % 5 ? 0.009 : 0.024);
  // (its edge: two ropes, a post now and then, and the chain that holds the corner)
  for (const up of [0.02, 0.5, 0.95]) { const open = su < 0 ? 1.25 : 0; s.tube([[su * HX, up, sv * open], [su * HX, up, sv * HZ], [0, up, sv * HZ]], up < 0.1 ? 0.05 : 0.014, up < 0.1 ? ROPE : STEEL, 6); }
  // (tied fast: to the temple's roof on one side, to iron plates in the houses' wall on the other)
  for (const u of [1.1, 3.6]) { const x = su * u, z = sv * HZ; if (sv < 0) { s.tube([[x, 0.02, z], [x, 0.3, z - 1.2], [x, 0.72, z - 2.7]], 0.04, ROPE, 6); s.tube([[x - 0.1, 0.72, z - 2.7], [x + 0.1, 0.72, z - 2.7]], 0.05, RUST, 6); } else { s.tube([[x, 0.02, z], [x, 0.5, z + 0.6], [x, 1.05, z + 1.14]], 0.04, ROPE, 6); s.box([x - 0.14, 0.88, z + 1.12], [x + 0.14, 1.2, z + 1.2], RUST, { bevel: 0.01 }); } s.box([x - 0.06, -0.05, z - 0.06], [x + 0.06, 0.09, z + 0.06], ROPE, { bevel: 0.03 }); }
  for (const [u, v] of [[HX, 1.25], [HX, HZ], [HX / 2, HZ], [0, HZ]]) s.tube([[su * u, 0, sv * v], [su * u, 0.97, sv * v]], 0.02, RUST, 6); s.tube([[su * HX, 0.02, sv * HZ], [su * (HX + 0.9), 1.5, sv * (HZ + (sv > 0 ? 1.1 : -0.1))]], 0.024, RUST, 6);
}
/** what lies on it: broad things to walk on, small ones that talk */
function litter(s: Shape): void {
  const tick = dyed([0.3, 0.27, 0.2], { grime: 0.6 }), at3 = (u: number, v: number, turn: number, draw: () => void): void => s.at([u, 0, v], turn, draw);
  for (const [u, v, turn] of [[-3.9, 0.2, 4], [1.8, 0.85, -14]] as const) at3(u, v, turn, () => { s.box([-1, 0.01, -0.5], [1, 0.15, 0.5], tick, { bevel: 0.05 }); for (let i = -2; i < 3; i++) s.box([i * 0.36 - 0.03, 0.146, -0.49], [i * 0.36 + 0.03, 0.153, 0.49], dyed([0.08, 0.1, 0.16])); });
  at3(-2.05, -0.55, 24, () => worn(s, [-0.62, 0.01, -0.62], [0.62, 0.06, 0.62], RED_WOOD, BARE, 0.012)); at3(-0.25, 0.15, -6, () => { worn(s, [-1, 0.01, -0.42], [1, 0.055, 0.42], PLANK, BARE, 0.01); for (const x of [-0.5, 0.5]) s.box([x - 0.36, 0.05, -0.3], [x + 0.36, 0.066, 0.3], PLANK, { bevel: 0.006 }); });
  for (const [n, [u, v, a, b]] of TALKS.entries()) for (let i = 0; i < 17; i++) {
    const r = (k: number): number => { const x = Math.sin((n * 37 + i * 11 + k) * 12.9898) * 43758.5453; return x - Math.floor(x); }, x = u + (r(1) - 0.5) * 2 * (a - 0.12), z = v + (r(2) - 0.5) * 2 * (b - 0.12), turn = r(3) * 360;
    at3(x, z, turn, () => { if (i % 3 === 0) { s.tube([[-0.11, 0.04, 0], [0.07, 0.04, 0], [0.1, 0.04, 0], [0.17, 0.04, 0]], 0.036, GLASS, 8, true); s.tube([[0.1, 0.04, 0], [0.19, 0.04, 0]], 0.015, GLASS, 6, true); } else if (i % 3 === 1) turned(s, [0, 0, 0], [[0, 0], [0.05, 0], [0.05, 0.1], [0.044, 0.1], [0.044, 0.01], [0, 0.01]], i % 2 ? RUST : INOX, 10); else { const c: [number, number, number][] = Array.from({ length: 26 }, (_, k) => [Math.cos(k * 0.9) * 0.045, 0.012 + k * 0.007, Math.sin(k * 0.9) * 0.045]); s.tube(c, 0.005, STEEL, 4); } });
  }
  // the torn places: a rim of thick wire bent up, and its ends that hang through
  for (const [n, [u, v, a, b]] of GAPS.entries()) { const rim: [number, number, number][] = Array.from({ length: 25 }, (_, i) => { const w = (i / 24) * PI * 2, k = 1 + Math.sin(i * 2.6 + n) * 0.07; return [u + Math.cos(w) * a * 1.12 * k, 0.03 + (i % 3) * 0.022, v + Math.sin(w) * b * 1.12 * k]; }); s.tube(rim, 0.02, RUST, 6); for (let i = 0; i < 14; i++) { const w = i * 0.45 + n, x = u + Math.cos(w) * a, z = v + Math.sin(w) * b; s.tube([[x, 0.02, z], [x - Math.cos(w) * 0.1, -0.05, z - Math.sin(w) * 0.1], [x - Math.cos(w) * (0.12 + (i % 4) * 0.03), -0.2 - (i % 5) * 0.07, z - Math.sin(w) * 0.13]], 0.009, STEEL, 4); } }
  // a radio with its knot of wire, a clock, a pram's wheel, a coat: what has come home through the bars
  at3(3.9, -2.4, 30, () => { worn(s, [-0.2, 0, -0.09], [0.2, 0.26, 0.09], WOOD, BARE, 0.012); s.box([-0.16, 0.06, 0.09], [0.04, 0.22, 0.096], dyed([0.24, 0.17, 0.08])); s.tube([[0.1, 0.18, 0.09], [0.1, 0.18, 0.115]], 0.028, BRASS, 10, true); s.tube([[0.15, 0.26, 0], [0.3, 0.5, 0.05], [0.12, 0.42, 0.1], [0.34, 0.3, 0]], 0.004, STEEL, 4); });
  cloth(s, (u, v) => [-1.2 + u * 0.9, 0.05 + Math.sin(u * 9 + v * 5) * 0.03, -2.9 + v * 0.6], 14, 8, dyed([0.05, 0.06, 0.1]), { wide: 0.9, tall: 0.6 });
}
/** Choi's corner: a door on its side with two hinges, his sack, a blanket, orange peel */
function lair(s: Shape): void {
  worn(s, [DOOR[0] - 0.03, 0, DOOR[1] - 0.98], [DOOR[0] + 0.03, 0.8, DOOR[1] + 0.98], RED_WOOD, BARE, 0.012); for (const v of [-0.55, 0.55]) s.box([DOOR[0] - 0.045, 0.14, DOOR[1] + v - 0.36], [DOOR[0] + 0.045, 0.66, DOOR[1] + v + 0.36], RED_WOOD, { bevel: 0.012 });
  s.box([4.42, 0, -0.42], [4.86, 0.46, 0.5], dyed([0.16, 0.12, 0.07], { grime: 0.5 }), { bevel: 0.14 }); s.box([4.5, 0.42, -0.1], [4.74, 0.56, 0.16], dyed([0.16, 0.12, 0.07]), { bevel: 0.05 });
  cloth(s, (u, v) => [3.45 + u * 0.95, 0.03 + Math.sin(u * 7 + v * 3) * 0.018, -0.45 + v * 1.1], 12, 12, dyed([0.09, 0.11, 0.07], { grime: 0.4 }), { wide: 0.95, tall: 1.1 }); for (const [u, v] of [[3.6, 0.9], [3.72, 0.98], [3.55, 1.06], [3.8, 0.88]]) s.box([u - 0.03, 0.03, v - 0.02], [u + 0.03, 0.045, v + 0.02], plain([0.6, 0.22, 0.02]), { bevel: 0.006 });
}
/** the red cash box, its lid up, and keys with paper labels in it */
function box(s: Shape): void {
  s.box([-0.16, 0, -0.11], [0.16, 0.1, 0.11], RED, { bevel: 0.008 }); s.box([-0.145, 0.095, -0.095], [0.145, 0.102, 0.095], plain([0.02, 0.018, 0.018])); s.box([-0.16, 0.1, -0.13], [0.16, 0.31, -0.105], RED, { bevel: 0.008 });
  for (let i = 0; i < 9; i++) { const x = -0.11 + (i % 5) * 0.052, z = -0.05 + Math.floor(i / 5) * 0.075; s.tube([[x, 0.108, z - 0.025], [x + 0.006, 0.11, z + 0.02]], 0.005, BRASS, 5, true); s.box([x - 0.014, 0.106, z + 0.018], [x + 0.016, 0.109, z + 0.045], PALE); }
}
const key = (s: Shape): void => { s.tube([[0, 0, 0], [0, 0.06, 0]], 0.005, BRASS, 5, true); s.tube([[0, 0.06, 0], [0.014, 0.075, 0], [0, 0.09, 0], [-0.014, 0.075, 0], [0, 0.06, 0]], 0.004, BRASS, 5); s.box([-0.022, 0.1, -0.001], [0.022, 0.15, 0.001], PALE); };
/** what he speaks through, its mouth to +z */
const funnel = (s: Shape): void => { for (const [a, b, r] of [[0, 0.09, 0.018], [0.09, 0.17, 0.034], [0.17, 0.24, 0.06]] as const) s.tube([[0, 0, a], [0, 0, b]], r, INOX, 12); };
/** a cage of iron before a window: its floor's middle at the origin, the wall behind it at +z. Somebody's things are in it */
function cage(s: Shape, n: number): void {
  const [a, b] = CAGE; for (let i = 0; i <= 9; i++) s.box([-a + i * 0.2 + 0.04, -0.04, -b], [-a + i * 0.2 + 0.06, 0, b], RUST); s.box([-a, -0.09, -b], [a, -0.04, -b + 0.05], RUST); for (const x of [-a, a - 0.05]) { s.box([x, -0.09, -b], [x + 0.05, -0.04, b], RUST); s.tube([[x + 0.025, -0.08, -b], [x + 0.025, -0.7, b]], 0.02, RUST, 6); }
  for (const x of [-a + 0.02, a - 0.02]) { s.tube([[x, 0, b], [x, 1.7, b]], 0.018, RUST, 6); s.tube([[x, 1.7, b], [x, 1.7, -b * 0.2]], 0.014, RUST, 6); } s.tube([[-a, 1.7, -b * 0.2], [a, 1.7, -b * 0.2]], 0.014, RUST, 6);
  s.at([0, 0, b + 0.27], 180, () => { s.pane({ at: [-0.42, 0.55, 0], wide: 0.84, tall: 1.05, room: n ? 2 : 4, lit: 0.7, colour: [1, 0.72, 0.45] }); }); s.at([n ? 0.62 : -0.62, 0, b - 0.2], 0, () => { turned(s, [0, 0, 0], [[0.1, 0], [0.13, 0.2], [0.12, 0.2], [0.09, 0.02], [0, 0.02]], plain([0.24, 0.09, 0.045], { grime: 0.4 }), 12); for (let i = 0; i < 6; i++) s.tube([[0, 0.18, 0], [Math.cos(i) * 0.09, 0.36, Math.sin(i) * 0.09], [Math.cos(i) * 0.17, 0.42, Math.sin(i) * 0.12]], 0.008, plain([0.03, 0.12, 0.03]), 4); });
}
const lantern = (s: Shape): void => { s.tube([[0, 0, 0], [0, -0.12, 0]], 0.004, STEEL, 4); turned(s, [0, -0.42, 0], [[0.05, 0], [0.13, 0.06], [0.15, 0.15], [0.13, 0.24], [0.05, 0.3]], plain([1, 0.2, 0.06], { glow: 0.75 }), 12); };

interface Things { quarters: THREE.Group[]; litter: THREE.Group; lair: THREE.Group; box: THREE.Group; funnel: THREE.Group; cages: THREE.Group; lanterns: THREE.Group; keys: THREE.Group[]; coat: THREE.Group; stool: THREE.Group; splint: THREE.Group; solid: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null; nav: GridNav | null; cut: number; men: FoeBody[]; /** 1 when somebody pulls at the box, and less again */ pulled: number; /** s since the keys began to fall */ rain: number; extra: Extra }
const things = new WeakMap<Tools, Things>();
/** the floor of the net without its torn places, its edge, the two cages and the door: solid while the net hangs */
function solids(): BoxCol[] {
  const all: BoxCol[] = [], put = (x: number, y: number, z: number, hx: number, hy: number, hz: number): void => { all.push({ x, y, z, hx, hy, hz } as BoxCol); }, cuts = [-HZ, ...GAPS.flatMap(([, v, , b]) => [v - b, v + b]), HZ].sort((a, b) => a - b);
  // (strips along x, each broken where a hole lies in it)
  for (let i = 1; i < cuts.length; i++) { const v0 = cuts[i - 1], v1 = cuts[i], mid = (v0 + v1) / 2; let u = -HX; for (const [a, , hu] of [...GAPS.filter(([, v, , b]) => Math.abs(mid - v) < b), [HX + 1, 0, 1, 0] as Flat].sort((p, q) => p[0] - q[0])) { if (a - hu > u) put(C.x + (u + a - hu) / 2, C.y - 0.06, C.z + mid, (a - hu - u) / 2, 0.06, (v1 - v0) / 2); u = a + hu; } }
  for (const v of [-HZ, HZ]) put(C.x, C.y + 0.5, C.z + v, HX, 0.5, 0.04); put(C.x + HX, C.y + 0.5, C.z, 0.04, 0.5, HZ); for (const k of [-1, 1]) put(C.x - HX, C.y + 0.5, C.z + k * (HZ + 1.25) / 2, 0.04, 0.5, (HZ - 1.25) / 2);
  put(C.x + DOOR[0], C.y + 0.4, C.z + DOOR[1], 0.05, 0.4, 0.98); for (const c of CAGES) put(c.x, c.y - 0.05, c.z, CAGE[0], 0.05, CAGE[1]); return all;
}
/** it hangs there, or it does not */
function hangs(t: Tools, there: boolean): void {
  const it = things.get(t)!, { phys } = t.o.fight; for (const g of [...it.quarters, it.litter, it.cages]) g.visible = there; if (there && !it.solid) it.solid = phys.addStatic(solids()); else if (!there && it.solid) { phys.world.removeRigidBody(it.solid); it.solid = null; it.nav = null; }
}

// ---------------------------------------------------------------- up there
/** Where the quest looks whether he is up there. Out of reach until he has been heard or has looked behind the door: passing through the air below, he has seen nobody yet */
const SEEN: Vec = on(0, -1e4);
/** the next hold on the way up there, from the lane or a cage; null: he is up */
export const rises = (p: Vec): (Vec & { sees?: true }) | null => (p.y > C.y - 0.3 ? null : p.y > CAGES[0].y - 0.3 ? { ...(p.y > CAGES[1].y - 0.3 ? IN : CAGES[1]), sees: true } : CAGES[0]);
/** Steps on small things are heard: at the first the whole queue looks up, after the third the seven know */
function climb(t: Tools): Act {
  const { o } = t, { hero } = o.game; let heard = 0, rest = 0, was = false;
  const look = { id: `${ID} door`, at: CHOI, reach: 1.7, word: 'Look behind the door', press: () => over_('quiet') }, over_ = (how: 'quiet' | 'heard'): void => { o.visit.quests.mark(ID, 'noise', how); Object.assign(SEEN, { x: hero.pos.x, y: hero.pos.y, z: hero.pos.z }); };
  Object.assign(SEEN, on(0, -1e4)); t.scene('prayers');
  return {
    tick(dt) {
      const p = hero.pos, up = p.y > C.y - 0.3 && Math.abs(p.x - C.x) < HX && Math.abs(p.z - C.z) < HZ; rest -= dt; if (!up && Math.hypot(p.x - KEEPER.x, p.z - KEEPER.z) < 7) t.cue('walking-past-the-queue');
      const loud = up && hero.grounded && TALKS.some((f) => over(p, f)) && Math.hypot(hero.vel.x, hero.vel.z) > 0.6; if (loud && !was && rest <= 0) { rest = 1.6; heard++; o.game.sound('plank', p); o.game.sound('hit_metal', p); t.scene('noise'); if (heard === 1) t.cue('first-noise'); if (heard === 2) for (const who of SEVEN) if (t.cast.has(who)) t.cast.get(who).looks = () => hero.pos; if (heard === 3) over_('heard'); } was = loud;
    },
    offers: () => (hero.pos.y > C.y - 0.3 ? [look] : []), to: () => rises(hero.pos) ?? { ...CHOI, sees: true },
  };
}
/** One of the last two leaves the fight to his friend and goes from corner to corner with a knife, until somebody has hit him twice */
const cutter = (it: () => Things, cut: (i: number) => void): OwnKind['mind'] => (f, b) => {
  const m: Mind = OWN.cleaver.mind(f, b), fights = m.fight?.bind(m), corner = (i: number): Vec => on(i === 0 || i === 3 ? HX - 1 : 1 - HX, i < 2 ? 1 - HZ : HZ - 1); let busy = 0;
  m.fight = () => { const n = it().cut; if (n > 3 || f.hp < f.maxHp * 0.6) return fights?.() ?? false; const to = corner(n), w = way(to, f.pos); if (w.d > 0.7) { busy = 0; b.face(to, 8); if (!b.go(to, 2.4)) it().cut++; return true; } b.face(on(Math.sign(to.x - C.x) * HX, Math.sign(to.z - C.z) * HZ), 8); if ((busy += 1 / 60) > 4.5) { busy = 0; cut(n); } return true; };
  return m;
};
/** He walks past whoever is not in his way, to Choi, and pulls at the box in his arms. He fights who stands between them, and for a while who has struck him */
const wants = (pulls: () => void): OwnKind['mind'] => (f, b) => {
  const m: Mind = OWN.dashsword.mind(f, b), fights = m.fight?.bind(m), struck = m.struck?.bind(m), BY = on(4.05, 1.35); let angry = 0, pull = 0;
  m.struck = (blow, blocked) => { angry = 4.5; struck?.(blow, blocked); };
  m.fight = () => {
    angry -= 1 / 60; const h = f.fight.hero.pos, left = way(BY, f.pos).d; if (angry > 0 || (way(BY, h).d < left + 0.4 && way(h, f.pos).d < 4.5 && h.y > C.y - 1)) { pull = 0; return fights?.() ?? false; }
    if (left > 0.7) { b.face(BY, 6); b.go(BY, 1.7); return true; } b.face(CHOI, 8); if ((pull += 1 / 60) > 1.3) { pull = 0; pulls(); } return true;
  };
  return m;
};
function fight(t: Tools): Act {
  const { o } = t, { fight: f, game } = o, it = things.get(t)!, quiet = o.visit.quests.chose(ID, 'noise') !== 'heard'; let clock = 0, over = 0, told = false; it.cut = 0;
  const cut = (i: number): void => { it.cut = i + 1; game.sound('line-tight', on(0, 0)); game.cam.kick(0, 0.02); t.cue('a-corner-is-cut'); };
  const kinds: readonly OwnKind[] = [OWN.cleaver, OWN.hookman, OWN.cleaver, OWN.cleaver, OWN.cleaver, { ...OWN.cleaver, mind: cutter(() => it, cut) }, { ...OWN.dashsword, hp: 1.7, mind: wants(() => { game.sound('hit_metal', CHOI); it.pulled = 1; }) }];
  const band = new Band(t, {
    foes: 'good-coat-seven', den: ID, groups: [2, 2, 2, 1], near: 14, turns: true, out: (h) => h.y < C.y - 2,
    sends(i, as) { const p = i === 6 ? on(-4.2, 0.2, 0.1) : on(i % 2 ? HX - 1.1 : 1.1 - HX, i % 2 ? -HZ + 0.9 : HZ - 0.9, 1.6); const foe = f.spawn('cleaver_boy', shownLevel(t.quest), p, { own: { ...kinds[i], name: i === 6 ? 'Good coat' : 'Good coat’s man' }, facing: i % 2 ? -PI / 2 : PI / 2, ...as, nav: it.nav ?? undefined }), body = it.men[i]?.takes(foe); if (body) game.wears(foe, { group: body.body.group, draw: (dt, him) => body.draw(dt, him, '') }); return foe; },
  });
  t.scene(quiet && !band.fallen.length ? 'good-coat' : 'corner');
  return {
    tick(dt) {
      clock += dt; it.nav ??= floorRound(f.phys, on(0, 0), HX);
      // (first the talk with the man below; he takes his coat off, and then they come)
      if (!told) { if (quiet && !band.fallen.length) { t.cue('the-queue-opens'); if (clock > 9) t.cue('the-funnel'); if (clock > 11.5) t.cue('coat-folded'); if (clock < 13.5 && !(t.quiet && clock > 12)) return; } told = true; t.scene('corner'); t.cast.hide(...SEVEN.filter((w) => t.cast.has(w))); }
      if (!it.nav) return; band.tick();
      // (through a hole, or over the edge: he stays down there)
      for (const m of band.men) if (m?.alive && !m.yielded && m.pos.y < C.y - 1.6) quits(m);
      over = band.left.length ? 0 : over + dt; if (over > 1.4) t.done();
    },
    /* (whoever fell off finds the way up again: the arrow lay straight through the square's opening, and he fell into the market) */ to: () => rises(game.hero.pos) ?? { ...(band.to ?? on(0, 0)), sees: true }, count: () => band.count, end: () => band.end(), offers: () => [],
  };
}
/** Thirty keys come down on the queue; then the two of them go down as well: over the edge on a wire, and he has said it himself */
function down(t: Tools): Act { let said = false; return { offers: () => [], tick() { if (!said) said = t.talks(`${ID}/down`, () => t.done()); } }; }

const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), W = new THREE.Quaternion();
/** a bone turned so that the next one lies level before him, that way */
function lays(bone: THREE.Object3D, next: THREE.Object3D, yaw: number): void {
  bone.updateWorldMatrix(true, true); bone.getWorldPosition(A); next.getWorldPosition(B).sub(A).normalize(); Q.setFromUnitVectors(B, A.set(Math.sin(yaw), -0.06, Math.cos(yaw)).normalize());
  bone.parent!.getWorldQuaternion(W); bone.quaternion.premultiply(W).premultiply(Q).premultiply(W.invert()); bone.updateMatrixWorld(true);
}
/** once a picture, when all bodies stand: his bad leg straight out before him, the corners that are cut hang down, the keys fall on the queue */
function each(t: Tools, dt: number): void {
  const it = things.get(t)!, { cast, o: { game, visit } } = t; if (cast.has('choi')) { const { body: { bones, rig: { id } }, facing } = cast.get('choi'); lays(bones[id.thighL], bones[id.shinL], facing + 0.12); lays(bones[id.shinL], bones[id.footL], facing + 0.12); }
  for (const [i, q] of it.quarters.entries()) q.rotation.set(i < it.cut ? (i < 2 ? -0.07 : 0.07) : 0, 0, i < it.cut ? (i === 0 || i === 3 ? -0.05 : 0.05) : 0);
  if (it.rain >= 0) { it.rain += dt; for (const [i, k] of it.keys.entries()) { const s = it.rain - 0.3 - i * 0.16, y = C.y - 4.9 * s * s; k.visible = s > 0 && y > G; k.position.set(C.x + Math.sin(i * 2.4) * 3.4, y, C.z + Math.cos(i * 1.7) * 2.4); k.rotation.set(s * 7 + i, s * 3, i); } } else for (const k of it.keys) k.visible = false;
  if (visit.quests.step(ID)?.id === 'keeper' && game.hero.pos.y < G + 1) t.cue('the-net-from-below');
}
/** The seven are made while the queue stands there already, and only for somebody who hasn't beaten them yet: whoever is ready joins it at the back */
async function seven(t: Tools): Promise<void> {
  const it = things.get(t)!, { cast, props, o } = t, { quests } = o.visit, gone = (): boolean => things.get(t) !== it; if (quests.past(ID, 'fight') || quests.done(ID) || quests.late(ID)) return;
  try {
    for (const [i, [who]] of BACK.entries()) { if (gone() || quests.past(ID, 'climb')) break; await cast.makes(who, MEN[i], (g) => props.makes(g)); if (gone()) return cast.stop(); waiting(t, quests.on(ID) ? quests.step(ID)?.id ?? null : null); }
    for (const role of [...MEN, COAT]) { if (gone()) return; const b = new FoeBody({ kind: OWN.cleaver, id: 0, struck: null } as unknown as Foe, 'npc', role, await partsOf(role)); (o.game.light as { edge?: { on(x: THREE.Object3D): void } }).edge?.on(b.body.group); await props.fighter(b.body.group); it.men.push(b); }
  } catch (e) { console.warn('the seven come in plain clothes:', e); }
}
/** his six at the back of the queue, until they go up */
function waiting(t: Tools, step: string | null): void {
  const { cast, o: { visit: { quests } } } = t; if (!(step === null ? quests.open(t.quest) : step === 'queue' || step === 'climb' || step === 'choi' || (step === 'fight' && quests.chose(ID, 'noise') !== 'heard'))) return;
  for (const [who, dx, dz, turn, bears] of BACK) if (cast.made(who)) { const m = cast.put(who, { x: KEEPER.x + dx, y: KEEPER.y, z: KEEPER.z + dz, facing: turn }); m.looks = null; m.bears = bears; }
}
const LANE: readonly Vec[] = [ASKS, { x: -9, y: ASKS.y, z: 132 }, { x: -8.6, y: ASKS.y, z: 147.8 }], /** and on, over the cages to Choi */ UP: readonly Vec[] = [...LANE, ...CAGES, IN, CHOI];
export const story: Story = {
  quest: ID, giver: 'keeper-yee', roles: ROLES,
  places: { 'net-temple': KEEPER, 'temple-net': SEEN },
  stands: { [`${ID}/queue`]: { at: ASKS, facing: 0 }, [`${ID}/keeper`]: { at: ASKS, facing: 0 }, [`${ID}/choi`]: { at: on(4, 1.45), facing: PI }, [`${ID}/quiet`]: { at: on(4, 1.45), facing: PI }, [`${ID}/down`]: { at: { x: -2.6, y: G + 0.05, z: 127 }, facing: 0.35 } },
  follows: ['choi', 'choi-after', 'thief'], acts: { climb, fight, down }, /* (round the temple by its west side, to the lane behind it) */ ways: { climb: LANE, fight: LANE, choi: UP, 'choi-after': UP, thief: UP },
  begin(t) {
    const { props } = t; things.set(t, {
      quarters: ([[1, -1], [-1, -1], [-1, 1], [1, 1]] as const).map(([a, b]) => props.add((s) => quarter(s, a, b), C)), litter: props.add(litter, C), lair: props.add(lair, C), box: props.add(box), funnel: props.add(funnel), cages: props.add((s) => { for (const [i, c] of CAGES.entries()) s.at([c.x, c.y, c.z], 0, () => cage(s, i)); }),
      lanterns: props.add((s) => { for (let i = 0; i < 9; i++) s.at([-HX + 0.6 + i * 1.1, -0.02, (i % 3 - 1) * 2.6], 0, () => lantern(s)); }, C), keys: Array.from({ length: 14 }, () => props.add(key)), coat: props.add((s) => { cloth(s, (u, v) => [(u - 0.5) * 0.56, -v * 1.05, 0.06 + Math.sin(u * PI) * 0.07 + Math.sin(u * 14) * 0.012], 14, 14, dyed([0.055, 0.05, 0.06]), { wide: 0.56, tall: 1.05 }); s.tube([[0, 0.02, 0], [0, 0.02, 0.08]], 0.008, STEEL, 5); }),
      stool: props.add((s) => stool(s)), splint: props.add((s) => { s.tube([[0, 0, 0], [0, -0.62, 0]], 0.014, PLANK, 6, true); for (const y of [-0.1, -0.3, -0.5]) s.tube([[-0.05, y, 0.03], [0.05, y, 0.03]], 0.022, PALE, 6, true); }), solid: null, nav: null, cut: 0, men: [], pulled: 0, rain: -1, extra: { draw: (dt) => each(t, dt), stop() {} },
    }); t.o.game.extras.add(things.get(t)!.extra); void seven(t);
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o, props } = t, { quests, streets } = o.visit, looks = streets.at('net-temple'), waits = quests.open(t.quest) || quests.on(ID), done = quests.done(ID), up = done && looks.includes('net-mended'), locks = done && looks.includes('choi-fits-locks'), late = quests.late(ID);
    for (const g of [it.lair, it.box, it.funnel, it.lanterns, it.coat, it.stool, it.splint, ...it.keys]) g.visible = false; for (const who of [...Object.keys(ROLES), ...SEVEN]) if (cast.has(who)) cast.hide(who); hangs(t, (waits && step !== 'down') || up); it.lanterns.visible = up; if (step !== 'fight') it.cut = 0;
    if (!waits && !done && !late) return; const sky = { x: C.x, y: C.y - 1, z: 141 };
    const keeper = cast.put('keeper-yee', { ...KEEPER, facing: PI }); keeper.bears = step === 'keeper' || done ? 'before' : 'folded';
    // the queue, to the west, faces turned up: until somebody has said who the goddess is
    if (waits && step !== 'down') for (const [i, who] of QUEUE.entries()) { const s = cast.put(who, { x: KEEPER.x - 1.3 - i * 1.05, y: KEEPER.y, z: KEEPER.z + 0.35 + (i % 2) * 0.25, facing: 0.5 + i * 0.1 }); s.looks = () => sky; s.bears = 'before'; }
    if (step === null && waits || step === 'queue' || step === 'climb' || step === 'choi' || step === 'fight') { const s = cast.put('good-coat', { x: KEEPER.x - 6, y: KEEPER.y, z: KEEPER.z + 0.7, facing: 0.7 }); s.looks = () => sky; s.bears = 'behind'; } waiting(t, step);
    // Choi, up there; then below, on a stool with his leg out
    const leg = (who: string): void => { const b = cast.get(who).body; b.bones[b.rig.id.shinL].add(it.splint); it.splint.visible = true; it.splint.position.set(0.055, 0.2, 0.02); };
    if ((waits && step !== 'down') || up) { cast.put('choi', { x: CHOI.x + 0.15, y: C.y + 0.06, z: CHOI.z - 0.15, facing: up ? PI : 0.15, sits: 0.12 }); leg('choi'); it.lair.visible = true; it.box.visible = waits && step !== 'thief' && step !== 'keeper'; const b = on(3.62, 0.45, 0.05); props.group.add(it.box); it.box.position.set(b.x, b.y, b.z); it.box.rotation.y = 0.5; it.funnel.visible = true; const q = on(3.7, -0.35, 0.09); it.funnel.position.set(q.x, q.y, q.z); it.funnel.rotation.y = 1.9; }
    if (step === 'down' || locks) { cast.put('choi', { x: -1.7, y: KEEPER.y, z: 128.6, facing: PI + 0.5, sits: 0.42 }); leg('choi'); it.stool.visible = true; it.stool.position.set(-1.7, KEEPER.y, 128.6); it.stool.rotation.y = 0.5; }
    if (step === 'down') { cast.put('temple-old-woman', { x: -2.95, y: KEEPER.y, z: 128.1, facing: 1.4 }); for (const [i, who] of (['temple-young-man', 'queue-1', 'queue-2'] as const).entries()) cast.put(who, { x: -0.3 + i * 0.9, y: KEEPER.y, z: 129.6 - i * 0.7, facing: PI + 1.1 }); }
    if (step === 'keeper' || up) { it.coat.visible = true; it.coat.position.set(KEEPER.x - 0.9, G + 1.75, KEEPER.z + 0.9); }
    if (late) { it.box.visible = true; props.group.add(it.box); it.box.position.set(KEEPER.x + 0.6, KEEPER.y, KEEPER.z + 0.1); it.box.rotation.y = PI; }
    it.rain = step === 'thief' || step === 'choi-after' ? Math.max(0, it.rain) : -1; if (step === 'keeper') t.scene('net-stays');
  },
  after: () => ({ offers: () => [] }),
  end(t) { /* (he may leave before it is all there) */ const it = things.get(t); if (!it) return; t.o.game.extras.delete(it.extra); things.delete(t); if (it.solid) { t.o.fight.phys.world.removeRigidBody(it.solid); it.solid = null; } },
};
