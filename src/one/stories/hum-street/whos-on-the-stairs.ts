// Who's on the Stairs. Auntie Kiu is blind and mends umbrellas, and a dead man comes home past her door. He sits down there and listens: under the cloth only
// shoes go by. Then he goes up five floors in the dark. A button on each landing gives ten seconds of light, and whoever is above stops for as long as it is lit.
import * as THREE from 'three/webgpu';
import type { Extra, Lens } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { type BoxCol, turn } from '../../../core/physics';
import type { Outfit, RGB } from '../../../hero/garments';
import type { HeroState } from '../../../hero/state';
import { plate } from '../../../look/doors/doors';
import type { Paint, Shape, V3 } from '../../../look/parts/shape';
import { BRASS, cloth, dyed, INOX, p, PALE, PLANK, plain, RED_WOOD, turned, WOOD } from '../../../look/things/make';
import { Sounds } from '../../../side/sounds';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { chair, stool } from '../../../zone/stories/things';
import games from '../../../../story/games.json';
import lines from '../../../../story/lines/whos-on-the-stairs.json';
import { shot } from '../../standing';

const PI = Math.PI, ID = 'whos-on-the-stairs', G = 215.08;
/** what the notice says: nobody says it aloud, so it stands on the screen */ const SIGN = lines.scenes[0].lines[0].text!;
/** at her shop: she behind her bench, he before it, his seat beside the house door, and that door (the middle of its sill) */
const KIU: Vec = { x: 78.55, y: G + 0.1, z: -168.8 }, ASKS: Vec = { x: 77, y: G + 0.1, z: -168.7 }, SEAT: Vec = { x: 76.42, y: G, z: -166.76 }, DOOR: Vec = { x: 76.5, y: G, z: -165.8 };
const TO_ROCK = PI / 2, TO_DROP = -PI / 2;

// ---------------------------------------------------------------- who
const INK: RGB = [0.028, 0.03, 0.036];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], shoe: RGB, more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: shoe, top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Readonly<Record<string, Role>> = {
  kiu: { seed: 7012, params: { sex: 1, age: 71, height: 1.54, build: -0.2, muscle: 0, skin: 0.45, headScale: 1.04, face: { jawWidth: -0.4, fat: 0, brow: -0.5, browTilt: -0.2, eyeSize: -0.2, lips: 0, chin: -0.2, cheek: -0.2 } }, outfit: wears([0.05, 0.075, 0.09], 0.6, 1.5, { col: [0.42, 0.41, 0.39], style: 'bun' }, [0.02, 0.017, 0.015], { coat: { col: [0.05, 0.075, 0.09], trim: [0.12, 0.13, 0.12], hem: 0.6, flare: 0.05, sleeve: 1.5, sash: null, belt: [0.09, 0.07, 0.045] } }) },
  wah: { seed: 7033, params: { sex: 0, age: 63, height: 1.58, build: -0.4, muscle: -0.3, skin: 0.44, headScale: 1.03, face: { cheek: -0.3, jawWidth: -0.3, fat: -0.2, brow: -0.2, noseLen: 0.2, eyeSize: 0.3 } }, outfit: wears([0.03, 0.036, 0.045], 0.55, 1.85, { col: [0.3, 0.29, 0.28], style: 'short' }, [0.1, 0.045, 0.02], { cap: { col: [0.035, 0.04, 0.05], band: [0.12, 0.09, 0.03] } }) },
  'man-with-a-list': { seed: 7054, params: { sex: 0, age: 44, height: 1.74, build: 0, skin: 0.38 }, outfit: wears([0.13, 0.13, 0.135], 0.95, 1.9, { col: [0.02, 0.018, 0.017], style: 'short', cut: 'parted' }, [0.02, 0.017, 0.015]) },
};

// ---------------------------------------------------------------- the well: closed on all sides, inside the rock behind her shop
/** The well is drawn in metres of its own; in the city it lies so much further into the rock (WELL in the district's card) */ const DEEP = 2.1;
/** its inside; the landings with doors lie at +z, the turns at -z; between the two flights it is open from top to bottom */
const X0 = 80.35, X1 = 83.85, Z0 = -170.65, Z1 = -163.75, LAND = -165.75, TURN = -168.65, A1 = 81.85, B0 = 82.35, UP = 2.5, Y0 = 211.15, TOP = 5, N = 7, RISE = UP / 2 / N, TREAD = (LAND - TURN) / N;
const floorAt = (n: number): number => Y0 + n * UP, level = (y: number): number => Math.max(0, Math.min(TOP, Math.round((y - Y0) / UP)));
/** the button on each landing's outer wall; the one on the eighth floor is dead */ const button = (n: number): Vec => ({ x: DEEP + X1 - 0.02, y: floorAt(n) + 1.2, z: -164.55 }), DEAD = 4;
const IN: Vec = { x: DEEP + 81.6, y: Y0 + 0.03, z: -164.7 }, OUT: Vec = { x: DEEP + 80.95, y: Y0, z: -164 };
/** the third stair from the top, where he always stops */ const THIRD: Vec = { x: DEEP + 83.15, y: floorAt(TOP) - 3 * RISE, z: LAND - 2.5 * TREAD };
const OIL = p('plaster-teal', [0.62, 0.9, 0.76], { grime: 0.9, wet: 0.35 }), LIME = p('plaster-mossy', [0.95, 0.9, 0.74], { grime: 0.8 }), SLAB = p('concrete-stained', [0.7, 0.68, 0.64], { grime: 0.8, wet: 0.3 }), IRON = p('metal-flaking', [0.4, 0.36, 0.32], { grime: 0.8 }), DARK = plain([0.006, 0.006, 0.007]);
const inside = (h: Vec): boolean => h.x > DEEP + X0 - 0.3 && h.x < DEEP + X1 + 0.3 && h.z > Z0 - 0.3 && h.z < Z1 + 0.3 && h.y > Y0 - 1;

