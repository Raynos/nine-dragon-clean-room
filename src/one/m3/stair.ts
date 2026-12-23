// Mission 3, its first place: the stair street in the rain, up to the Red Door Theatre (missions/m01-m05.md, M3). The brass sill is the line z 0,
// the street lies on +z and goes down, the lobby on -z. Metres. Everything beats and fights need to know about it is in STAIR and in the marks.
//
//   show('door', 'up' | 'down')         the old door in its frame, or flat in the lobby
//   show('new door', '0' .. '1')        the new one: from the lobby's wall to its hinges; 'none': nobody has brought it yet
//   show('wardrobe', 'x,y,z,yaw')       where Mrs Peng's wardrobe is
//   show('cart', 'x,y,z,yaw,dips')      the loaded cart on the landing; 'none': it isn't there
import type * as THREE from 'three/webgpu';
import { Euler } from 'three/webgpu';
import type { BuildPlace, PlaceParts } from '../../../pages/one/types';
import { block, steps } from '../../kit/grey';
import type { Block } from '../../look/kit/block';
import { lanterns } from '../../look/doors/fronts';
import { wallWith } from '../../look/parts/parts';
import { Shape, type Paint } from '../../look/parts/shape';
import { handSolids } from '../../look/street/by-hand';
import { streetLook, type StreetLook } from '../../look/street/look';
import type { Front, StreetPlan } from '../../look/street/plan';
import { looksOf, piece, sizeOf } from '../../look/things/all';
import { dice } from '../../look/stand/street';
import { behind } from '../../look/towers/behind';
import bin from './city/towers.bin?url';
import list from './city/towers.json';
import { drawHeap, HEAP, heapSolids } from './fallen';
import { sign } from './signs';
import { goldBird } from './door-gold';

export const STAIR = {
  /** half the doorway and its height; how far the dry shelf goes */
  door: { half: 1.15, high: 2.9 }, shelf: 3.2,
  /** the upper flight, from the shelf down; the landing where a house is being emptied; the lower flight; where he comes from */
  upper: { n: 30, rise: 0.17, run: 0.34 }, middle: { z: 13.4, y: -5.1, to: 20.4 }, lower: { n: 16, rise: 0.17, run: 0.5 }, foot: { z: 28.4, y: -7.82, to: 45 },
  /** half the way between the houses */
  wide: 3.8,
  lobby: { z: -10, x: 4.7 }, wardrobe: { x: -2.5, z: 15.6, yaw: Math.PI / 2 },
} as const;
/** the ground under a point of the way */
export function groundAt(z: number): number {
  const { shelf, upper, middle, lower, foot } = STAIR, on = (from: number, run: number, rise: number): number => -Math.ceil((z - from) / run - 1e-6) * rise;
  if (z <= shelf) return 0; if (z < middle.z) return Math.max(middle.y, on(shelf, upper.run, upper.rise) + upper.rise); if (z <= middle.to) return middle.y;
  return z < foot.z ? Math.max(foot.y, middle.y + on(middle.to, lower.run, lower.rise) + lower.rise) : foot.y;
}

const W = 4.4, { upper, middle, lower, foot, shelf } = STAIR;
/** a house on his left as he climbs (-1) or on his right, from z0 up to z1 down */
const house = (id: string, side: -1 | 1, z0: number, z1: number, y0: number, y1: number, top: number, ground: Front['ground'], doors: Front['doors'] = []): Front =>
  side < 0 ? { id, left: [-W, z1], right: [-W, z0], foot: [y1, y0], top, deep: 7, doors, ground } : { id, left: [W, z0], right: [W, z1], foot: [y0, y1], top, deep: 7, doors, ground };
