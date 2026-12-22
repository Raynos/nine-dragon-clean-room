// The bridge from Dragon Gate Square to West Market: planks over the city's plain slab, and a rope railing on both sides. The market draws the
// western half; whoever draws the square can take the eastern one with the same call: drawBridge(b, EAST), and bridgeRails(EAST) for its solids.
import type { Block } from '../../look/kit/block';
import { dice } from '../../look/stand/street';
import { ropeRail, roofedStall, sacks, yoke } from './made';
import { SHELF } from './where';

type P = readonly [x: number, z: number];
/** from the middle of its way to its rails */
export const HALF_WIDE = 3.72;
export const WEST: readonly P[] = [[-212.4, 138.7], [-196, 142], [-136, 141.2]], EAST: readonly P[] = [[-136, 141.2], [-47.4, 140.1], [-33.5, 149.9]];
const legs = (way: readonly P[]): { p: P; long: number; turn: number; first: boolean; gate: boolean }[] => way.slice(1).map((q, i) => { const p = way[i]!; return { p, long: Math.hypot(q[0] - p[0], q[1] - p[1]), turn: Math.atan2(-(q[1] - p[1]), q[0] - p[0]) * 180 / Math.PI, first: !i, gate: p === WEST[0] }; });
/** how far from a leg's beginning its rails start: at the gate he passes beside them */
const inset = (l: { gate: boolean; first: boolean }): number => (l.gate ? 1.6 : 0);
export function drawBridge(b: Block, way: readonly P[]): void {
  const s = b.walls, r = dice(77 + way.length + Math.round(way[0]![0]));
  for (const [i, l] of legs(way).entries()) b.at([l.p[0], SHELF, l.p[1]], l.turn, () => {
    for (let x = l.gate ? -.75 : 0; x < l.long; x += .42) { const k = .75 + r() * .45, e = (r() - .5) * .1; s.box([x, .012, -HALF_WIDE - .36 + e], [Math.min(l.long + .1, x + .4), .05 + r() * .008, HALF_WIDE + .36 + e], { scan: 'wood-planks', tint: [1.2 * k, .98 * k, .76 * k], wet: .5, grime: .6, turn: true }, { skip: 'y' }); }
    for (const z of [-1, 1]) s.at([inset(l), .04, z * HALF_WIDE], 0, () => ropeRail(s, l.long - inset(l), 3 + i * 5 + z)); });
}
/** its railings as solid things: middle, half sizes, turn in degrees */
export const bridgeRails = (way: readonly P[]): { at: [number, number, number]; half: [number, number, number]; turn: number }[] => legs(way).flatMap((l) => [-1, 1].map((k) => { const t = l.turn * Math.PI / 180, u = (l.long + inset(l)) / 2, v = k * HALF_WIDE; return { at: [l.p[0] + Math.cos(t) * u + Math.sin(t) * v, SHELF, l.p[1] - Math.sin(t) * u + Math.cos(t) * v], half: [(l.long - inset(l)) / 2, .58, .07], turn: l.turn }; }));
/** half way over, close to the southern railing: a tea stall where porters put their poles down. 5 m stay free beside it */
export const REST = { x: -85, z: 142.75 } as const;
export function bridgeRest(b: Block): void {
  b.at([REST.x, SHELF + .06, REST.z], 180, () => { roofedStall(b, { seed: 307, wide: 2.4, cloth: 'teal', sells: 'tea', ground: SHELF, reach: 1.5 }); b.draw('basket', [1.9, 0, .1], 0, { seed: 5 }); });
  b.at([REST.x - 3.4, SHELF + .06, REST.z + .1], 8, () => yoke(b, { seed: 71 })); b.at([REST.x + 4, SHELF + .06, REST.z + .1], 180, () => sacks(b, { wide: 2, high: 2, seed: 73 }));
}