/** every box of the stair, for his feet and for the eye: what it is, and from where to where */
type Box = readonly [paint: 'slab' | 'step' | 'wall' | 'gap', x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];
const boxes = (): Box[] => {
  const all: Box[] = [['slab', X0, X1, Y0 - 0.2, Y0, Z0, Z1], ['slab', X0, X1, floorAt(TOP) + 2.4, floorAt(TOP) + 2.55, Z0, Z1]], high = floorAt(TOP) + 2.5;
  all.push(['wall', X0 - 0.15, X0, Y0 - 0.2, high, Z0 - 0.15, Z1 + 0.15], ['wall', X1, X1 + 0.15, Y0 - 0.2, high, Z0 - 0.15, Z1 + 0.15], ['wall', X0, X1, Y0 - 0.2, high, Z0 - 0.15, Z0], ['gap', A1 + 0.02, B0 - 0.02, Y0, high, TURN, LAND]);
  for (let n = 0; n <= TOP; n++) {
    const y = floorAt(n); if (n) all.push(['slab', X0, X1, y - 0.16, y, LAND, Z1]);
    // (the fifth floor's left door stands ajar: the wall has a hole there)
    if (n === 1) all.push(['wall', X0, 80.62, y, y + UP, Z1, Z1 + 0.15], ['wall', 81.5, X1, y, y + UP, Z1, Z1 + 0.15], ['wall', 80.62, 81.5, y + 2, y + UP, Z1, Z1 + 0.15]); else all.push(['wall', X0, X1, y, y + UP, Z1, Z1 + 0.15]);
    if (n === TOP) break; const half = y + UP / 2; all.push(['slab', X0, X1, half - 0.16, half, Z0, TURN]);
    for (let i = 0; i < N - 1; i++) { all.push(['step', X0, A1, y + (i + 1) * RISE - 0.3, y + (i + 1) * RISE, LAND - (i + 1) * TREAD, LAND - i * TREAD], ['step', B0, X1, half + (i + 1) * RISE - 0.3, half + (i + 1) * RISE, TURN + i * TREAD, TURN + (i + 1) * TREAD]); }
    all.push(['step', X0, A1, half - 0.3, half, TURN, LAND - (N - 1) * TREAD], ['step', B0, X1, y + UP - 0.3, y + UP, TURN + (N - 1) * TREAD, LAND]);
  }
  return all;
};
/** (under his feet each flight is one slope: the next floor is too low over it for a step up) */
const slopes = (): BoxCol[] => Array.from({ length: TOP * 2 }, (_, i) => { const b = i % 2, a = Math.atan2(UP / 2, LAND - TURN), y = Y0 + (i * UP) / 2; return { x: DEEP + (b ? (B0 + X1) / 2 : (X0 + A1) / 2), y: y + UP / 4 + 0.06 - 0.1 / Math.cos(a), z: (LAND + TURN) / 2, hx: b ? (X1 - B0) / 2 : (A1 - X0) / 2, hy: 0.1, hz: (LAND - TURN) / 2 / Math.cos(a), rot: turn('x', b ? -a : a) }; });
const solids = (): BoxCol[] => [...slopes(), ...boxes().filter(([what]) => what !== 'step').map(([, x0, x1, y0, y1, z0, z1]) => ({ x: DEEP + (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 }) as BoxCol),
  // (into the fifth floor's room one looks, and does not go; and the top landing ends at a rail, for no flight goes on from there)
  { x: DEEP + 81.06, y: floorAt(1) + 1, z: Z1 + 0.1, hx: 0.45, hy: 1, hz: 0.05 } as BoxCol, { x: DEEP + (X0 + A1) / 2, y: floorAt(TOP) + 0.5, z: LAND, hx: (A1 - X0) / 2, hy: 0.5, hz: 0.03 } as BoxCol];
/** the house as it was built, without anybody's things */
function well(s: Shape): void {
  for (const [what, x0, x1, y0, y1, z0, z1] of boxes()) {
    if (what === 'gap') continue; if (what !== 'wall') { s.box([x0, y0, z0], [x1, y1, z1], SLAB, { bevel: what === 'step' ? 0.012 : 0 }); if (what === 'step') s.box([x0 + 0.05, y1, z0 + (z1 - z0) * (x0 === X0 ? 0.86 : 0.02)], [x1 - 0.05, y1 + 0.004, z0 + (z1 - z0) * (x0 === X0 ? 0.98 : 0.14)], IRON); continue; }
    s.box([x0, y0, z0], [x1, y1, z1], LIME);
  }
  // oil paint up to the shoulder, along every landing, turn and flight, with a dark line on it
  for (let n = 0; n <= TOP; n++) {
    const y = floorAt(n), q = 0.012; for (const [x0, x1] of n === 1 ? [[X0, 80.62], [81.5, X1]] : [[X0, X1]]) { s.box([x0, y, Z1 - q], [x1, y + 1.25, Z1], OIL); s.box([x0, y + 1.25, Z1 - q * 1.3], [x1, y + 1.28, Z1], DARK); }
    for (const [x, e] of [[X0, q], [X1 - q, q]] as const) { s.box([x, y, LAND], [x + e, y + 1.25, Z1], OIL); s.box([x, y + 1.25, LAND], [x + e, y + 1.28, Z1], DARK); } if (n === TOP) break;
    const half = y + UP / 2; s.box([X0, half, Z0], [X1, half + 1.25, Z0 + q], OIL); s.box([X0, half + 1.25, Z0], [X1, half + 1.28, Z0 + q * 1.3], DARK); for (const [x, e] of [[X0, q], [X1 - q, q]] as const) s.box([x, half, Z0], [x + e, half + 1.25, TURN], OIL);
    for (let i = 0; i < N; i++) { const a = y + (i + 1) * RISE, b = half + (i + 1) * RISE; s.box([X0, a, LAND - (i + 1) * TREAD], [X0 + q, a + 1.25, LAND - i * TREAD], OIL); s.box([X1 - q, b, TURN + i * TREAD], [X1, b + 1.25, TURN + (i + 1) * TREAD], OIL); }
    // the rails beside the open middle
    for (const [x, from, to, z0, z1] of [[A1 - 0.03, y, half, LAND, TURN], [B0 + 0.03, half, y + UP, TURN, LAND]] as const) {
      s.tube([[x, from + 0.98, z0], [x, to + 0.98, z1]], 0.026, WOOD, 8); for (let i = 0; i <= N; i++) { const k = i / N; s.tube([[x, from + (to - from) * k, z0 + (z1 - z0) * k], [x, from + (to - from) * k + 0.98, z0 + (z1 - z0) * k]], 0.01, IRON, 5); }
    }
    for (const z of [TURN, LAND]) s.tube([[A1 - 0.03, (z === TURN ? half : y) + 0.98, z], [B0 + 0.03, (z === TURN ? half : y) + 0.98, z]], 0.026, WOOD, 8);
  }
  s.tube([[X0, floorAt(TOP) + 0.98, LAND], [A1, floorAt(TOP) + 0.98, LAND]], 0.026, WOOD, 8); for (let i = 0; i < 10; i++) s.tube([[X0 + 0.08 + i * 0.16, floorAt(TOP), LAND], [X0 + 0.08 + i * 0.16, floorAt(TOP) + 0.98, LAND]], 0.01, IRON, 5);
  // two doors to a floor with their numbers, a meter between them, pipes, and the plate that says which floor it is
  for (let n = 0; n <= TOP; n++) {
    const y = floorAt(n); for (const [i, x] of [81.06, 83].entries()) {
      const open = n === 1 && i === 0; for (const e of [-0.44, 0.4]) s.box([x + e, y, Z1 - 0.05], [x + e + 0.04, y + 2.02, Z1], RED_WOOD, { bevel: 0.006 }); s.box([x - 0.44, y + 1.98, Z1 - 0.05], [x + 0.44, y + 2.03, Z1], RED_WOOD, { bevel: 0.006 });
      const leaf = (): void => { s.box([0, 0.01, -0.035], [0.8, 1.98, 0], n % 2 ? RED_WOOD : p('metal-green', [0.5, 0.6, 0.55], { grime: 0.8 }), { bevel: 0.008 }); for (const h of [0.2, 1.08]) s.box([0.12, h, -0.047], [0.68, h + 0.7, -0.03], n % 2 ? RED_WOOD : p('metal-green', [0.42, 0.52, 0.47], { grime: 0.8 }), { bevel: 0.01 }); turned(s, [0.72, 1.02, -0.06], [[0, 0], [0.028, 0.01], [0.028, 0.04], [0, 0.05]], BRASS, 8); };
      s.at([x - 0.4, y, Z1 - 0.004], open ? -62 : 0, leaf); if (!open) s.at([x, y + 1.62, Z1 - 0.036], 180, () => plate(s, (n + 4) * 10 + i + 1, 0, 0, 0));
    }
    s.box([81.86, y + 1.35, Z1 - 0.09], [82.14, y + 1.72, Z1], INOX, { bevel: 0.01 }); s.tube([[82, y + 1.72, Z1 - 0.05], [82, y + UP - 0.16, Z1 - 0.05]], 0.012, IRON, 5); s.at([X1 - 0.014, y + 1.75, -165.2], -90, () => plate(s, n + 4, 0, 0, 0, OIL, plain([0.55, 0.52, 0.42])));
    // the button's plate, and the lamp's cord
    const b = { ...button(n), x: X1 - 0.02 }; s.box([b.x - 0.012, b.y - 0.07, b.z - 0.05], [b.x + 0.02, b.y + 0.07, b.z + 0.05], DARK, { bevel: 0.004 }); if (n === DEAD) s.box([b.x - 0.024, b.y - 0.02, b.z - 0.02], [b.x - 0.01, b.y + 0.02, b.z + 0.02], plain([0.06, 0.05, 0.04]), { bevel: 0.004 }); s.tube([[82.1, y + 2.3, -164.8], [82.1, y + 2.16, -164.8]], 0.006, DARK, 4);
  }
  for (const x of [X0 + 0.07, X0 + 0.16]) s.tube([[x, Y0, Z0 + 0.07], [x, floorAt(TOP) + 2.4, Z0 + 0.07]], 0.03, IRON, 6);
}
/** what they have left behind on the way up */
function left(s: Shape): void {
  const dust = plain([0.32, 0.3, 0.27]), china = plain([0.62, 0.62, 0.58], { wet: 0.6 });
  // the fifth: five bowls laid for supper, a lamp and a radio, and dust in the bowls
  { const y = floorAt(1), z = Z1 + 0.15; for (const [a, b] of [[[80, y - 0.1, z], [82.2, y, z + 1.6]], [[80, y + 2.2, z], [82.2, y + 2.3, z + 1.6]], [[80, y, z + 1.5], [82.2, y + 2.2, z + 1.6]], [[79.95, y, z], [80.05, y + 2.2, z + 1.6]], [[82.1, y, z], [82.2, y + 2.2, z + 1.6]]] as const) s.box([...a], [...b], LIME);
    s.box([80.5, y + 0.68, z + 0.4], [81.7, y + 0.72, z + 1.2], RED_WOOD, { bevel: 0.01 }); for (const x of [80.56, 81.6]) for (const q of [z + 0.46, z + 1.1]) s.box([x, y, q], [x + 0.05, y + 0.68, q + 0.05], RED_WOOD); s.at([81.1, y, z + 1.32], 180, () => chair(s)); s.at([80.72, y, z + 0.18], 0, () => stool(s));
    for (const [x, q] of [[80.7, z + 0.52], [81.05, z + 0.5], [81.42, z + 0.55], [80.8, z + 0.98], [81.3, z + 1]]) { turned(s, [x, y + 0.72, q], [[0.03, 0], [0.035, 0.012], [0.062, 0.05], [0.058, 0.05], [0.032, 0.018], [0, 0.018]], china, 14); turned(s, [x, y + 0.745, q], [[0.045, 0], [0, 0.002]], dust, 12); s.tube([[x + 0.08, y + 0.725, q - 0.09], [x + 0.085, y + 0.725, q + 0.1]], 0.004, WOOD, 4); }
    s.box([80.12, y + 1.05, z + 0.9], [80.36, y + 1.08, z + 1.4], PLANK); s.box([80.14, y + 1.08, z + 1], [80.3, y + 1.24, z + 1.28], WOOD, { bevel: 0.01 }); s.box([80.3, y + 1.11, z + 1.03], [80.306, y + 1.21, z + 1.16], plain([1, 0.62, 0.25], { glow: 0.35 })); turned(s, [81.1, y + 1.62, z + 0.8], [[0.13, 0], [0.05, 0.1], [0.02, 0.12]], plain([1, 0.66, 0.32], { glow: 0.9 }), 14); s.tube([[81.1, y + 1.74, z + 0.8], [81.1, y + 2.2, z + 0.8]], 0.005, DARK, 4); }
  // the sixth: a child's desk, and sums in an old man's careful writing
  { const y = floorAt(2); s.box([80.42, y + 0.5, -165.35], [80.9, y + 0.53, -164.5], WOOD, { bevel: 0.008 }); for (const x of [80.45, 80.83]) for (const z of [-165.32, -164.57]) s.box([x, y, z], [x + 0.04, y + 0.5, z + 0.04], WOOD); s.at([81.08, y, -164.92], -90, () => s.at([0, 0, 0], 0, () => stool(s)));
    s.at([80.67, y + 0.533, -164.95], 90, () => { s.box([-0.2, 0, -0.14], [0.2, 0.008, 0.14], dyed([0.05, 0.08, 0.16]), { bevel: 0.002 }); for (const x of [-0.098, 0.098]) s.box([x - 0.092, 0.008, -0.13], [x + 0.092, 0.013, 0.13], PALE); }); const ink = plain([0.02, 0.03, 0.1]); for (let i = 0; i < 2; i++) for (let r = 0; r < 8; r++) for (let k = 0; k < 4; k++) { const z = -164.95 + (i ? 1 : -1) * 0.098 - 0.06 + k * 0.035, x = 80.565 + r * 0.03; s.box([x, y + 0.546, z], [x + 0.014 - (k === 2 ? 0.01 : 0), y + 0.5475, z + 0.016], ink); }
    s.tube([[80.72, y + 0.555, -164.66], [80.84, y + 0.555, -164.6]], 0.005, plain([0.5, 0.3, 0.05]), 5); }
  // the seventh and the eighth: the same six shirts
  for (const n of [3, 4]) { const y = floorAt(n) + UP / 2 - UP * (n === 4 ? 0 : 0) + 1.95, z = Z0 + 0.45; if (n === TOP) continue; s.tube([[X0, y, z], [(X0 + X1) / 2, y - 0.05, z], [X1, y, z]], 0.006, IRON, 5); const hues: RGB[] = [[0.3, 0.3, 0.28], [0.12, 0.16, 0.22], [0.26, 0.22, 0.13], [0.3, 0.29, 0.27], [0.2, 0.07, 0.05], [0.1, 0.16, 0.13]];
    for (const [i, hue] of hues.entries()) { const x = X0 + 0.36 + i * 0.55; cloth(s, (u, v) => [x + (u - 0.5) * (0.36 + 0.02 * Math.sin(v * 3)), y - 0.03 - v * 0.6, z + Math.sin(u * 11 + i) * 0.018 * v], 10, 10, dyed(hue, { wet: 0.4 }), { wide: 0.36, tall: 0.6 }); for (const e of [-1, 1]) cloth(s, (u, v) => [x + e * (0.17 + u * 0.13 - v * 0.02), y - 0.05 - u * 0.06 - v * 0.3, z + 0.012 + Math.sin(v * 6 + i) * 0.012], 5, 6, dyed(hue, { wet: 0.4 }), { wide: 0.13, tall: 0.3 }); } }
}
/** a pair of shoes at the origin, toes to +z */
interface Shoe { col: RGB; long: number; wide: number; kind: 'slipper' | 'flat' | 'boot' | 'lace' }
const SHOES: Readonly<Record<string, Shoe>> = { 'slippers-quick': { col: [0.34, 0.08, 0.1], long: 0.235, wide: 0.085, kind: 'slipper' }, 'small-shoes-two-at-a-time': { col: [0.05, 0.09, 0.2], long: 0.2, wide: 0.075, kind: 'flat' }, 'work-boots': { col: [0.12, 0.075, 0.04], long: 0.3, wide: 0.11, kind: 'boot' }, 'stops-at-the-third-stair': { col: [0.13, 0.05, 0.02], long: 0.27, wide: 0.095, kind: 'lace' } };
/** a rounded body along z: at each place its half width, its foot and its top */
function last(s: Shape, along: readonly (readonly [z: number, w: number, low: number, high: number])[], paint: Paint, round = 10): void {
  const ring = ([z, w, low, high]: readonly [number, number, number, number]): V3[] => Array.from({ length: round + 1 }, (_, i) => { const a = (i / round) * PI, c = Math.cos(a), h = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.62 * w, low + (high - low) * h ** 0.75, z]; });
  for (let k = 0; k + 1 < along.length; k++) { const p0 = ring(along[k]), p1 = ring(along[k + 1]); for (let i = 0; i < round; i++) s.quad(p1[i], p1[i + 1], p0[i + 1], p0[i], paint); }
}
function shoe(s: Shape, { col, long, wide, kind }: Shoe, side: number, foot: boolean): void {
  const leather = plain(col, { wet: kind === 'lace' ? 0.95 : 0.55 }), w = wide / 2, L = (k: number): number => long * (k - 0.42), sole = plain([0.03, 0.025, 0.02]), heel = kind === 'boot' ? 0.17 : kind === 'flat' ? 0.036 : kind === 'slipper' ? 0.03 : 0.085, instep = kind === 'boot' ? 0.16 : kind === 'slipper' ? 0.07 : 0.088, toe = kind === 'boot' ? 0.085 : 0.056;
  last(s, [[L(0), w * 0.3, 0, 0.02], [L(0.03), w * 0.72, 0, 0.02], [L(0.2), w * 0.8, 0, 0.02], [L(0.45), w * 0.74, 0, 0.02], [L(0.7), w, 0, 0.02], [L(0.88), w * 0.84, 0, 0.02], [L(0.96), w * 0.66, 0, 0.02], [L(1), w * 0.3, 0, 0.02]], sole, 6);
  const front = [[L(0.42), w * 0.72, 0.012, instep], [L(0.56), w * 0.86, 0.012, instep * 0.86], [L(0.7), w * 0.95, 0.012, toe * 1.12], [L(0.84), w * 0.84, 0.012, toe], [L(0.93), w * 0.7, 0.012, toe * 0.92], [L(0.975), w * 0.48, 0.012, toe * 0.74], [L(0.995), w * 0.2, 0.012, 0.03]] as const;
  last(s, kind === 'slipper' ? front : [[L(0.015), w * 0.34, 0.012, heel * 0.9], [L(0.05), w * 0.7, 0.012, heel], [L(0.22), w * 0.78, 0.012, heel], [L(0.36), w * 0.74, 0.012, Math.max(heel, instep * 0.96)], ...front], leather, 12);
  if (kind === 'lace') { s.box([side * w * 0.9 - 0.004, 0.02, L(0.58)], [side * w * 0.9 + 0.004, 0.045, L(0.8)], plain([0.01, 0.008, 0.007]), { bevel: 0.002 }); for (let i = 0; i < 3; i++) s.tube([[-0.02, instep * (0.99 - i * 0.045), L(0.43 + i * 0.05)], [0, instep * (1.03 - i * 0.045), L(0.44 + i * 0.05)], [0.02, instep * (0.99 - i * 0.045), L(0.43 + i * 0.05)]], 0.003, plain([0.02, 0.015, 0.012]), 5); }
  const back = L(0);
  // (every ankle wears the same grey sock, darned in blue)
  if (foot) { const sock = dyed([0.2, 0.2, 0.2]), z = back + long * 0.2; turned(s, [0, 0.03, z], [[0.036, 0], [0.04, 0.03], [0.034, 0.07], [0.036, 0.14], [0.042, 0.3]], sock, 14); s.box([side * 0.026 - 0.012, 0.13, z + 0.014], [side * 0.026 + 0.012, 0.165, z + 0.034], dyed([0.04, 0.09, 0.3]), { bevel: 0.008 }); cloth(s, (u, v) => { const a = u * PI * 2, q = 0.066 + 0.006 * Math.sin(a * 3) + v * 0.004; return [Math.cos(a) * q, 0.6 - v * 0.33 + 0.006 * Math.sin(a * 2), z - 0.01 + Math.sin(a) * q * 1.15]; }, 18, 5, dyed([0.035, 0.037, 0.042]), { wide: 0.4, tall: 0.33 }); }
}
/** nine pairs along the wall, toes in and wet, a tenth space, and prints that lead away from it */
function pairs(s: Shape): void {
  const y = floorAt(TOP), wet = plain([0.012, 0.013, 0.015], { wet: 1 }), all = Object.values(SHOES); for (let i = 0; i < 10; i++) { const x = X0 + 0.24 + i * 0.32, z = Z1 - 0.2; s.box([x - 0.13, y, z - 0.17], [x + 0.13, y + 0.002, z + 0.16], wet); if (i < 9) for (const e of [-1, 1]) s.at([x + e * 0.058, y + 0.002, z], (i * 7) % 5 - 2, () => shoe(s, { ...all[i % 3], col: ([[0.05, 0.05, 0.055], [0.16, 0.05, 0.04], [0.06, 0.09, 0.07], [0.11, 0.07, 0.035]] as RGB[])[i % 4] }, e, false)); }
  for (let i = 0; i < 7; i++) { const x = X1 - 0.5 - i * 0.02 - (i > 3 ? (i - 3) * 0.3 : 0), z = Z1 - 0.62 - Math.min(i, 3) * 0.33, e = i % 2 ? 0.07 : -0.07; s.box([x + e - 0.045, y, z - 0.13], [x + e + 0.045, y + 0.0025, z + 0.1], wet, { bevel: 0.001 }); }
}
/** the cloth in the doorway: it stops at knee height */
const veil = (s: Shape): void => { cloth(s, (u, v) => [Math.sin(u * 17 + v * 2) * 0.022 * (0.3 + v), 2.3 - v * 1.78, (u - 0.5) * 1.12], 26, 14, dyed([0.08, 0.1, 0.13], { grime: 0.5 }), { wide: 1.12, tall: 1.78 }); s.tube([[0, 2.31, -0.58], [0, 2.31, 0.58]], 0.012, BRASS, 6); };
const paper = (s: Shape): void => { s.box([-0.2, -0.28, 0], [0.2, 0.28, 0.004], PALE); s.box([-0.15, 0.17, 0.004], [0.15, 0.22, 0.005], plain([0.3, 0.02, 0.015])); for (let i = 0; i < 7; i++) s.box([-0.15, 0.1 - i * 0.045, 0.004], [0.15 - (i % 3) * 0.05, 0.112 - i * 0.045, 0.005], plain([0.03, 0.03, 0.035])); s.box([0.05, -0.24, 0.004], [0.14, -0.16, 0.005], plain([0.4, 0.03, 0.02])); };