const shut = (id: string, at: number, y: number) => ({ id, at, y, wide: 1.2, high: 2.5, open: false });
/** a hole for one of the catalogue's whole shop fronts, which has its own room behind the glass (by-hand.ts puts it there) */
const whole = (id: string, at: number, wide: number, high: number) => ({ id, at, y: foot.y, wide, high, open: false, through: true });
export const PLAN: StreetPlan = {
  id: 'stair-street', seed: 31,
  way: [{ at: [0, foot.y, 45.6], free: 2 }, { at: [0, foot.y, 43.4], free: 7.6 }, { at: [0, foot.y, foot.z], free: 7.6, steps: lower.n }, { at: [0, middle.y, middle.to], free: 7.6 }, { at: [0, middle.y, middle.z], free: 7.6, steps: upper.n }, { at: [0, 0, shelf], free: 7.6 }, { at: [0, 0, 1], free: 1.8 }],
  fronts: [
    // (a front over 9.5 m long is drawn as several houses, and the wall between two of them stood in the hall. So the theatre is one, as wide as its hall, with a wing on either side)
    { id: 'theatre west', left: [-8, 0], right: [-4.75, 0], foot: [0, 0], top: 9, deep: 10, ground: 'blank', doors: [] }, { id: 'theatre east', left: [4.75, 0], right: [8, 0], foot: [0, 0], top: 9.2, deep: 10, ground: 'blank', doors: [] },
    { id: 'theatre', left: [-4.75, 0], right: [4.75, 0], foot: [0, 0], top: 9.5, deep: 10, ground: 'blank', clear: [1.95, 7.55], doors: [{ id: 'red door', at: 4.75, y: 0, wide: 2.3, high: 2.9, open: false, through: true }] },
    house('w0', -1, 0.3, shelf, 0, 0, 7.5, 'blank'), house('e0', 1, 0.3, shelf, 0, 0, 8.5, 'blank', [shut('to the terrace', 1.5, 0)]),
    house('w1', -1, shelf, 8.2, 0, -2.5, 9, 'homes'), house('e1', 1, shelf, 8.8, 0, -2.8, 7.6, 'homes'),
    house('w2', -1, 8.2, middle.z, -2.5, middle.y, 6.4, 'homes'), house('e2', 1, 8.8, middle.z, -2.8, middle.y, 8.8, 'homes'),
    house('w3', -1, middle.z, middle.to, middle.y, middle.y, 5.2, 'homes', [shut('the emptied house', 3.4, middle.y)]), house('e3', 1, middle.z, middle.to, middle.y, middle.y, 3.8, 'shops', [shut('e3 door', 5.8, middle.y)]),
    house('w4', -1, middle.to, foot.z, middle.y, foot.y, 4.6, 'homes'), house('e4', 1, middle.to, foot.z, middle.y, foot.y, 5.6, 'homes'),
    house('w5', -1, foot.z, 37, foot.y, foot.y, 3.186, 'shops', [shut('w5 door', 1.05, foot.y), whole('noodle front', 4.1, 3.36, 3.34)]), { ...house('e5', 1, foot.z, 36, foot.y, foot.y, 2.2, 'shops', [shut('e5 door', 6.2, foot.y)]), sells: ['smith'], tidy: true },
    house('w6', -1, 37, 46, foot.y, foot.y, 5.253, 'homes', [shut('w6 door', 2.4, foot.y), whole('provisions front', 6.1, 4.78, 4.32)]), { ...house('e6', 1, 36, 46, foot.y, foot.y, 4.4, 'shops', [shut('e6 door', 3.4, foot.y)]), sells: ['roast'] },
    { id: 'behind him', left: [6, 47], right: [-6, 47], foot: [foot.y, foot.y], top: 3, deep: 6, ground: 'homes', doors: [whole('post front', 3.7, 3.86, 4.5)] },
  ],
};

/** the same street after mission 6: the theatre is gone, and the houses beside it stand */
export const FALLEN: StreetPlan = { ...PLAN, id: 'stair-fallen', fronts: PLAN.fronts.filter((f) => !f.id.startsWith('theatre')) };

