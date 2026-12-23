// What stands at the northern stop besides its stalls' pots: a straight timber booth with a striped cloth roof over each stall, the wall with the line map
// behind the Conductor, and what is painted on the paving there, worn by feet.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { cloth, dyed, plain, turned } from '../../look/things/make';
import { FOOT } from './card';
import { at, type Stand } from './where';

const RAD = Math.PI / 180, TIMBER: Paint = { scan: 'wood-planks', tint: [0.34, 0.24, 0.17], grime: 0.6, wet: 0.35 }, PLANKS: Paint = { scan: 'wood-planks', tint: [0.2, 0.15, 0.12], grime: 0.7, wet: 0.4 };
const CREAM = dyed([0.72, 0.52, 0.31], { grime: 0.35 }), PAPER: Paint = { scan: 'plain', tint: [1, 0.4, 0.075], glow: 0.3 }, IRON = plain([0.05, 0.035, 0.03], { grime: 0.5, wet: 0.4 });
/** the two cloths, by turns: red and teal */ const DYES = [plain([0.34, 0.045, 0.02], { grime: 0.35 }), plain([0.03, 0.12, 0.1], { grime: 0.35 })] as const;

/** Four posts, beams, a ridge, and the cloth over it: 15 stripes, a scalloped edge before and behind. Three lanterns and their light hang under the front beam */
export function booth(b: Block, s: Stand, n: number): void {
  const W = s.wide / 2 + 0.12, BACK = -0.2, OUT = 2, RIDGE = 0.9, EAVE = 2.42, TOP = 3.05, w = b.walls, dye = DYES[n % 2]!, stripes = 15;
  w.at(at(s, 0, 0), s.turn, () => {
    for (const x of [-W, W]) for (const z of [BACK, OUT - 0.12]) w.box([x - 0.05, 0, z - 0.05], [x + 0.05, EAVE, z + 0.05], TIMBER, { bevel: 0.01 });
    for (const z of [BACK, OUT - 0.12]) w.box([-W - 0.1, EAVE - 0.09, z - 0.04], [W + 0.1, EAVE, z + 0.04], TIMBER, { bevel: 0.01 });
    w.box([-W - 0.1, TOP - 0.1, RIDGE - 0.035], [W + 0.1, TOP - 0.03, RIDGE + 0.035], TIMBER, { bevel: 0.01 });
    for (const x of [-W, W]) { w.box([x - 0.035, EAVE - 0.09, BACK], [x + 0.035, EAVE - 0.01, OUT - 0.12], TIMBER, { bevel: 0.01 }); w.box([x - 0.03, EAVE, RIDGE - 0.03], [x + 0.03, TOP - 0.05, RIDGE + 0.03], TIMBER, { bevel: 0.008 }); }
    // (each slope sags a little between ridge and eave)
    for (const [z, way] of [[OUT + 0.12, 1], [BACK - 0.12, -1]] as const) {
      const X = (u: number): number => (u - 0.5) * way * 2 * (W + 0.14);
      cloth(w, (u, v) => [X(u), TOP + (EAVE + 0.03 - TOP) * v - Math.sin(v * Math.PI) * 0.05, RIDGE + (z - RIDGE) * v], stripes, 3, dye, { stripes: CREAM });
      for (let i = 0; i < stripes; i++) cloth(w, (u, v) => [X((i + u) / stripes), EAVE + 0.03 - v * (0.13 + 0.09 * Math.sin(u * Math.PI)), z + way * 0.012 * v], 4, 1, i % 2 ? CREAM : dye);
    }
    for (const x of [-0.95, 0, 0.95]) { const y = EAVE - 0.52, z = OUT - 0.02; w.tube([[x, EAVE - 0.05, z], [x, y + 0.32, z]], 0.006, IRON, 4); turned(w, [x, y, z], [[0.05, 0], [0.12, 0.05], [0.15, 0.15], [0.12, 0.26], [0.05, 0.31]], PAPER, 10); for (const h of [-0.02, 0.3]) turned(w, [x, y + h, z], [[0.055, 0], [0.055, 0.03], [0, 0.03]], IRON, 8); }
  });
  w.lamp({ at: at(s, 0, 0.75, 2.1), colour: [1, 0.6, 0.24], power: 52, reach: 6, kind: 'lamp' }); w.lamp({ at: at(s, 0, OUT + 0.25, 1.95), colour: [1, 0.56, 0.2], power: 26, reach: 6, kind: 'lamp' });
}
/** its posts */
export const boothSolids = (all: readonly Stand[]): Solid[] => all.flatMap((s) => [-1, 1].flatMap((k) => [-0.2, 1.88].map((z): Solid => { const [x, , v] = at(s, k * (s.wide / 2 + 0.12), z); return { x, y: FOOT + 1.2, z: v, hx: 0.06, hy: 1.2, hz: 0.06, rot: { x: 0, y: 0, z: 0, w: 1 }, tone: 'wall' }; })));