interface Things { well: THREE.Group; left: THREE.Group; pairs: THREE.Group; veil: THREE.Group; feet: Map<string, [THREE.Group, THREE.Group]>; bulbs: THREE.Group[]; glows: THREE.Group[]; notice: THREE.Group; papers: THREE.Group; shoes: THREE.Group; solid: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null; /** s the bulb still burns */ lit: number; /** the caretaker goes down in the dark: only the glow of the buttons on him */ dim: boolean; busy: boolean; own: Sounds | null; stop(): void }
const things = new WeakMap<Tools, Things>(), /** on the house door's leaf, which stands open 8 degrees off the wall; and where one stands to read it */ NOTICE: Vec = { x: 76.65, y: G + 1.72, z: -164.9 }, READS: Vec = { x: 76.1, y: G, z: -164.9 };
/** a sound of the side games, where it is heard */
function hear(t: Tools, name: string, at: Vec, loud = 1): void { const it = things.get(t)!, { game, audio } = t.o; if (!it.own) { const e = audio?.into('sfx'); if (!e) return; it.own = new Sounds(e.ctx, e.to); } it.own.play(name, at, loud, game.camera.position, game.cam.yaw); }

interface Lit { indoors?: number; dark?: { tone: { exposure?: { value: number } } } }
const EXPOSED = new WeakMap<object, number>();
/** how much of the picture's light there is: 1 as always */
function dims(t: Tools, k: number): void { const light = t.o.game.light as unknown as Lit, e = light.dark?.tone.exposure; if (!e) return; if (!EXPOSED.has(e)) EXPOSED.set(e, e.value); e.value = EXPOSED.get(e)! * k; }