const RED: Paint = { scan: 'wood-planks', tint: [0.62, 0.05, 0.035], wet: 0.25, grime: 0.35 }, DARK: Paint = { scan: 'wood-dark', tint: [0.6, 0.4, 0.3], grime: 0.4 }, BRASS: Paint = { scan: 'plain', tint: [0.72, 0.47, 0.16], metal: 1, wet: 0.7 }, CARPET: Paint = { scan: 'plain', tint: [0.24, 0.012, 0.014], wet: 0 }, PLASTER: Paint = { scan: 'plaster-pink', tint: [0.62, 0.3, 0.24], grime: 0.5 };
/** lacquer: the one red in the street that is meant to be seen from its foot */
const LACQUER: Paint = { scan: 'wood-planks', tint: [1.75, 0.1, 0.07], wet: 0.45, grime: 0.12 }, PANEL: Paint = { ...LACQUER, tint: [1.4, 0.07, 0.05] }, /** the new leaves: a darker red, for the gold on it */ AGED: Paint = { ...LACQUER, tint: [1.05, 0.06, 0.055], grime: 0.25 };
/** two leaves in one frame, its lower middle at the origin, 6 cm thick; `old`: carved panels and studs, or planks somebody has just painted */
function door(old: boolean, s = new Shape(), sides: readonly number[] = [-1, 1]): Shape {
  const { half, high } = STAIR.door, w = half - 0.03, h = high - 0.04;
  for (const a of sides) {
    const x0 = a < 0 ? -w : 0.006, x1 = a < 0 ? -0.006 : w; s.box([x0, 0.02, -0.03], [x1, h, 0.03], old ? LACQUER : AGED, { bevel: 0.008 });
    if (old) for (const z of [-1, 1]) { for (const [y0, y1] of [[0.25, 1.05], [1.25, 2.05], [2.2, 2.65]] as const) s.box([x0 + 0.13, y0, z > 0 ? 0.028 : -0.05], [x1 - 0.13, y1, z > 0 ? 0.05 : -0.028], PANEL, { bevel: 0.012 }); for (let y = 0.12; y < h; y += 0.29) for (const x of [x0 + 0.06, x1 - 0.06]) s.box([x - 0.022, y - 0.022, z > 0 ? 0.03 : -0.05], [x + 0.022, y + 0.022, z > 0 ? 0.05 : -0.03], BRASS, { bevel: 0.009 }); }
    else {
      for (const y of [0.4, 1.5, 2.5]) s.box([x0 + 0.02, y - 0.07, -0.055], [x1 - 0.02, y + 0.07, -0.028], { ...LACQUER, tint: [2, 0.16, 0.1] }, { bevel: 0.006 });
      // to the street: a foot worn dark, studs along the edges, and what the stage painter once put on it
      s.box([x0 + 0.004, 0.02, 0.028], [x1 - 0.004, 0.17, 0.033], { ...LACQUER, tint: [0.42, 0.035, 0.03], grime: 0.8 }); goldBird(s, a, 0.034);
      const stud = (x: number, y: number): void => s.box([x - 0.02, y - 0.02, 0.03], [x + 0.02, y + 0.02, 0.046], BRASS); for (let i = 0; i < 11; i++) stud(a * (w - 0.055), 0.12 + (h - 0.2) * i / 10); for (let i = 0; i < 4; i++) stud(a * (0.1 + (w - 0.3) * i / 3), h - 0.08);
    }
    s.tube([[a * 0.1, 1.05, 0.05], [a * 0.1, 1.05, 0.1], [a * 0.1, 1.35, 0.1], [a * 0.1, 1.35, 0.05]], 0.013, BRASS, 8, true);
  }
  return s;
}
/** where the painted name belongs: `sign('theatre', NAME)`. It is a picture of its own, so whoever draws the front hangs it into the scene */
export const NAME = [0, 4.6, 2.655] as const;
/** The Red Door Theatre from outside, the middle of its sill at the origin, its face to +z: sill, frame, canopy with its bulbs, lamps, name board and couplets.
 *  `leaves`: 'old', carved and studded, as it stood until mission 3; 'new', the planks they hung that night. Left out, there are none, for whoever moves them himself.
 *  `open`: they stand open, inwards. `wall`: with a wall of its own round the door, 8.8 m wide. Gives back the opening's size */