/** the wall with the line map: its middle at the foot, and which way it looks (degrees) */
const MAP = { x: -141.6, z: -40, turn: -115 } as const, HALF = 1.1;
const RED = plain([0.38, 0.026, 0.02], { wet: 0.4 }), TEAL = plain([0.016, 0.125, 0.105], { wet: 0.4 }), STOP = plain([0.62, 0.5, 0.32]);
/** two lines, metres from the panel's lower left corner. Every point is a stop */
const LINES = [[RED, [[0.14, 0.78], [0.42, 0.78], [0.62, 1], [0.86, 1], [1.1, 1.2]]], [TEAL, [[0.14, 0.3], [0.46, 0.3], [0.7, 0.54], [1.1, 0.54]]]] as const;
type W = Block['walls'];
function stroke(w: W, [x, y]: readonly [number, number], [u, v]: readonly [number, number], paint: Paint): void { const l = Math.hypot(u - x, v - y), a = -(v - y) / l * 0.022, c = (u - x) / l * 0.022; w.quad([x - a, y - c, 0.068], [u - a, v - c, 0.068], [u + a, v + c, 0.068], [x + a, y + c, 0.068], paint); }
/** a stop: a ring of the line's colour with a pale middle */
function stop(w: W, x: number, y: number, paint: Paint): void { for (const [r, z, by] of [[0.055, 0.071, paint], [0.03, 0.074, STOP]] as const) { const p = (i: number): V3 => [x + Math.cos(i * Math.PI / 4) * r, y + Math.sin(i * Math.PI / 4) * r, z]; for (const i of [0, 2, 4, 6]) w.quad([x, y, z], p(i), p(i + 1), p(i + 2), by); } }
export function lineMap(b: Block): void {
  const w = b.walls; w.at([MAP.x, FOOT, MAP.z], MAP.turn, () => {
    for (const x of [-HALF, HALF]) w.box([x - 0.09, 0, -0.09], [x + 0.09, 3.5, 0.09], TIMBER, { bevel: 0.015 });
    for (let i = 0; i < 9; i++) { const l = (HALF * 2 - 0.18) / 9, x = -HALF + 0.09 + i * l, r = Math.abs(Math.sin(i * 7.3)); w.box([x + 0.004, 0.08 + r * 0.05, -0.025 - r * 0.008], [x + l - 0.004, 3.3, 0.02 - r * 0.008], PLANKS, { bevel: 0.006 }); }
    w.box([-HALF - 0.28, 3.5, -0.26], [HALF + 0.28, 3.58, 0.34], TIMBER, { bevel: 0.015 }); w.box([-HALF, 3.3, -0.05], [HALF, 3.5, 0.05], TIMBER, { bevel: 0.01 });
    // the panel in its frame, a lit sheet of amber glass; over it an empty plate of red enamel
    const X = -0.625, Y = 1.15; w.box([X - 0.06, Y - 0.06, 0.02], [X + 1.31, Y + 1.46, 0.06], IRON, { bevel: 0.01 }); w.quad([X, Y, 0.064], [X + 1.25, Y, 0.064], [X + 1.25, Y + 1.4, 0.064], [X, Y + 1.4, 0.064], { scan: 'plain', tint: [0.58, 0.35, 0.1], glow: 0.07, grime: 0.5 });
    w.box([-0.34, 2.82, 0.02], [0.34, 3.02, 0.05], RED, { bevel: 0.012 });
    for (const [paint, points] of LINES) for (const [i, [x, y]] of points.entries()) { const next = points[i + 1]; stop(w, X + x, Y + y, paint); if (next) stroke(w, [X + x, Y + y], [X + next[0], Y + next[1]], paint); }
  });
  const t = MAP.turn * RAD; w.lamp({ at: [MAP.x + Math.sin(t) * 0.7, FOOT + 1.9, MAP.z + Math.cos(t) * 0.7], colour: [1, 0.62, 0.26], power: 3.5, reach: 4, kind: 'lamp' });
}
export const mapSolid: Solid = { x: MAP.x, y: FOOT + 1.8, z: MAP.z, hx: HALF + 0.09, hy: 1.8, hz: 0.1, rot: { x: 0, y: Math.sin(MAP.turn * RAD / 2), z: 0, w: Math.cos(MAP.turn * RAD / 2) }, tone: 'wall' };