/** The bulb is the one lamp that every place has for the flash of his steel. Nobody fights in there; it is set right before the picture is taken, after the fight has put it out */
function lamps(t: Tools): () => void {
  let shown = 1;
  const { scene, hero } = t.o.game, it = (): Things => things.get(t)!, lamp = scene.children.find((o): o is THREE.PointLight => (o as THREE.PointLight).isPointLight === true), was = scene.onBeforeRender, reach = lamp?.distance ?? 0;
  if (!lamp) return () => undefined;
  scene.onBeforeRender = (...a) => { was.apply(scene, a); const { lit, solid } = it(); if (!solid) return; const n = level(hero.pos.y); shown += ((lit > 0 ? 1 : 0.62) - shown) * 0.2; dims(t, shown); lamp.distance = 8; lamp.position.set(DEEP + 82.1, floorAt(n) + 2, -164.8); lamp.intensity = lit > 0 ? 20 : n === 1 ? 0.9 : 0; if (lit <= 0 && n === 1) lamp.position.set(DEEP + 81.1, floorAt(1) + 1.5, Z1 + 0.6); if (lit <= 0 && it().dim) { lamp.position.set(THIRD.x + 0.7, floorAt(TOP) + 1.1, LAND + 0.5); lamp.intensity = 3.2; } };
  return () => { scene.onBeforeRender = was; lamp.distance = reach; };
}
/** into the well, up to that landing, or out of it again to `to`: under the dark */
function moves(t: Tools, n: number | null, to: { at: Vec; facing: number }, then?: () => void): void {
  const it = things.get(t)!, { o } = t, { phys } = o.fight; if (it.busy) return; it.busy = true;
  const work = (): void => {
    const on = n !== null; if (on && !it.solid) it.solid = phys.addStatic(solids()); if (!on && it.solid) { phys.world.removeRigidBody(it.solid); it.solid = null; } it.well.visible = it.left.visible = it.pairs.visible = on; it.lit = on ? 10 : 0; it.dim = false; (o.game.light as unknown as Lit).indoors = on ? 1 : 0;
    dims(t, 1); o.game.put(to); for (const g of it.glows) g.visible = on;
  };
  void (o.covered?.(work) ?? Promise.resolve(work())).finally(() => { it.busy = false; then?.(); });
}