export function front(s: Shape, o: { leaves?: 'old' | 'new'; open?: boolean; wall?: boolean } = {}): { wide: number; high: number } {
  const { half, high } = STAIR.door;
  s.box([-half - 0.02, -0.06, -0.09], [half + 0.02, 0.018, 0.09], BRASS, { bevel: 0.006 });
  for (const a of [-1, 1]) s.box([a < 0 ? -half - 0.22 : half, 0, -0.12], [a < 0 ? -half : half + 0.22, high + 0.2, 0.16], DARK, { bevel: 0.02 });
  s.box([-half - 0.32, high, -0.12], [half + 0.32, high + 0.26, 0.2], DARK, { bevel: 0.02 });
  // straight over the door, for the door alone
  s.box([-0.09, 3.36, 0.5], [0.09, 3.72, 0.68], DARK, { bevel: 0.02 }); s.box([-0.07, 3.3, 0.52], [0.07, 3.37, 0.66], { scan: 'plain', tint: [1, 0.76, 0.46], glow: 0.9 }, { bevel: 0.02 }); s.lamp({ at: [0, 3.1, 0.95], colour: [1, 0.74, 0.48], power: 24, reach: 7, kind: 'lamp' });
  // the canopy: the one dry step in the street
  s.box([-3.1, 3.72, 0.02], [3.1, 3.9, 2.5], { scan: 'metal-sheet', tint: [0.42, 0.12, 0.09], wet: 0.9, grime: 0.7 }, { bevel: 0.02 }); s.box([-3.16, 3.6, 2.42], [3.16, 4.12, 2.56], RED, { bevel: 0.02 });
  for (const a of [-1, 1]) s.tube([[a * 2.9, 5.4, 0.05], [a * 2.9, 3.95, 2.3]], 0.02, BRASS, 6);
  for (let i = 0; i <= 24; i++) s.box([-3.03 + i * 0.2525 - 0.026, 3.665, 2.56], [-3.03 + i * 0.2525 + 0.026, 3.72, 2.61], { scan: 'plain', tint: [1, 0.72, 0.36], glow: 0.75 }, { bevel: 0.01 });
  for (const lx of [-1.7, 0, 1.7]) s.lamp({ at: [lx, 3.45, 1.5], colour: [1, 0.68, 0.36], power: 15, reach: 11, kind: 'lamp' });
  // the name stands on the canopy's edge, for from the stair nobody sees over that; two irons hold it, and it has two lamps of its own
  for (const a of [-1, 1]) s.tube([[a * 1.3, 4.95, 2.6], [a * 1.3, 5.3, 0.05]], 0.022, DARK, 6); s.box([-1.72, 4.13, 2.56], [1.72, 5.07, 2.64], RED, { bevel: 0.02 });
  for (const a of [-1, 1]) { s.tube([[a * 0.95, 5.05, 2.6], [a * 0.95, 5.42, 2.75], [a * 0.95, 5.42, 3.3]], 0.014, BRASS, 6); s.box([a * 0.95 - 0.1, 5.3, 3.22], [a * 0.95 + 0.1, 5.42, 3.42], BRASS, { bevel: 0.03 }); s.lamp({ at: [a * 0.95, 5.2, 3.45], colour: [1, 0.76, 0.48], power: 13, reach: 6, kind: 'lamp' }); }
  for (const [id, lx] of [['couplet-a', half + 0.36], ['couplet-b', -half - 0.76]] as const) s.board({ id, at: [lx, 0.75, 0.05], wide: 0.4, tall: 1.9, glow: 0 });
  if (o.wall) wallWith(s, [-W, 0, W, 9.5], [[-half, 0, half, high]], { scan: 'tile-worn', tint: [0.9, 0.86, 0.78], wet: 0.4, grime: 0.7 }, 0.3);
  if (o.leaves) for (const a of [-1, 1]) { const w = half - 0.03; if (o.open) s.at([a * w, 0, -0.06], -a * 84, () => s.at([-a * w, 0, 0], 0, () => door(o.leaves === 'old', s, [a]))); else door(o.leaves === 'old', s, [a]); }
  return { wide: half * 2, high };
}
/** what the street has of its own on both evenings: lanterns, gates, bulbs */
function own(b: Block): void {
  const s = b.walls;
  // (the street's own paving narrows to the doorway: this lies under the rest of the shelf)
  s.box([-W, -0.4, -0.12], [W, -0.012, shelf + 0.02], { scan: 'paving-slabs', tint: [0.8, 0.8, 0.82], wet: 0.8, grime: 0.6 }, { skip: 'y' });
  lanterns(s, [-W + 0.15, 4.4, 9.2], [W - 0.15, 4.5, 9.2], { seed: 3, count: 7, lit: true }); lanterns(s, [-W + 0.15, -0.3, 16.4], [W - 0.15, -0.1, 17.6], { seed: 8, count: 5, lit: true });
  // (and what the two rows of lanterns throw on the people under them)
  for (const [y, lz] of [[1.9, 9.2], [-1.6, 16.9]] as const) s.lamp({ at: [0, y, lz], colour: [1, 0.58, 0.3], power: 17, reach: 10, kind: 'lamp' });
  // where they fight, light from the side: a row along the emptied house, and one on the other wall of the lower flight. Both well over 4.2 m above the ground: so high the lens climbs beside a wall, and lower down they hid him
  lanterns(s, [-W + 0.35, 0.2, 14.4], [-W + 0.35, 0.2, 20], { seed: 5, count: 4, lit: true }); lanterns(s, [W - 0.35, 0.3, 21.6], [W - 0.35, -0.2, 27.6], { seed: 11, count: 4, lit: true });
  for (const at of [[-3.3, -2.9, 15.6], [-3.3, -2.9, 18.8], [3.2, -3.9, 24.4]] as const) s.lamp({ at, colour: [1, 0.6, 0.32], power: 18, reach: 9, kind: 'lamp' });
  // between the last houses and the wall behind him a lane a metre wide leads off on either side: a gate of planks shuts it
  for (const a of [-1, 1]) s.at([a * (W - 0.04), foot.y, 46.5], a < 0 ? 90 : -90, () => {
    for (let i = 0; i < 6; i++) s.box([-0.6 + i * 0.2, 0.05, -0.03], [-0.6 + i * 0.2 + 0.19, 2.3 + (i * 7 % 3) * 0.05, 0.02], { ...DARK, tint: [0.55 + (i * 5 % 3) * 0.12, 0.42, 0.32], wet: 0.5 }, { bevel: 0.006, shift: i });
    for (const y of [0.45, 1.75]) s.box([-0.6, y, 0.02], [0.6, y + 0.12, 0.05], DARK, { bevel: 0.006 }); s.tube([[0.42, 1, 0.05], [0.42, 1, 0.1], [0.42, 1.22, 0.1], [0.42, 1.22, 0.05]], 0.011, BRASS, 6);
    s.box([-0.64, 2.45, -0.06], [0.64, 2.6, 0.06], DARK, { bevel: 0.01 });
  });
  // the whole shops of the catalogue bring no light of their own: bulbs under their awnings and over their counters, and a green shade over each name
  const bulb = (x: number, y: number, z: number, up: number, colour: readonly [number, number, number], power: number, reach: number): void => { s.tube([[x, y + up, z], [x, y + 0.1, z]], 0.007, DARK, 4); s.tube([[x, y + 0.1, z], [x, y + 0.03, z]], 0.024, BRASS, 7); s.box([x - 0.035, y - 0.06, z - 0.035], [x + 0.035, y + 0.03, z + 0.035], { scan: 'plain', tint: [...colour], glow: 0.95 }, { bevel: 0.03 }); s.lamp({ at: [x, y - 0.08, z], colour: [...colour], power, reach, kind: 'lamp' }); };
  const WARM = [1, 0.7, 0.4] as const, PALE = [1, 0.84, 0.6] as const;
  for (const a of [-0.95, 0.75]) bulb(-W - 0.28, foot.y + 2.3, 32.9 + a, 0.35, WARM, 16, 5);
  bulb(-W + 0.75, foot.y + 2.75, 32.9, 0.9, WARM, 15, 6); 
  for (const a of [-1.2, -0.1, 1.1]) bulb(-W + 0.05, foot.y + 2.35, 39.9 + a, 0.4, WARM, 12, 5); bulb(-W + 0.9, foot.y + 3.75, 39.9, 0.8, PALE, 14, 6);
  for (const [x, power] of [[1.45, 20], [3.2, 26]] as const) bulb(x, foot.y + 2.75, 46.62, 0.5, PALE, power, 7); // (inside the body that stops his feet, which stops light too)
}
/** the front in this street, and the hall behind the door */
function theatre(b: Block): void {
  own(b); const s = b.walls, { z, x } = STAIR.lobby; front(s);
  // the lobby
  s.box([-x, -0.12, z], [x, 0, -0.1], DARK, { skip: 'yxXzZ' }); s.box([-1.5, 0, z], [1.5, 0.014, -0.12], CARPET, { skip: 'yz' });
  for (const a of [-1, 1]) { s.at([a * x, 0, z / 2], a < 0 ? 90 : -90, () => { wallWith(s, [-5, 0, 5, 4.4], [], PLASTER, 0.2); s.box([-5, 0, 0], [5, 0.95, 0.05], DARK, { bevel: 0.01 }); }); for (const lz of [-3, -7]) { s.box([a * (x - 0.12) - 0.05, 2.1, lz - 0.09], [a * (x - 0.12) + 0.05, 2.45, lz + 0.09], { scan: 'plain', tint: [1, 0.62, 0.3], glow: 0.6 }, { bevel: 0.02 }); s.lamp({ at: [a * (x - 0.5), 2.3, lz], colour: [1, 0.6, 0.31], power: 11, reach: 9, kind: 'lamp' }); } }
  // the front from inside: without it the frame stood there by itself, and the street began beside it
  s.at([0, 0, -0.1], 180, () => { const { half, high } = STAIR.door; wallWith(s, [-x, 0, x, 4.4], [[-half, 0, half, high]], PLASTER, 0.1); for (const a of [-1, 1]) s.box([a < 0 ? -x : half + 0.22, 0, 0], [a < 0 ? -half - 0.22 : x, 0.95, 0.05], DARK, { bevel: 0.01 }); });
  // (its back wall has the opening of the old stair, and nothing lights that)
  s.at([0, 0, z], 0, () => { wallWith(s, [-x, 0, x, 4.4], [[-0.95, 0, 0.95, 2.5]], PLASTER, 0.3); for (const a of [-1, 1]) s.box([a < 0 ? -1.1 : 0.95, 0, -0.02], [a < 0 ? -0.95 : 1.1, 2.65, 0.08], DARK, { bevel: 0.01 }); s.box([-1.1, 2.5, -0.02], [1.1, 2.65, 0.08], DARK, { bevel: 0.01 }); });
  s.box([-1, -0.6, z - 2.6], [1, 2.6, z - 2.5], { scan: 'rock-dark', tint: [0.4, 0.4, 0.42] }); for (const a of [-1, 1]) s.box([a < 0 ? -1.1 : 0.95, -0.6, z - 2.6], [a < 0 ? -0.95 : 1.1, 2.6, z - 0.3], { scan: 'rock-dark', tint: [0.5, 0.5, 0.52] }); s.box([-1, 2.5, z - 2.6], [1, 2.6, z - 0.3], { scan: 'rock-dark' }); for (let i = 0; i < 6; i++) s.box([-0.95, -0.9, z - 0.3 - (i + 1) * 0.34], [0.95, -0.001 - 0.17 * i, z - 0.3 - i * 0.34], { scan: 'concrete-stained', tint: [0.6, 0.58, 0.55] });
  s.box([-x, 4.4, z], [x, 4.5, -0.1], { scan: 'wood-planks', tint: [0.4, 0.26, 0.18] });
  // one lamp hangs in the middle of the hall: whoever is pushed in over the sill stands dark against it
  s.tube([[0, 4.4, -5.6], [0, 3.28, -5.6]], 0.012, DARK, 6); s.box([-0.17, 2.86, -5.77], [0.17, 3.24, -5.43], { scan: 'plain', tint: [1, 0.64, 0.32], glow: 0.7 }, { bevel: 0.05 }); for (const ly of [2.82, 3.24]) s.box([-0.2, ly, -5.8], [0.2, ly + 0.05, -5.4], BRASS, { bevel: 0.015 });
  s.lamp({ at: [0, 2.7, -5.6], colour: [1, 0.62, 0.32], power: 20, reach: 9, kind: 'lamp' });
  // the ticket box, and what the house of the landing has already lost
  s.at([-3.6, 0, -4.2], 90, () => { s.box([-0.8, 0, -0.5], [0.8, 1.05, 0.4], RED, { bevel: 0.02 }); s.box([-0.85, 1.05, -0.5], [0.85, 1.1, 0.46], BRASS, { bevel: 0.01 }); });
  const y = middle.y; b.draw('crates', [3.1, y, 14.4], -90, { seed: 4 }); b.draw('carton', [-3.2, y, 18.6], 20, { seed: 6 }); b.draw('carton', [-2.7, y, 19], 50, { seed: 9 }); b.draw('basket', [-3.3, y, 17.8], 0, { seed: 4 }); b.draw('crate', [3.2, y, 19.2], 10, { seed: 3 });
}

