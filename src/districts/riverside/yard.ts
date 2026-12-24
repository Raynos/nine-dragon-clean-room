// The yard at the southern end of the quay, under the end wall (end-wall.ts): between two bare house walls and the river, where nobody sells anything. The stair to
// the homes over the arcade begins here, a noodle cart stands under its boards, somebody has hung out sheets. From its corner the way goes on along the bank to the public stair.
import type { BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import { doorway } from '../../look/doors/doors';
import { WARM, lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { bowl, hung, turned } from '../../look/things/make';
import { stool } from '../../zone/stories/things';
import { FACE, TURN, gable } from './end-wall';
import { BANK, STREET, by, over } from './where';

const RAD = 180 / Math.PI, Y = STREET + 0.03;
/** where the quay's own paving ends, the southern wall, and the end of the lane: from there on the ground belongs to the public stair */
const FROM = -71.4, WALL = -61.2, END = -45;
/** the western edge of the ground at `z`: the rock's foot, and past the southern wall's end the lane */
const west = (z: number): number => (z < WALL ? -82.4 + (z - FROM) * 0.12 : -74.2), /* (the river slants: `by` goes across it and so along z as well. Sought is the bank at this very z) */ east = (z: number): number => { let at = z; for (let i = 0; i < 6; i++) at += z - by(at, BANK + 0.12).z; return by(at, BANK + 0.12).x; };
const IRON: Paint = { scan: 'metal-flaking', tint: [0.42, 0.4, 0.38], grime: 0.8, wet: 0.5 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.1, 0.78, 0.52], grime: 0.6, wet: 0.2 }, BOARD: Paint = { scan: 'wood-planks', tint: [1.05, 0.72, 0.48], grime: 0.6, wet: 0.2 }, STONE: Paint = { scan: 'concrete-stained', tint: [0.95, 0.88, 0.76], grime: 0.8, wet: 0.5 }, STEEL: Paint = { scan: 'plain', tint: [0.4, 0.41, 0.42], metal: 1, wet: 0.6, grime: 0.4 };
const plain = (r: number, g: number, b: number, wet = 0.2): Paint => ({ scan: 'plain', tint: [r, g, b], wet, grime: 0.5 });

/** big worn stones, older than the quay's and never relaid: some have sunk, in some water stands, and a gutter runs through them to the river. For the street's damp shape */
export function yardPaving(wet: Shape): void {
  const r = dice(29), deep = 1.05, long = 1.45, gap = 0.012, n = Math.ceil((END - FROM) / deep), earth: Paint = { scan: 'plain', tint: [0.012, 0.01, 0.009], wet: 0.5 };
  for (let i = 0; i < n; i++) {
    const z0 = FROM + i * deep, z1 = z0 + deep - gap, w0 = west(z0), w1 = west(z1), e0 = east(z0), e1 = east(z1), low = Y - 0.022; if (i % 3 === 0) { const z2 = Math.min(END, z0 + deep * 3), w = Math.min(w0, west(z2 - 0.01)); wet.quad([w, low, z2], [Math.max(e0, east(z2)), low, z2], [Math.max(e0, east(z2)), low, z0], [w, low, z0], earth); }
    const m = Math.max(1, Math.round((e0 - w0) / long)); for (let k = 0; k < m; k++) { const at = (j: number, w: number, e: number): number => w + ((e - w) * Math.min(m, Math.max(0, j + (i % 2 && j > 0 && j < m ? 0.5 : 0)))) / m, t = 0.7 + r() * 0.5, warm = 0.92 + r() * 0.16, sunk = r() < 0.16 ? 0.012 : 0, pool = sunk > 0 && r() < 0.7; if (at(k, w0, e0) >= at(k + 1, w0, e0) - 0.05) continue;
      wet.quad([at(k, w1, e1) + gap, Y - sunk, z1], [at(k + 1, w1, e1), Y - sunk, z1], [at(k + 1, w0, e0), Y - sunk, z0], [at(k, w0, e0) + gap, Y - sunk, z0], { scan: 'paving-granite', tint: [Math.min(2, 2.2 * t * warm), 1.7 * t, 1.26 * t], wet: pool ? 0.85 : 0.1 + r() * 0.22, grime: 0.45 + r() * 0.4 }, { u0: r() * 4, v0: r() * 4 }); }
  }
}
/** the noodle cart, shut for the night: a box on two wheels under a small roof, its boards up, the stools on its lid and the big pot turned over. It sells to +z */
function cart(s: Shape): void {
  s.box([-0.95, 0.42, -0.38], [0.95, 0.98, 0.38], BOARD, { bevel: 0.012 }); s.box([-1, 0.98, -0.43], [1, 1.03, 0.43], STEEL, { bevel: 0.008 }); for (const x of [-0.62, 0, 0.62]) s.box([x - 0.29, 0.48, 0.38], [x + 0.29, 0.92, 0.4], { ...BOARD, tint: [0.5, 0.1, 0.07] }, { bevel: 0.006 });
  for (const x of [-0.55, 0.62]) s.tube([[x, 0.4, -0.5], [x, 0.4, 0.5]], 0.02, IRON, 6); for (const z of [-0.47, 0.47]) { const R = 0.36; s.tube(Array.from({ length: 19 }, (_, i): V3 => { const a = (i / 18) * Math.PI * 2; return [-0.55 + Math.cos(a) * R, 0.39 + Math.sin(a) * R, z]; }), 0.028, plain(0.03, 0.03, 0.032), 6); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI; s.tube([[-0.55 - Math.cos(a) * R, 0.39 - Math.sin(a) * R, z], [-0.55 + Math.cos(a) * R, 0.39 + Math.sin(a) * R, z]], 0.011, IRON, 4); } } s.box([0.55, 0, -0.33], [0.63, 0.42, -0.25], WOOD); s.box([0.55, 0, 0.25], [0.63, 0.42, 0.33], WOOD);
  for (const x of [-0.93, 0.93]) for (const z of [-0.36, 0.36]) s.tube([[x, 1, z], [x, 2.1 + (z < 0 ? 0.16 : 0), z]], 0.024, WOOD, 6); s.quad([-1.2, 2.06, 0.62], [1.2, 2.06, 0.62], [1.2, 2.34, -0.55], [-1.2, 2.34, -0.55], { scan: 'roof-tin', tint: [0.9, 0.5, 0.36], grime: 0.7, wet: 0.3 }); s.quad([1.2, 2.045, 0.62], [-1.2, 2.045, 0.62], [-1.2, 2.325, -0.55], [1.2, 2.325, -0.55], { scan: 'roof-tin', tint: [0.4, 0.26, 0.2], grime: 0.8 });
  turned(s, [-0.55, 1.03, -0.02], [[0.3, 0], [0.3, 0.03], [0.27, 0.05], [0.26, 0.34], [0, 0.36]], STEEL, 18); for (const [x, y, t] of [[0.3, 1.03, 0], [0.32, 1.45, 14]] as const) s.at([x, y, 0], t, () => stool(s, WOOD)); for (let k = 0; k < 6; k++) bowl(s, [0.74, 1.03 + k * 0.032, -0.2], 0.085, 0.06, plain(0.5, 0.49, 0.44, 0.8), plain(0.1, 0.16, 0.24, 0.8));
  // the rags on its rail, and the handles it is pulled by
  hung(s, [-0.2, 0.12], 0.94, 0.34, 0.45, plain(0.34, 0.3, 0.23), { folds: 2, seed: 4 }); for (const z of [-0.3, 0.3]) s.tube([[-0.95, 0.86, z], [-1.5, 0.92, z * 0.9]], 0.024, WOOD, 6); s.tube([[-1.5, 0.92, -0.3], [-1.5, 0.92, 0.3]], 0.02, WOOD, 6);
}
/** an old street lamp on a wooden mast, with the wires of the whole yard on it */
function mast(s: Shape): void {
  s.tube([[0, 0, 0], [0.03, 2.8, 0], [0.02, 5.4, 0.02]], 0.085, WOOD, 9); s.box([-0.2, 0, -0.2], [0.2, 0.3, 0.2], STONE, { bevel: 0.03 }); for (const y of [4.6, 5.05]) { s.box([-0.55, y, -0.04], [0.55, y + 0.09, 0.05], WOOD); for (const x of [-0.45, -0.2, 0.2, 0.45]) s.tube([[x, y + 0.09, 0], [x, y + 0.19, 0]], 0.032, plain(0.44, 0.42, 0.36, 0.8), 7, true); }
  s.tube([[0, 3.7, 0], [0, 3.95, 0.4], [0, 3.88, 0.95]], 0.026, IRON, 6); s.at([0, 3.7, 0.95], 0, () => lantern(s, { size: 0.2, colour: WARM })); s.lamp({ at: [0, 3.25, 0.95], colour: WARM, power: 34, reach: 14, kind: 'lamp' });
  for (const [y, t] of [[1.45, 0.02], [1.75, -0.03]] as const) s.box([-0.1, y, 0.088], [0.12, y + 0.26, 0.094], plain(0.5 + t, 0.44, 0.32));
}
/** a stone trough with a tap, and what stands round one: a tub, a board to beat washing on, a wet floor */
function water(s: Shape): void {
  s.box([-0.6, 0, -0.28], [0.6, 0.52, 0.3], STONE, { bevel: 0.03 }); s.box([-0.5, 0.42, -0.18], [0.5, 0.525, 0.2], plain(0.02, 0.03, 0.034, 1)); s.tube([[0.1, 0.1, -0.33], [0.1, 1.05, -0.33], [0.1, 1.08, -0.12], [0.1, 0.98, -0.05]], 0.022, IRON, 7); s.tube([[0.02, 1.13, -0.2], [0.18, 1.13, -0.2]], 0.013, plain(0.5, 0.32, 0.1, 0.6), 5);
  s.tube([[1.02, 0, 0.1], [1.02, 0.3, 0.1]], 0.32, plain(0.36, 0.08, 0.06, 0.7), 16, false); s.tube([[1.02, 0.24, 0.1], [1.02, 0.25, 0.1]], 0.3, plain(0.2, 0.26, 0.28, 1), 16, true); s.at([1.02, 0.12, 0.26], 0, () => s.box([-0.13, 0.05, 0], [0.13, 0.55, 0.03], BOARD, { bevel: 0.006 }));
}
/** sheets and shirts on two lines from the end wall to the southern one, so high that nobody has them in his face */
function washing(s: Shape, x: number, seed: number): void {
  const a = STREET + 5.7, from = gable(x + 80.4, FACE, a), to: V3 = [from.x + 0.5, a - 0.3, WALL - 0.6], r = dice(seed), at = (t: number): V3 => [from.x + (to[0] - from.x) * t, a - 0.3 * t - 0.42 * 4 * t * (1 - t), from.z + (to[2] - from.z) * t]; s.tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.009, plain(0.3, 0.26, 0.18), 4);
  const cloths: readonly V3[] = [[0.42, 0.37, 0.28], [0.36, 0.06, 0.045], [0.1, 0.17, 0.24], [0.46, 0.44, 0.38], [0.44, 0.27, 0.09]]; let t = 0.12;
  while (t < 0.84) { const big = r() < 0.4, w = big ? 1.5 : 0.55 + r() * 0.25, h = big ? 1.35 : 0.7 + r() * 0.3, long = to[2] - from.z, c = cloths[Math.floor(r() * 5)]!, m = big ? 7 : 4; for (let i = 0; i < m; i++) for (let j = 0; j < 4; j++) { const p = (u: number, v: number): V3 => { const q = at(t + (w * u) / long); return [q[0] + v * v * 0.12 * Math.sin(u * 7 + seed), q[1] - h * v, q[2]]; }, k = 0.8 + 0.2 * Math.sin(i * 2.2 + seed), dye = plain(c[0] * k, c[1] * k, c[2] * k), A = p(i / m, (j + 1) / 4), B = p((i + 1) / m, (j + 1) / 4), C = p((i + 1) / m, j / 4), D = p(i / m, j / 4); s.quad(A, B, C, D, dye); s.quad(B, A, D, C, dye); } t += (w + 0.25 + r() * 0.5) / long; }
}
/** where they stand: the cart and the stair's door by the end wall, the mast in the south, the water by the rock */
const CART = gable(-0.5, 1.15, STREET), DOOR = gable(2.3, FACE, STREET), MAST = { x: -75.2, z: -62.7 }, WATER = { x: -80.6, z: -66.2 };
export function yard(s: Shape): void {
  s.at([CART.x, Y, CART.z], TURN, () => cart(s)); s.at([DOOR.x, Y, DOOR.z], TURN, () => { doorway(s, { seed: 733, open: false, wide: 1.1, high: 2.3 }); s.box([-1.25, 1.05, 0], [-0.82, 1.75, 0.12], IRON, { bevel: 0.01 }); for (let i = 0; i < 6; i++) s.box([-1.22 + (i % 2) * 0.2, 1.1 + (i >> 1) * 0.21, 0.12], [-1.05 + (i % 2) * 0.2, 1.27 + (i >> 1) * 0.21, 0.135], plain(0.09 + 0.05 * (i % 3), 0.15, 0.13)); });
  s.at([MAST.x, Y - 0.03, MAST.z], 205, () => mast(s)); s.at([WATER.x, Y, WATER.z], 82, () => water(s)); washing(s, -80.1, 3); washing(s, -78.2, 8);
  // the bank's kerb, from where the quay's own ends to the lane's end, and a chain between low posts: here the river is deep
  for (let z = -70; z < END; z += 1.5) { const a = by(z, BANK), b = by(z + 1.5, BANK), l = Math.hypot(b.x - a.x, b.z - a.z), m = by(z + 0.75, BANK + 0.15); s.at([m.x, STREET, m.z], over(z + 0.75) * RAD, () => s.box([-l / 2 + 0.01, -0.5, -0.32], [l / 2 - 0.01, 0.13, 0.32], STONE, { bevel: 0.03, skip: 'y' })); }
  for (let z = -68.5; z < END; z += 3) { const a = by(z, BANK + 0.2), b = by(z + 3, BANK + 0.2); s.tube([[a.x, STREET + 0.1, a.z], [a.x, STREET + 0.78, a.z]], 0.075, IRON, 9, true); if (z + 3 < END) s.tube(Array.from({ length: 8 }, (_, i): V3 => { const t = i / 7; return [a.x + (b.x - a.x) * t, STREET + 0.7 - 0.8 * t * (1 - t), a.z + (b.z - a.z) * t]; }), 0.02, IRON, 5); }
  // and from its first post on to the foot of the bridge stair's railing, where the bank stood open for two and a half metres (its body with the chain's: src/zone/city/bodies)
  { const a = by(-68.5, BANK + 0.2), b = CHAIN_END; s.tube([[b.x, STREET - 0.1, b.z], [b.x, STREET + 0.78, b.z]], 0.075, IRON, 9, true); s.tube(Array.from({ length: 8 }, (_, i): V3 => { const t = i / 7; return [a.x + (b.x - a.x) * t, STREET + 0.7 - 0.7 * t * (1 - t), a.z + (b.z - a.z) * t]; }), 0.02, IRON, 5); }
  // one more lamp half way down the lane
  { const p = by(-53, BANK + 1), f = over(-53) * RAD + 180; s.at([p.x, STREET, p.z], f, () => { s.tube([[0, 0, 0], [0, 3.4, 0], [0, 3.65, 0.25], [0, 3.65, 1]], 0.045, IRON, 8); s.at([0, 3.5, 0.95], 0, () => lantern(s, { size: 0.2, colour: WARM })); s.lamp({ at: [0, 3.05, 0.95], colour: WARM, power: 34, reach: 14, kind: 'lamp' }); }); }
}
/** the chain's last post, by the foot of the bridge stair's railing (crossing.ts) */
const CHAIN_END = { x: -60.1, z: -72.75 } as const;
/** The paving's last metre to the river and the kerb: the city's own ground ends short of them, and he would fall through what is drawn */
export function yardFloor(): Solid[] {
  return Array.from({ length: Math.ceil((END - FROM + 4.5) / 1.5) }, (_, i): Solid => { const z = FROM - 0.5 + i * 1.5, p = by(z, BANK + 0.7), a = over(z) / 2; return { tone: 'floor', x: p.x, y: STREET - 0.4, z: p.z, hx: 0.86, hy: 0.4, hz: 1, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }; });
}
/** the cart, the trough and the two masts; the kerb is low enough to step on */
export const yardBlocks = (): (Omit<BoxCol, 'rot'> & { yaw: number })[] => { const p = by(-53, BANK + 1); return [{ x: CART.x, y: STREET + 0.75, z: CART.z, hx: 1, hy: 0.75, hz: 0.45, yaw: TURN / RAD }, { x: WATER.x, y: STREET + 0.27, z: WATER.z, hx: 0.6, hy: 0.27, hz: 0.3, yaw: 82 / RAD }, { x: MAST.x, y: STREET + 1.5, z: MAST.z, hx: 0.13, hy: 1.5, hz: 0.13, yaw: 0 }, { x: p.x, y: STREET + 1.5, z: p.z, hx: 0.08, hy: 1.5, hz: 0.08, yaw: 0 }]; };