// ---------------------------------------------------------------- sitting by the door
interface Heard { at: number; sound: string; from: number; to: number; steps?: number; every?: number; stops?: { step: number; secs: number }; cue?: string }
/** what she says of each, by the name of its line: over a lens of its own no scene speaks, only one line at a time */ const NAMES: Readonly<Record<string, string>> = { 'slippers-quick': 'lei', 'small-shoes-two-at-a-time': 'boy', 'work-boots': 'father', 'stops-at-the-third-stair': 'third' };
const NIGHT = (games.games['whos-on-the-stairs-listening'].parts[0] as unknown as { sounds: Heard[]; dark: number }), when = (s: Heard, n: number): number => s.at + n * (s.every ?? 0.5) + (s.stops && n >= s.stops.step ? s.stops.secs : 0);
/** he comes level with the cloth, and stands there so long (s) */ const TURNS = 5;
const walked = NIGHT.sounds.filter((s) => s.cue).map((s) => ({ s, end: when(s, (s.steps ?? 1) - 1), last: s.cue === 'stops-at-the-third-stair' }));
function listen(t: Tools): Act {
  const { o } = t, it = things.get(t)!; let sits = false;
  const end = (): void => { dims(t, 1); (o.game.light as unknown as Lit).indoors = 0; for (const [a, b] of it.feet.values()) a.visible = b.visible = false; };
  const sit = (): void => {
    if (sits) return; let time = 0, over = false; let hush = (): void => undefined; const told = new Set<string>(), st: HeroState = { pos: { ...SEAT }, facing: TO_DROP + 0.5, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'sit', seat: 0.42, armed: false } as HeroState, lens = (aspect: number): Lens => shot({ x: 75.15, y: G + 0.62, z: -165.62 }, { x: 77.1, y: G + 0.42, z: -165.86 }, 40, aspect), last = walked.at(-1)!;
    const on = o.plays({
      hands: 'none', lens: () => lens(o.game.camera.aspect), body: () => st, stop() { hush(); end(); },
      tick(dt) {
        if (!time) { o.game.put({ at: SEAT, facing: st.facing }); } time += dt; const after = time > NIGHT.dark; dims(t, after ? 0.2 : 1); (o.game.light as unknown as Lit).indoors = after ? 1 : 0;
        for (const [i, s] of NIGHT.sounds.entries()) for (let n = 0; n < (s.steps ?? 1); n++) { const key = `${i}.${n}`; if (told.has(key) || time < when(s, n)) continue; told.add(key); const k = n / Math.max(1, (s.steps ?? 1) - 1), far = s.from + (s.to - s.from) * k; hear(t, s.sound, { x: DOOR.x + 1 + far * 0.5, y: G - far * 0.7, z: DOOR.z }); if (s.cue && n === ((s.steps ?? 1) - 1) >> 1) hush = o.game.says(`${ID}/listening.${NAMES[s.cue]}`); }
        over ||= time > last.end + TURNS + 3; return over ? 'done' : 'on';
      },
      draw() {
        for (const { s, end: e, last: his } of walked) {
          const pair = it.feet.get(s.cue!)!, every = his ? 0.7 : s.every!, from = his ? e - 1.5 : s.at, stays = his ? TURNS : 0, k = his ? Math.min(0.5, Math.max(0, (time - from) / 3)) + Math.max(0, (time - e - stays) / 3) : (time - s.at) / (e - s.at), there = k > 0 && k < 1, turned_ = his && time > e && time < e + stays, step = Math.floor((time - from) / every);
          for (const [i, g] of pair.entries()) { g.visible = there; if (!there) continue; const f = turned_ ? 0 : (time - from) / every - step, mine = (step + i) % 2 === 0, swing = turned_ ? 0 : (mine ? f - 0.5 : 0.5 - f) * 0.3, z = -164.85 - k * 1.85; g.position.set(77.3 + (turned_ ? 0 : (i ? 0.06 : -0.06)), G + 0.004 + (mine && !turned_ ? Math.sin(f * PI) * 0.05 : 0), z + (turned_ ? (i ? 0.07 : -0.07) : -swing)); g.rotation.y = turned_ ? TO_DROP : PI; }
        }
      },
    }, () => t.done());
    if (on) sits = true;
  };
  const seat = { id: `${ID} seat`, at: SEAT, reach: 1.4, word: 'Sit down', press: sit };
  return { offers: () => (sits ? [] : [seat]), to: () => SEAT, end };
}