const OCHRE = plain([0.56, 0.26, 0.035], { grime: 0.8, wet: 0.3 }), PALE = plain([0.6, 0.42, 0.18], { grime: 0.4, wet: 0.3 }), chance = (i: number, k: number): number => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Paint on stone in small flakes, `gone` of them worn away (0 to 1). `has`: is there paint, so far along and across */
function flakes(w: W, from: readonly [number, number], turn: number, long: number, wide: number, size: readonly [number, number], gone: number, paint: Paint, has: (u: number, v: number) => boolean = () => true): void {
  const n = Math.max(1, Math.round(long / size[0])), m = Math.max(1, Math.round(wide / size[1])), l = long / n, k = wide / m;
  // (wear lies in patches: neighbours go together)
  w.at([from[0], FOOT + 0.007, from[1]], turn, () => {
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const z = i * l, x = -wide / 2 + j * k, r = chance(Math.floor(i / 2) + from[0], j >> 1) * 0.6 + chance(i, j + from[1]) * 0.4; if (r < gone * 0.86 || !has(z + l / 2, x + k / 2)) continue;
      const e = (q: number): number => (chance(i * 3 + q, j) - 0.5) * k * 0.5; w.quad([x + e(0), 0, z + l + 0.002], [x + k + e(1), 0, z + l + 0.002], [x + k + e(2), 0, z], [x + e(3), 0, z], paint);
    }
  });
}
/** the platform's edge: one line all along a railing, half a metre in */
export function edgeLine(b: Block, [x, z]: readonly [number, number], [u, v]: readonly [number, number]): void { const long = Math.hypot(u - x, v - z), dx = (u - x) / long, dz = (v - z) / long; flakes(b.walls, [x - dz * 0.55, z + dx * 0.55], Math.atan2(dx, dz) / RAD, long, 0.12, [0.14, 0.04], 0.25, OCHRE); }
/** two arrows on the ground toward the barrier: a shaft and a head, whole but for a chip or two */
export function arrows(b: Block): void {
  for (const [i, [x, z]] of ([[-150.1, -37.8], [-148, -38.5]] as const).entries()) b.walls.at([x, FOOT + 0.007, z], 108.8, () => {
    const flat = (x0: number, x1: number, z0: number, z1: number, u0 = x0, u1 = x1): void => b.walls.quad([x0, 0, z1], [x1, 0, z1], [u1, 0, z0], [u0, 0, z0], PALE);
    const chip = 0.2 + i * 0.27; flat(-0.1, 0.1, 0, chip); flat(-0.1, 0.045, chip, chip + 0.05); flat(-0.1, 0.1, chip + 0.05, 0.7);
    flat(-0.012, 0.012, 0.7, 1.2, -0.275, 0.275);
  });
}