/** a cart with what they have already carried out of that house: chests, boxes and sacks, a stool on top, a cloth over the end. Its middle on the ground at the origin, its front to +z (the size is src/kit/brought.ts Cart's) */
function loaded(): Shape {
  const s = new Shape(), WOOD: Paint = { scan: 'wood-dark', tint: [0.85, 0.62, 0.45], wet: 0.5, grime: 0.6 }, TYRE: Paint = { scan: 'plain', tint: [0.03, 0.03, 0.034], wet: 0.5 }, HEMP: Paint = { scan: 'plain', tint: [0.3, 0.21, 0.1] };
  for (let i = 0; i < 5; i++) s.box([-0.62 + i * 0.25, 0.5, -1.05], [-0.62 + i * 0.25 + 0.235, 0.55, 1.05], WOOD, { bevel: 0.008, shift: i }); for (const z of [-0.98, 0, 0.98]) s.box([-0.64, 0.43, z - 0.05], [0.64, 0.5, z + 0.05], WOOD, { bevel: 0.01 });
  for (const a of [-1, 1]) { s.box([a * 0.63 - 0.02, 0.55, -1.05], [a * 0.63 + 0.02, 0.69, 1.05], WOOD, { bevel: 0.008 }); s.tube([[a * 0.5, 0.52, -1.02], [a * 0.42, 0.78, -1.75]], 0.026, WOOD, 6, true); for (const z of [-0.6, 0.6]) { s.tube(Array.from({ length: 19 }, (_, i) => [a * 0.7, 0.28 + 0.25 * Math.cos(i * Math.PI / 9), z + 0.25 * Math.sin(i * Math.PI / 9)] as const), 0.032, TYRE, 6); for (let i = 0; i < 4; i++) { const c = Math.cos(i * Math.PI / 4) * 0.24, d = Math.sin(i * Math.PI / 4) * 0.24; s.tube([[a * 0.7, 0.28 - c, z - d], [a * 0.7, 0.28 + c, z + d]], 0.014, WOOD, 5); } } }
  for (const z of [-0.6, 0.6]) s.tube([[-0.72, 0.28, z], [0.72, 0.28, z]], 0.025, TYRE, 6);
  const put = (kind: string, n: number, x: number, y: number, z: number, wide: number, turn: number, seed: number): void => { const all = looksOf(kind), l = all[n % all.length]!, size = sizeOf(l), k = wide / size[0], part = new Shape(); void part; s.at([x, y, z], turn, () => l.draw(s, dice(seed), [size[0] * k, size[1] * k, size[2] * k])); };
  put('crate', 0, -0.3, 0.55, 0.62, 0.55, 0, 3); put('crate', 1, 0.3, 0.55, 0.66, 0.52, 90, 5); put('boxes', 0, 0, 0.55, -0.02, 0.9, 0, 8); put('sacks', 0, -0.05, 0.55, -0.68, 0.95, 0, 6); put('stool', 0, 0.22, 1.02, 0.62, 0.34, 20, 9);
  // two ropes over it all
  for (const z of [0.42, -0.3]) s.tube([[-0.64, 0.6, z], [-0.6, 1.02, z], [-0.3, 1.13, z + 0.03], [0.25, 1.12, z], [0.6, 1, z - 0.02], [0.64, 0.6, z]], 0.011, HEMP, 5);
  return s;
}
/** the wardrobe she carries: how wide, how deep and how high it is */
export const CHEST = sizeOf(looksOf('wardrobe')[0]);
/** the street as a plan says, and what its houses are like from above. The mission's own is `stair`; whoever lets him up on the roofs begins from here (roofs.ts) */
export async function stairOf(plan: StreetPlan): Promise<PlaceParts & Pick<StreetLook, 'roofs' | 'hung'>> {
  const down = plan.id === FALLEN.id, ruin = (b: Block): void => { own(b); drawHeap(b.walls, (s) => { door(false, s, [1]); }); };
  // (the city over the roofs: city-bake.ts)
  const beyond = await behind(bin, list, { awake: [1.1, 1], asleep: [0.08, 0.5] }, 18.95, 1.6);
  const { look, solids, lamps, things: signs, lens, roofs: tops, hung } = streetLook(plan, down ? ruin : theatre), { half, high } = STAIR.door, { z: back, x: side } = STAIR.lobby;
  const state = { door: 'up', fell: -1, fresh: true, hung: -1, wardrobe: [STAIR.wardrobe.x, middle.y, STAIR.wardrobe.z, STAIR.wardrobe.yaw] as number[], cart: [1.7, middle.y, 19.3, 0, 0] as number[] | null }, away = (m: THREE.Matrix4): void => { m.makeTranslation(0, -4000, 0); };
  const old = { shape: door(true), at(now: number, m: THREE.Matrix4): void {
    if (state.door === 'gone') { away(m); return; } if (state.door === 'up') { state.fell = -1; m.identity(); return; }
    // (flat into the hall: slowly, and then not slowly at all)
    if (state.fell < 0) state.fell = state.fresh ? now : -99; const t = now - state.fell, k = Math.min(1, (t / 0.75) ** 2.4), bounce = t > 0.75 && t < 1 ? Math.sin((t - 0.75) / 0.25 * Math.PI) * 0.03 : 0; m.makeRotationX(-Math.PI / 2 * k + bounce).setPosition(0, 0.045 * k, -0.02 * k);
  } };
  const fresh = { shape: door(false), at(_now: number, m: THREE.Matrix4): void {
    const k = state.hung; if (k < 0) { away(m); return; }
    // from flat against the lobby's right wall to the frame
    const e = k * k * (3 - 2 * k), yaw = -Math.PI / 2 * (1 - e); m.makeRotationY(yaw).setPosition((side - 0.4) * (1 - e), 0.03 + Math.sin(e * Math.PI) * 0.18, -4 * (1 - e));
  } };
  const chest = { shape: piece(looksOf('wardrobe')[0], 7), at(_now: number, m: THREE.Matrix4): void { const [x, y, z, yaw] = state.wardrobe; m.makeRotationY(yaw).setPosition(x, y, z); } };
  const cart = { shape: loaded(), at(_now: number, m: THREE.Matrix4): void { const c = state.cart; if (!c) { away(m); return; } m.makeRotationFromEuler(new Euler(c[4], c[3], 0, 'YXZ')).setPosition(c[0]!, c[1]!, c[2]!); } };
  const north = (x0: number, x1: number, y0: number) => block(x0, x1, y0, 12, -0.3, 0);
  const things = down ? [...beyond, ...signs, sign('odds', [W - 0.22, groundAt(16.2) + 0.36, 16.2], -Math.PI / 2, 0.22)] : [...beyond, ...signs, sign('theatre', NAME), sign('tonight', [2.35, 1.5, 0.05]), sign('cloakroom', [-STAIR.lobby.x + 0.14, 2.3, -4.2], Math.PI / 2), sign('odds', [W - 0.22, groundAt(6.2) + 0.36, 6.2], -Math.PI / 2, 0.22)];
  return {
    roofs: tops, hung, things, look: { ...look, movers: down ? [chest, cart] : [old, fresh, chest, cart] }, solids: down ? [...solids, ...heapSolids().filter((b) => b.tone === 'floor')] : [...solids, { x: 0, y: 3.8, z: 1.25, hx: 3.1, hy: 0.1, hz: 1.25 }, { x: 0, y: 4.45, z: back / 2, hx: side, hy: 0.1, hz: -back / 2 }, { x: 0, y: -0.2, z: back / 2, hx: side, hy: 0.1, hz: -back / 2 }, ...[-1, 1].map((a) => ({ x: a * (side + 0.1), y: 2.2, z: back / 2, hx: 0.1, hy: 2.3, hz: -back / 2 })), { x: 0, y: 2.2, z: back - 2.6, hx: side, hy: 2.6, hz: 0.1 }], lamps,
    lights: { clock: 18.95, rain: 1.5, faces: 3 },
    lens: lens.map((b) => ({ ...b, tone: 'wall' })), ground: { solids: [
      block(-W, W, -1, 0, 0, shelf, 'floor'), ...(down ? [] : [block(-side, side, -1, 0, back, 0, 'floor')]), ...steps(0, middle.y, middle.z, '-z', upper.n, upper.rise, upper.run, W), block(-W, W, middle.y - 1, middle.y, middle.z, middle.to, 'floor'), ...steps(0, foot.y, foot.z, '-z', lower.n, lower.rise, lower.run, W), block(-W, W, foot.y - 1, foot.y, foot.z, 47, 'floor'),
      // the table at the lower end and the stand with tonight's plays: whoever walks here must not walk through them
      ...handSolids(plan.id).map((b) => ({ ...b, tone: 'wall' as const })),
      // the houses, and the street's lower end
      block(-W - 1, -W, foot.y - 1, 12, 0, 47), block(W, W + 1, foot.y - 1, 12, 0, 47), block(-W, W, foot.y - 1, 6, 46.9, 47.9),
      // the theatre's front, and its hall; or the hill
      ...(down ? heapSolids() : [north(-W - 1, -half, 0), north(half, W + 1, 0), north(-half, half, high), block(-side - 0.5, -side, 0, 5, back, 0), block(side, side + 0.5, 0, 5, back, 0), block(-side, side, 0, 5, back - 0.5, back), block(-side, side, 4.4, 5, back, 0)]),
    ] },
    marks: {
      start: { at: { x: 0.6, y: foot.y + 0.05, z: 41 }, facing: Math.PI }, wardrobe: { at: { x: 0.4, y: foot.y + 0.05, z: 31.5 }, facing: Math.PI }, landing: { at: { x: 0.6, y: middle.y + 0.05, z: 17.5 }, facing: Math.PI },
      kang: { at: { x: 0, y: 0, z: 0.62 }, facing: 0 }, 'before-kang': { at: { x: 0, y: 0.05, z: 2.4 }, facing: Math.PI }, 'kang-start': { at: { x: 0, y: 0.05, z: 3 }, facing: Math.PI }, 'kang-foot': { at: { x: 0, y: -0.8, z: 4.9 }, facing: Math.PI },
      sill: { at: { x: 0.3, y: 0.05, z: 1.5 }, facing: Math.PI }, hall: { at: { x: 0.4, y: 0.05, z: -8.6 }, facing: 0 }, mat: { at: { x: 0.55, y: 0.05, z: 0.1 }, facing: 0 }, outside: { at: { x: 0, y: 0.05, z: 1.9 }, facing: Math.PI },
      // who stands behind a counter, for the free street (src/zone/open/shops.ts)
      smith: { at: { x: W + 0.86, y: foot.y + 0.07, z: 31.2 }, facing: -Math.PI / 2 },
      cook: { at: { x: -W - 0.92, y: foot.y + 0.36, z: 33.3 }, facing: Math.PI / 2 },
    },
    box: { min: { x: -W, y: foot.y - 1, z: down ? HEAP.end : back }, max: { x: W, y: 3, z: 46.9 } },
    states: { show(name, how) {
      if (name === 'door') { state.fresh = how !== 'lies'; state.door = how === 'lies' ? 'down' : how; } else if (name === 'new door') state.hung = how === 'none' ? -1 : Number(how); else if (name === 'wardrobe') state.wardrobe = how.split(',').map(Number); else if (name === 'cart') state.cart = how === 'none' ? null : how.split(',').map(Number); else return false;
      return true;
    } },
  };
}
export const stair: BuildPlace = () => stairOf(PLAN);