// ---------------------------------------------------------------- going up
const goesUp = (t: Tools, n: number) => ({ id: `${ID} up`, at: DOOR, reach: 1.7, word: 'Go up', press: () => moves(t, n, n ? { at: { x: DEEP + 82.9, y: floorAt(TOP) + 0.03, z: -164.55 }, facing: TO_ROCK } : { at: IN, facing: PI }) });
const goesOut = (t: Tools) => ({ id: `${ID} down`, at: OUT, reach: 1.1, word: 'Go down', press: () => moves(t, null, { at: { x: 75.9, y: G, z: -165.8 }, facing: TO_DROP }) });
function up(t: Tools): Act {
  const { o } = t, { hero } = o.game, it = things.get(t)!; let above = 1.5, step = 0, moved = 0, ticks = 0, breath = false, last: { t: number; n: number } | null = null, been = false;
  const press = (n: number): void => {
    hear(t, 'click', button(n)); if (n === DEAD) return;
    // (the second time on the top landing, somebody stands an arm's length away)
    if (n === TOP && last && last.t > 6) { it.lit = 1e9; t.done(); return; } it.lit = 10; ticks = 0; if (n === TOP) been = true;
  };
  const offers = Array.from({ length: TOP + 1 }, (_, n) => ({ id: `${ID} light ${n}`, at: button(n), /* (from his feet) */ reach: 1.75, word: 'Light', press: () => press(n) })), out = goesOut(t), in_ = goesUp(t, 0);
  return {
    tick(dt) {
      if (!it.solid) return; const h = hero.pos, n = level(h.y), was = it.lit; it.lit = Math.max(0, it.lit - dt); if (was > 0) { ticks += dt; if (ticks > 1) { ticks = 0; hear(t, 'tap', { x: DEEP + 82.1, y: floorAt(n) + 2, z: -164.8 }, 0.35); } if (!it.lit) hear(t, 'click', { x: DEEP + 82.1, y: floorAt(n) + 2, z: -164.8 }, 0.6); }
      moved = Math.hypot(hero.vel.x, hero.vel.z) > 0.4 ? 1 : Math.max(0, moved - dt); const top = h.y > floorAt(TOP) - 0.3;
      if (top && been && !it.lit) { last ??= { t: 0, n: 0 }; last.t += dt; if (last.n < 6 && last.t > 1 + last.n * 0.85) { hear(t, last.n % 2 ? 'drag' : 'step', { x: DEEP + 81.2 + last.n * 0.3, y: h.y, z: -165 }); last.n++; } return; }
      // the one above: silent in the light. When he stops in the dark, so does the other, one step late
      if (!it.lit && moved > 0 && !top && (step += dt) > above) { step = 0; above = above === 1.5 ? 0.55 : 1.5; hear(t, above === 1.5 ? 'drag' : 'step', { x: DEEP + 82, y: h.y + 4, z: -167 }, 0.9); }
      if (n === DEAD && !it.lit && !breath && h.z < LAND + 0.6 && h.y > floorAt(DEAD) - 0.2) { breath = true; hear(t, 'gasp', { x: h.x + 0.8, y: h.y + 1.4, z: h.z + 0.6 }, 0.5); }
    },
    draw() { for (const [n, g] of it.glows.entries()) g.visible = !!it.solid && n !== DEAD && !(n === TOP && last && last.t > 3.4 && last.t < 4.3); for (const [n, g] of it.bulbs.entries()) g.visible = !!it.solid && it.lit > 0 && n === level(hero.pos.y); },
    offers: () => (it.solid ? [...offers, out] : [in_]), to: () => (it.solid ? null : DOOR),
  };
}
/** (what he chooses in a talk may end the step before the talk is over: then it isn't the next one that is done) */
const ends = (t: Tools, step: string): void => { if (t.o.visit.quests.step(ID)?.id === step) t.done(); };
/** with the caretaker: first where the light found him, then down to the third stair */
const withWah = (what: 'wah' | 'third-stair') => (t: Tools): Act => {
  const { o } = t, it = things.get(t)!, in_ = goesUp(t, TOP); let on = false, leg = 0, wait = 0, burns = 1.3, ticks = 0;
  return {
    tick(dt) {
      if (!it.solid || it.busy) return; const bulb = { x: DEEP + 82.1, y: floorAt(TOP) + 2, z: -164.8 };
      // (it ticks for as long as they talk under it; then it goes out, and only then he starts down)
      if (what === 'wah' || burns > 0) { it.lit = 1e9; if ((ticks += dt) > 1) { ticks = 0; hear(t, 'tap', bulb, 0.35); } }
      if (what === 'third-stair' && burns > 0) { if ((burns -= dt) > 0) return; it.lit = 0; it.dim = true; hear(t, 'click', bulb, 0.6); }
      if (on) return; if (what === 'wah') { if ((wait += dt) > 0.7) on = t.talks(`${ID}/wah`, () => ends(t, 'wah')); return; }
      const w = t.cast.get('wah'); if (leg === 0) { leg = 1; w.looks = null; w.goes(THIRD.x, LAND + 0.35, PI, 1); } else if (leg === 1 && !w.walking) { leg = 2; w.goes(THIRD.x, THIRD.z, -0.1, 0.7); /* (and turns round to him) */ w.looks = () => o.game.hero.pos; } else if (leg === 2 && !w.walking && o.near(THIRD, 2.6)) { if ((wait += dt) > 0.8) on = t.talks(`${ID}/third-stair`, () => ends(t, 'kiu')); }
    },
    draw: () => below(it),
    offers: () => (it.solid ? [] : [in_]), to: () => (it.solid ? THIRD : DOOR),
  };
};
/** back at her bench, with the caretaker or without him */
const back = (talk: 'told' | 'nobody') => (t: Tools): Act => {
  const { o } = t, it = things.get(t)!; let on = false;
  const says = (): void => { on ||= t.talks(`${ID}/${talk}`, () => ends(t, talk)); }, word = { id: `${ID} ${talk}`, at: KIU, reach: 2.4, word: 'Talk', press: says };
  return { tick() { if (on || it.busy || !o.calm) return; if (it.solid) moves(t, null, { at: ASKS, facing: TO_ROCK }); else if (fresh.has(t)) { fresh.delete(t); says(); } }, draw: () => below(it), offers: () => (on || it.solid ? [] : [word]), to: () => KIU };
};
/** (until the dark has fallen over it, the well is as it was) */ const below = (it: Things): void => { for (const [n, g] of it.glows.entries()) g.visible = !!it.solid && n !== DEAD; for (const [n, g] of it.bulbs.entries()) g.visible = !!it.solid && n === TOP && it.lit > 0; };
/** he has just come down with it */ const fresh = new WeakSet<Tools>();

