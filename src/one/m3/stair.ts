// Mission 3, its first place: the stair street in the rain, up to the Red Door Theatre (missions/m01-m05.md, M3). The brass sill is the line z 0,
// the street lies on +z and goes down, the lobby on -z. Metres. Everything beats and fights need to know about it is in STAIR and in the marks.
//
//   show('door', 'up' | 'down')         the old door in its frame, or flat in the lobby
//   show('new door', '0' .. '1')        the new one: from the lobby's wall to its hinges; 'none': nobody has brought it yet
//   show('wardrobe', 'x,y,z,yaw')       where Mrs Peng's wardrobe is
import type * as THREE from 'three/webgpu';
import type { BuildPlace } from '../../../pages/one/types';
import { block, steps } from '../../kit/grey';
import type { Block } from '../../look/kit/block';
import { lanterns } from '../../look/doors/fronts';
import { wallWith } from '../../look/parts/parts';
import { Shape, type Paint } from '../../look/parts/shape';
import { streetLook } from '../../look/street/look';
import type { Front, StreetPlan } from '../../look/street/plan';
import { looksOf, piece } from '../../look/things/all';
import { sign } from './signs';

export const STAIR = {
  /** half the doorway and its height; how far the dry shelf goes */
  door: { half: 1.15, high: 2.9 }, shelf: 3.2,
  /** the upper flight, from the shelf down; the landing where a house is being emptied; the lower flight; where he comes from */
  upper: { n: 30, rise: 0.17, run: 0.34 }, middle: { z: 13.4, y: -5.1, to: 20.4 }, lower: { n: 16, rise: 0.17, run: 0.5 }, foot: { z: 28.4, y: -7.82, to: 45 },
  /** half the way between the houses */
  wide: 3.8,
  lobby: { z: -10, x: 5 }, wardrobe: { x: -2.5, z: 15.6, yaw: Math.PI / 2 },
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
export const PLAN: StreetPlan = {
  id: 'stair-street', seed: 31,
  way: [{ at: [0, foot.y, 45.6], free: 2 }, { at: [0, foot.y, 43.4], free: 7.6 }, { at: [0, foot.y, foot.z], free: 7.6, steps: lower.n }, { at: [0, middle.y, middle.to], free: 7.6 }, { at: [0, middle.y, middle.z], free: 7.6, steps: upper.n }, { at: [0, 0, shelf], free: 7.6 }, { at: [0, 0, 1], free: 1.8 }],
  fronts: [
    { id: 'theatre', left: [-8, 0], right: [8, 0], foot: [0, 0], top: 9.5, deep: 10, ground: 'blank', doors: [{ id: 'red door', at: 8, y: 0, wide: 2.3, high: 2.9, open: false, through: true }] },
    house('w0', -1, 0.3, shelf, 0, 0, 7.5, 'blank'), house('e0', 1, 0.3, shelf, 0, 0, 8.5, 'blank'),
    house('w1', -1, shelf, 8.2, 0, -2.5, 9, 'homes'), house('e1', 1, shelf, 8.8, 0, -2.8, 7.6, 'homes'),
    house('w2', -1, 8.2, middle.z, -2.5, middle.y, 6.4, 'homes'), house('e2', 1, 8.8, middle.z, -2.8, middle.y, 8.8, 'homes'),
    house('w3', -1, middle.z, middle.to, middle.y, middle.y, 5.2, 'homes', [shut('the emptied house', 3.4, middle.y)]), house('e3', 1, middle.z, middle.to, middle.y, middle.y, 3.8, 'shops', [shut('e3 door', 5.8, middle.y)]),
    house('w4', -1, middle.to, foot.z, middle.y, foot.y, 4.6, 'homes'), house('e4', 1, middle.to, foot.z, middle.y, foot.y, 5.6, 'homes'),
    house('w5', -1, foot.z, 37, foot.y, foot.y, 3.2, 'shops', [shut('w5 door', 1.6, foot.y)]), house('e5', 1, foot.z, 36, foot.y, foot.y, 2.2, 'shops', [shut('e5 door', 6.2, foot.y)]),
    house('w6', -1, 37, 46, foot.y, foot.y, 5.4, 'homes', [shut('w6 door', 4.2, foot.y)]), house('e6', 1, 36, 46, foot.y, foot.y, 4.4, 'shops', [shut('e6 door', 3.4, foot.y)]),
    { id: 'behind him', left: [6, 47], right: [-6, 47], foot: [foot.y, foot.y], top: 3, deep: 6, ground: 'homes', doors: [] },
  ],
};

const RED: Paint = { scan: 'wood-planks', tint: [0.62, 0.05, 0.035], wet: 0.25, grime: 0.35 }, DARK: Paint = { scan: 'wood-dark', tint: [0.6, 0.4, 0.3], grime: 0.4 }, BRASS: Paint = { scan: 'plain', tint: [0.72, 0.47, 0.16], metal: 1, wet: 0.7 }, CARPET: Paint = { scan: 'plain', tint: [0.24, 0.012, 0.014], wet: 0 }, PLASTER: Paint = { scan: 'plaster-pink', tint: [0.62, 0.3, 0.24], grime: 0.5 };
/** two leaves in one frame, its lower middle at the origin, 6 cm thick; `old`: carved panels and studs, or planks somebody has just painted */
function door(old: boolean): Shape {
  const s = new Shape(), { half, high } = STAIR.door, w = half - 0.03, h = high - 0.04;
  for (const a of [-1, 1]) {
    const x0 = a < 0 ? -w : 0.006, x1 = a < 0 ? -0.006 : w; s.box([x0, 0.02, -0.03], [x1, h, 0.03], RED, { bevel: 0.008 });
    if (old) for (const z of [-1, 1]) { for (const [y0, y1] of [[0.25, 1.05], [1.25, 2.05], [2.2, 2.65]] as const) s.box([x0 + 0.13, y0, z > 0 ? 0.028 : -0.05], [x1 - 0.13, y1, z > 0 ? 0.05 : -0.028], { ...RED, tint: [0.5, 0.035, 0.025] }, { bevel: 0.012 }); for (let y = 0.12; y < h; y += 0.29) for (const x of [x0 + 0.06, x1 - 0.06]) s.box([x - 0.022, y - 0.022, z > 0 ? 0.03 : -0.05], [x + 0.022, y + 0.022, z > 0 ? 0.05 : -0.03], BRASS, { bevel: 0.009 }); }
    else for (const y of [0.4, 1.5, 2.5]) s.box([x0 + 0.02, y - 0.07, -0.055], [x1 - 0.02, y + 0.07, -0.028], { ...RED, tint: [0.7, 0.07, 0.05] }, { bevel: 0.006 });
    s.tube([[a * 0.1, 1.05, 0.05], [a * 0.1, 1.05, 0.1], [a * 0.1, 1.35, 0.1], [a * 0.1, 1.35, 0.05]], 0.013, BRASS, 8, true);
  }
  return s;
}
/** the frame, the sill, the roof over the dry step, and the hall behind the door */
function theatre(b: Block): void {
  const s = b.walls, { half, high } = STAIR.door, { z, x } = STAIR.lobby;
  s.box([-half - 0.02, -0.06, -0.09], [half + 0.02, 0.018, 0.09], BRASS, { bevel: 0.006 });
  for (const a of [-1, 1]) s.box([a < 0 ? -half - 0.22 : half, 0, -0.12], [a < 0 ? -half : half + 0.22, high + 0.2, 0.16], DARK, { bevel: 0.02 });
  s.box([-half - 0.32, high, -0.12], [half + 0.32, high + 0.26, 0.2], DARK, { bevel: 0.02 });
  // the canopy: the one dry step in the street
  s.box([-3.1, 3.72, 0.02], [3.1, 3.9, 2.5], { scan: 'metal-sheet', tint: [0.42, 0.12, 0.09], wet: 0.9, grime: 0.7 }, { bevel: 0.02 }); s.box([-3.16, 3.6, 2.42], [3.16, 4.12, 2.56], RED, { bevel: 0.02 });
  for (const a of [-1, 1]) s.tube([[a * 2.9, 5.4, 0.05], [a * 2.9, 3.95, 2.3]], 0.02, BRASS, 6);
  for (let i = 0; i <= 24; i++) s.box([-3.03 + i * 0.2525 - 0.026, 3.665, 2.56], [-3.03 + i * 0.2525 + 0.026, 3.72, 2.61], { scan: 'plain', tint: [1, 0.72, 0.36], glow: 0.75 }, { bevel: 0.01 });
  for (const lx of [-1.7, 0, 1.7]) s.lamp({ at: [lx, 3.45, 1.5], colour: [1, 0.68, 0.36], power: 15, reach: 11, kind: 'lamp' });
  // the name over it, on two irons, with a lamp of its own
  for (const a of [-1, 1]) s.box([a * 1.2 - 0.04, 4.25, 0], [a * 1.2 + 0.04, 5.35, 0.13], DARK, { bevel: 0.01 }); s.box([-1.68, 4.36, 0.1], [1.68, 5.24, 0.17], RED, { bevel: 0.02 }); s.lamp({ at: [0, 5.6, 1.3], colour: [1, 0.72, 0.42], power: 13, reach: 7, kind: 'lamp' });
  for (const [id, lx] of [['couplet-a', half + 0.36], ['couplet-b', -half - 0.76]] as const) s.board({ id, at: [lx, 0.75, 0.05], wide: 0.4, tall: 1.9, glow: 0 });
  lanterns(s, [-W + 0.15, 4.4, 9.2], [W - 0.15, 4.5, 9.2], { seed: 3, count: 7, lit: true }); lanterns(s, [-W + 0.15, -0.3, 16.4], [W - 0.15, -0.1, 17.6], { seed: 8, count: 5, lit: true });
  // the lobby
  s.box([-x, -0.12, z], [x, 0, -0.1], DARK, { skip: 'yxXzZ' }); s.box([-1.5, 0, z], [1.5, 0.014, -0.12], CARPET, { skip: 'yz' });
  for (const a of [-1, 1]) { s.at([a * x, 0, z / 2], a < 0 ? 90 : -90, () => { wallWith(s, [-5, 0, 5, 4.4], [], PLASTER, 0.2); s.box([-5, 0, 0], [5, 0.95, 0.05], DARK, { bevel: 0.01 }); }); for (const lz of [-3, -7]) { s.box([a * (x - 0.12) - 0.05, 2.1, lz - 0.09], [a * (x - 0.12) + 0.05, 2.45, lz + 0.09], { scan: 'plain', tint: [1, 0.62, 0.3], glow: 0.6 }, { bevel: 0.02 }); s.lamp({ at: [a * (x - 0.5), 2.3, lz], colour: [1, 0.6, 0.31], power: 11, reach: 9, kind: 'lamp' }); } }
  // (its back wall has the opening of the old stair, and nothing lights that)
  s.at([0, 0, z], 0, () => { wallWith(s, [-x, 0, x, 4.4], [[-0.95, 0, 0.95, 2.5]], PLASTER, 0.3); for (const a of [-1, 1]) s.box([a < 0 ? -1.1 : 0.95, 0, -0.02], [a < 0 ? -0.95 : 1.1, 2.65, 0.08], DARK, { bevel: 0.01 }); s.box([-1.1, 2.5, -0.02], [1.1, 2.65, 0.08], DARK, { bevel: 0.01 }); });
  s.box([-1, -0.6, z - 2.6], [1, 2.6, z - 2.5], { scan: 'rock-dark', tint: [0.4, 0.4, 0.42] }); for (const a of [-1, 1]) s.box([a < 0 ? -1.1 : 0.95, -0.6, z - 2.6], [a < 0 ? -0.95 : 1.1, 2.6, z - 0.3], { scan: 'rock-dark', tint: [0.5, 0.5, 0.52] }); s.box([-1, 2.5, z - 2.6], [1, 2.6, z - 0.3], { scan: 'rock-dark' }); for (let i = 0; i < 6; i++) s.box([-0.95, -0.9, z - 0.3 - (i + 1) * 0.34], [0.95, -0.001 - 0.17 * i, z - 0.3 - i * 0.34], { scan: 'concrete-stained', tint: [0.6, 0.58, 0.55] });
  s.box([-x, 4.4, z], [x, 4.5, -0.1], { scan: 'wood-planks', tint: [0.4, 0.26, 0.18] });
  // the ticket box, and what the house of the landing has already lost
  s.at([-3.6, 0, -4.2], 90, () => { s.box([-0.8, 0, -0.5], [0.8, 1.05, 0.4], RED, { bevel: 0.02 }); s.box([-0.85, 1.05, -0.5], [0.85, 1.1, 0.46], BRASS, { bevel: 0.01 }); });
  const y = middle.y; b.draw('crates', [3.1, y, 14.4], -90, { seed: 4 }); b.draw('carton', [-3.2, y, 18.6], 20, { seed: 6 }); b.draw('carton', [-2.7, y, 19], 50, { seed: 9 }); b.draw('basket', [-3.3, y, 17.8], 0, { seed: 4 }); b.draw('crate', [3.2, y, 19.2], 10, { seed: 3 });
}

export const stair: BuildPlace = () => {
  const { look, solids, lamps } = streetLook(PLAN, theatre), { half, high } = STAIR.door, { z: back, x: side } = STAIR.lobby;
  const state = { door: 'up', fell: -1, fresh: true, hung: -1, wardrobe: [STAIR.wardrobe.x, middle.y, STAIR.wardrobe.z, STAIR.wardrobe.yaw] as number[] }, away = (m: THREE.Matrix4): void => { m.makeTranslation(0, -4000, 0); };
  const old = { shape: door(true), at(now: number, m: THREE.Matrix4): void {
    if (state.door === 'gone') { away(m); return; } if (state.door === 'up') { state.fell = -1; m.identity(); return; }
    // (flat into the hall: slowly, and then not slowly at all)
    if (state.fell < 0) state.fell = state.fresh ? now : -99; const t = now - state.fell, k = Math.min(1, (t / 0.75) ** 2.4), bounce = t > 0.75 && t < 1 ? Math.sin((t - 0.75) / 0.25 * Math.PI) * 0.03 : 0; m.makeRotationX(-Math.PI / 2 * k + bounce).setPosition(0, 0.045 * k, -0.02 * k);
  } };
  const fresh = { shape: door(false), at(_now: number, m: THREE.Matrix4): void {
    const k = state.hung; if (k < 0) { away(m); return; }
    // from flat against the lobby's right wall to the frame
    const e = k * k * (3 - 2 * k), yaw = -Math.PI / 2 * (1 - e); m.makeRotationY(yaw).setPosition(4.6 * (1 - e), 0.03 + Math.sin(e * Math.PI) * 0.18, -4 * (1 - e));
  } };
  const chest = { shape: piece(looksOf('wardrobe')[0], 7), at(_now: number, m: THREE.Matrix4): void { const [x, y, z, yaw] = state.wardrobe; m.makeRotationY(yaw).setPosition(x, y, z); } };
  const north = (x0: number, x1: number, y0: number) => block(x0, x1, y0, 12, -0.3, 0);
  const things = [sign('theatre', [0, 4.8, 0.18]), sign('tonight', [2.35, 1.5, 0.05]), sign('cloakroom', [-4.86, 2.3, -4.2], Math.PI / 2), sign('odds', [W - 0.22, groundAt(6.2) + 0.36, 6.2], -Math.PI / 2, 0.22)];
  return {
    things, look: { ...look, movers: [old, fresh, chest] }, solids: [...solids, { x: 0, y: 3.8, z: 1.25, hx: 3.1, hy: 0.1, hz: 1.25 }, { x: 0, y: 4.45, z: back / 2, hx: side, hy: 0.1, hz: -back / 2 }, { x: 0, y: -0.2, z: back / 2, hx: side, hy: 0.1, hz: -back / 2 }, ...[-1, 1].map((a) => ({ x: a * (side + 0.1), y: 2.2, z: back / 2, hx: 0.1, hy: 2.3, hz: -back / 2 })), { x: 0, y: 2.2, z: back - 2.6, hx: side, hy: 2.6, hz: 0.1 }], lamps,
    lights: { clock: 18.95, rain: 1.5 },
    ground: { solids: [
      block(-W, W, -1, 0, 0, shelf, 'floor'), block(-side, side, -1, 0, back, 0, 'floor'), ...steps(0, middle.y, middle.z, '-z', upper.n, upper.rise, upper.run, W), block(-W, W, middle.y - 1, middle.y, middle.z, middle.to, 'floor'), ...steps(0, foot.y, foot.z, '-z', lower.n, lower.rise, lower.run, W), block(-W, W, foot.y - 1, foot.y, foot.z, 47, 'floor'),
      // the houses, and the street's lower end
      block(-W - 1, -W, foot.y - 1, 12, 0, 47), block(W, W + 1, foot.y - 1, 12, 0, 47), block(-W, W, foot.y - 1, 6, 45.6, 46.6),
      // the theatre's front, and its hall
      north(-W - 1, -half, 0), north(half, W + 1, 0), north(-half, half, high), block(-side - 0.5, -side, 0, 5, back, 0), block(side, side + 0.5, 0, 5, back, 0), block(-side, side, 0, 5, back - 0.5, back), block(-side, side, 4.4, 5, back, 0),
    ] },
    marks: {
      start: { at: { x: 0.6, y: foot.y + 0.05, z: 41 }, facing: Math.PI }, wardrobe: { at: { x: 0.4, y: foot.y + 0.05, z: 31.5 }, facing: Math.PI }, landing: { at: { x: 0.6, y: middle.y + 0.05, z: 17.5 }, facing: Math.PI },
      kang: { at: { x: 0, y: 0, z: 0.62 }, facing: 0 }, 'before-kang': { at: { x: 0, y: 0.05, z: 2.4 }, facing: Math.PI }, 'kang-start': { at: { x: 0, y: 0.05, z: 3 }, facing: Math.PI }, 'kang-foot': { at: { x: 0, y: -0.8, z: 4.9 }, facing: Math.PI },
      sill: { at: { x: 0.3, y: 0.05, z: 1.5 }, facing: Math.PI }, hall: { at: { x: 0.4, y: 0.05, z: -8.6 }, facing: 0 }, mat: { at: { x: 0.55, y: 0.05, z: 0.1 }, facing: 0 }, outside: { at: { x: 0, y: 0.05, z: 1.9 }, facing: Math.PI },
    },
    box: { min: { x: -W, y: foot.y - 1, z: back }, max: { x: W, y: 3, z: 45.6 } },
    states: { show(name, how) {
      if (name === 'door') { state.fresh = how !== 'lies'; state.door = how === 'lies' ? 'down' : how; } else if (name === 'new door') state.hung = how === 'none' ? -1 : Number(how); else if (name === 'wardrobe') state.wardrobe = how.split(',').map(Number); else return false;
      return true;
    } },
  };
};
