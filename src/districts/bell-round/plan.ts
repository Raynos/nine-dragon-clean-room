// What stands on the bell makers' round. The ground, the houses and the gardens' pier are the city's own; ours is made out of this list (../quarter.ts), and beside it the bells (bells.ts).
// The slabs lie 2 cm over the city's ground: a district's lamps light only what the district itself has laid.
import type { Solid } from '../../core/place';
import { at, type Quarter } from '../quarter';
import { bells } from './bells';
import { ARCH, BELL, BENCHES, OVEN, POLES, ROW, TREES, WALL, WAY, Y } from './where';

const box = (x: number, z: number, high: number, hx: number, hz: number): Solid => ({ tone: 'wall', x, y: Y + high / 2, z, hx, hy: high / 2, hz });
/** the yard wall's two halves, left and right of its opening, turned as the city had it */ const wall = (): Solid[] => { const t = WALL.turn * Math.PI / 180, [a, b] = WALL.open; return [[-WALL.half, a], [b, WALL.half]].map(([from, to]) => { const m = (from! + to!) / 2; return { ...box(WALL.x + Math.cos(t) * m, WALL.z - Math.sin(t) * m, 2.95, (to! - from!) / 2, .2), rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; }); };
/** (the bell looks along x: its frame is 3.5 m long in z) */ const solids = (): Solid[] => [
  ...[-1, 1].map((e) => box(BELL.x, BELL.z + e * 1.75, 4.3, 1.05, .24)), { ...box(BELL.x, BELL.z, 2.2, .92, .92), y: Y + 1.15 + 1.1 }, ...TREES.map(([x, z, high]) => box(x, z, high, .3, .3)), ...POLES.map(([z]) => box(207.7, z, 3.6, .08, .08)),
  ...wall(), ...[ARCH.x0 + .05, ARCH.x1 - .05].map((x) => box(x, (ARCH.z0 + ARCH.z1) / 2, ARCH.high, .05, .5)),
  box(OVEN.x, OVEN.z, 2.7, .72, .72), box(OVEN.x + 2.1, OVEN.z + .1, .86, .92, .32), ...[ROW.x0 - .5, (ROW.x0 + ROW.x1) / 2, ROW.x1 + .5].map((x) => box(x, ROW.z, 1.8, .06, .3)), box(213, -147.4, 1.9, .12, .92),
];
export const QUARTER: Quarter = {
  plan: { id: 'bell-round', seed: 733, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 1.3 })), yard: 4, fronts: [] }, y: Y + .02,
  ground: [[at(205.7), at(213.7), -143, -115.6], [at(208.5), at(213.2), -163, -143], [at(208.5), at(232.4), -168, -158], [at(229), at(250), -158.2, -153], [at(247.9), at(250), -153, -139.6], [at(235.6), at(250), -139.6, -116.6], [at(205.7), at(244.4), -115.6, -112.6], [at(221.6), at(240.4), -112.6, -107]],
  rails: [], ends: [], lamps: [[212.8, -154, -90], [219.4, -166.8, 0], [246.6, -157, 0], [236.4, -119.4, 90], [236.4, -134, 90], [219.4, -113.1, 180], [206.4, -117.4, 60]],
  lines: [[210, -159.4, 230.6, -166.4, 4.6], [234, -154, 249, -157, 4.6], [236.2, -138.6, 249.4, -134.4, 5], [236.2, -117.4, 248.6, -124, 5]],
  goods: [['stall', 242.4, -157.4, 0, 23], ['stall', 212.8, -156.8, -90, 29], ['crates', 244.8, -157.6, 0, 37], ['basket', 234.6, -157.6, 0, 9], ['carton', 213, -145.4, 20, 12], ['pot', 226.2, -167.2, 0, 47], ['pot', 215.6, -167.2, 0, 51], ['cart', 217.6, -166.4, 80, 45], ['basket', 236.2, -128, 0, 13]],
  benches: BENCHES, things: [['tea-counter', 236.7, -126, 90], ['rope-coils', 206.6, -138.4, 20], ['hamper', 212.9, -152.4, 15]],
  more: bells, also: solids,
};