export const story: Story = {
  quest: ID, giver: 'kiu', roles: ROLES, places: { 'nine-homes-block': KIU, 'third-stair': THIRD },
  stands: { [`${ID}/shop`]: { at: ASKS, facing: TO_ROCK }, [`${ID}/told`]: { at: ASKS, facing: TO_ROCK }, [`${ID}/nobody`]: { at: ASKS, facing: TO_ROCK }, [`${ID}/third-stair`]: { at: { x: DEEP + 82.9, y: floorAt(TOP) + 0.03, z: LAND + 0.3 }, facing: PI } },
  acts: { listen, up, wah: withWah('wah'), kiu: withWah('third-stair'), told: back('told'), nobody: back('nobody') },
  begin(t) {
    const { props } = t, { extras } = t.o.game, put = lamps(t), foot = (cue: string): [THREE.Group, THREE.Group] => [props.add((s) => shoe(s, SHOES[cue], 1, true)), props.add((s) => shoe(s, SHOES[cue], -1, true))];
    const keep: Extra = { stop() {} }; extras.add(keep);
    things.set(t, {
      well: props.add(well, { x: DEEP, y: 0, z: 0 }), left: props.add(left, { x: DEEP, y: 0, z: 0 }), pairs: props.add(pairs, { x: DEEP, y: 0, z: 0 }), veil: props.add(veil, { x: 76.86, y: G, z: -165.8 }), feet: new Map(Object.keys(SHOES).map((c) => [c, foot(c)])),
      bulbs: Array.from({ length: TOP + 1 }, (_, n) => props.add((s) => turned(s, [0, 0, 0], [[0, 0], [0.03, 0.012], [0.042, 0.045], [0.03, 0.08], [0.015, 0.1]], plain([1, 0.8, 0.45], { glow: 1 }), 12), { x: DEEP + 82.1, y: floorAt(n) + 2.06, z: -164.8 })),
      glows: Array.from({ length: TOP + 1 }, (_, n) => props.add((s) => s.box([-0.024, -0.02, -0.02], [-0.01, 0.02, 0.02], plain([1, 0.3, 0.04], { glow: 0.9 }), { bevel: 0.004 }), button(n))),
      notice: props.add(paper, NOTICE, TO_DROP - 8 * PI / 180), papers: props.add((s) => { for (const [x, y, r] of [[-0.24, 1.7, 3], [0.22, 1.62, -4], [0, 1.02, 2]] as const) s.at([x, y, 0], 0, () => s.at([0, 0, 0], 0, () => paper(s), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), r * PI / 180))); }, { x: 76.78, y: G, z: -165.8 }, TO_DROP),
      shoes: props.add((s) => { for (const e of [-1, 1]) s.at([e * 0.06, 0, 0], e * 3, () => shoe(s, { col: [0.02, 0.017, 0.015], long: 0.27, wide: 0.095, kind: 'lace' }, e, false)); }, { x: 76.6, y: G, z: -165 }, TO_ROCK), solid: null, lit: 0, dim: false, busy: false, own: null, stop() { put(); extras.delete(keep); },
    });
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o } = t, { quests } = o.visit, waits = quests.open(t.quest) || quests.on(ID), done = quests.done(ID), told = quests.chose(ID, 'kiu') === 'tell'; for (const g of [it.veil, it.notice, it.papers, it.shoes, ...it.bulbs, ...it.glows]) g.visible = false; for (const who of Object.keys(ROLES)) cast.hide(who);
    if (!waits && !done) return; it.veil.visible = !done || !told; it.notice.visible = waits; it.papers.visible = done && told; it.shoes.visible = done && !told;
    // (she is blind: she looks at nobody)
    if (waits || !told || quests.on(ID)) { const k = cast.put('kiu', { ...KIU, facing: TO_DROP, sits: 0.44 }); k.looks = null; k.bears = 'before'; }
    if (step === null && waits || step === 'shop' || step === 'listen') { const m = cast.put('man-with-a-list', { x: 72.3, y: G, z: -169.3, facing: TO_ROCK - 0.5 }); m.looks = () => ({ x: 77, y: G + 2, z: -165.8 }); m.bears = 'folded'; }
    if (step === 'wah') cast.put('wah', { x: DEEP + 82.2, y: floorAt(TOP), z: -165.05, facing: 1 }).bears = 'folded'; if (step === 'kiu') cast.put('wah', { x: DEEP + 82.2, y: floorAt(TOP), z: -165.05, facing: PI }).bears = 'before';
    if (step === 'told') { const w = cast.put('wah', { x: 77.35, y: KIU.y, z: -167.35, facing: 1.9 }); w.bears = 'before'; } if (step === 'told' || step === 'nobody') { if (it.solid) fresh.add(t); }
  },
  // the paper by the street door, for anyone who stops to read
  beside(t) { const it = things.get(t); return it?.notice.visible && !it.solid ? [{ id: `${ID} notice`, at: READS, reach: 1.1, word: 'Read', press: () => t.o.mmo.note({ type: 'say', text: SIGN }) }] : []; },
  after(t, now) {
    const it = things.get(t)!, { cast, o } = t, told = o.visit.quests.chose(ID, 'kiu') === 'tell'; let clock = 0, n = 0;
    // she moves over on the bench. When he comes by the next time, both are gone and the door is papered over
    if (now && told) { it.papers.visible = false; it.veil.visible = true; cast.put('kiu', { ...KIU, z: KIU.z - 0.35, facing: TO_DROP, sits: 0.44 }).looks = null; cast.put('wah', { ...KIU, z: KIU.z + 0.4, facing: TO_DROP - 0.4, sits: 0.44 }).looks = () => cast.get('kiu').pos; }
    // nine families come home, after dark
    return { offers: () => [], tick(dt) { if (told || !o.near(DOOR, 9)) return; clock += dt; if (clock > 0) { hear(t, ['slipper', 'boot', 'small-shoe'][Math.floor(n / 7) % 3], { x: DOOR.x + 2, y: G + (n % 7) * 0.4, z: DOOR.z }, 0.6); clock = ++n % 7 ? -0.42 : -14; } } };
  },
  end(t) { /* (he may leave before it is all there) */ const it = things.get(t); if (!it) return; it.stop(); dims(t, 1); (t.o.game.light as unknown as Lit).indoors = 0; if (it.solid) { t.o.fight.phys.world.removeRigidBody(it.solid); it.solid = null; } },
};
