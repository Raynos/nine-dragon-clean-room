// The bridge from Dragon Gate Square to West Market: planks over the city's plain slab, and a rope railing on both sides. The market draws the
// western half; whoever draws the square can take the eastern one with the same call: drawBridge(b, EAST), and bridgeRails(EAST) for its solids.
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { ropeRail, roofedStall, sacks, yoke } from './made';
import { SHELF } from './where';

type P = readonly [x: number, z: number];
/** from the middle of its way to its rails */
export const HALF_WIDE = 3.72;
export const WEST: readonly P[] = [[-212.4, 138.7], [-195.7, 142.35], [-151.5, 142], [-136, 142]], EAST: readonly P[] = [[-136, 142], [-100.5, 142], [-47.2, 139.85], [-33.5, 149.9]];
const legs = (way: readonly P[]): { p: P; long: number; turn: number; first: boolean; gate: boolean }[] => way.slice(1).map((q, i) => { const p = way[i]!; return { p, long: Math.hypot(q[0] - p[0], q[1] - p[1]), turn: Math.atan2(-(q[1] - p[1]), q[0] - p[0]) * 180 / Math.PI, first: !i, gate: p === WEST[0] }; });
/** how far from a leg's beginning its rails start: at the gate he passes beside them */
const inset = (l: { gate: boolean; first: boolean }): number => (l.gate ? 1.6 : 0);
/** what carries it, as the city has it: middle, length, turn in degrees, and how deep it is. The planks above follow the same line */
const SIDES = [{ x: -204.22, z: 140.45, long: 17.7, turn: -12.6, deep: .9 }, { x: -173.54, z: 142.19, long: 44.1, turn: .5, deep: 5 }, { x: -143.75, z: 142, long: 15.5, turn: 0, deep: 5 }, { x: -118.25, z: 142, long: 35.5, turn: 0, deep: 5 }, { x: -73.84, z: 140.92, long: 53.4, turn: 2.31, deep: 5 }, { x: -40.23, z: 144.83, long: 17.1, turn: -35.66, deep: .9 }] as const;
/** The city's bare concrete along both sides gets an edge of timber, and where it is a girder, red iron over it: chords, posts and a cross in every bay */
function girder(b: Block, g: (typeof SIDES)[number]): void {
  const s = b.walls, TIMBER: Paint = { scan: 'wood-planks', tint: [.5, .4, .32], wet: .4, grime: .85 }, RED: Paint = { scan: 'metal-flaking', tint: [.62, .24, .18], wet: .35, grime: .75 };
  b.at([g.x, SHELF, g.z], g.turn, () => {
    for (const k of [-1, 1]) {
      const bar = (from: number, to: number, down: number, up: number, out: number, paint: Paint): void => s.box([from, down, k > 0 ? 3.95 : -4 - out], [to, up, k > 0 ? 4 + out : -3.95], paint), a = -g.long / 2, z = g.long / 2, n = Math.round(g.long / 4.6), bay = g.long / n;
      bar(a, z, -.34, .01, .16, TIMBER); if (g.deep < 2) { bar(a, z, -.95, -.34, .07, TIMBER); for (let i = 0; i <= n; i++) bar(a + i * bay - .1, a + i * bay + .1, -1.1, -.02, .2, TIMBER); continue; }
      bar(a, z, -.75, -.4, .2, RED); bar(a, z, -g.deep - .05, -g.deep + .4, .2, RED);
      for (let i = 0; i <= n; i++) { const x = a + i * bay; bar(x - .15, x + .15, -g.deep, -.4, .16, RED); if (i < n) for (const [p, q] of [[-g.deep + .4, -.7], [-.7, -g.deep + .4]] as const) s.tube([[x, p, k * 4.07], [x + bay, q, k * 4.07]], .075, RED, 5); }
    }
  });
}
export function drawBridge(b: Block, way: readonly P[]): void {
  const s = b.walls, r = dice(77 + way.length + Math.round(way[0]![0]));
  for (const [i, l] of legs(way).entries()) b.at([l.p[0], SHELF, l.p[1]], l.turn, () => {
    for (let x = l.gate ? -.75 : 0; x < l.long; x += .42) { const k = .75 + r() * .45, e = (r() - .5) * .1; s.box([x, .012, -HALF_WIDE - .36 + e], [Math.min(l.long + .1, x + .4), .05 + r() * .008, HALF_WIDE + .36 + e], { scan: 'wood-planks', tint: [1.2 * k, .98 * k, .76 * k], wet: .5, grime: .6, turn: true }, { skip: 'y' }); }
    for (const z of [-1, 1]) s.at([inset(l), .04, z * HALF_WIDE], 0, () => ropeRail(s, l.long - inset(l), 3 + i * 5 + z)); });
  SIDES.filter((g) => (g.x < -136) === (way === WEST)).forEach((g) => girder(b, g));
}
/** its railings as solid things: middle, half sizes, turn in degrees */
export const bridgeRails = (way: readonly P[]): { at: [number, number, number]; half: [number, number, number]; turn: number }[] => legs(way).flatMap((l) => [-1, 1].map((k) => { const t = l.turn * Math.PI / 180, u = (l.long + inset(l)) / 2, v = k * HALF_WIDE; return { at: [l.p[0] + Math.cos(t) * u + Math.sin(t) * v, SHELF, l.p[1] - Math.sin(t) * u + Math.cos(t) * v], half: [(l.long - inset(l)) / 2, .58, .07], turn: l.turn }; }));
/** half way over, close to the southern railing: a tea stall where porters put their poles down. 5 m stay free beside it */
export const REST = { x: -85, z: 142.75 } as const;
export function bridgeRest(b: Block): void {
  b.at([REST.x, SHELF + .06, REST.z], 180, () => { roofedStall(b, { seed: 307, wide: 2.4, cloth: 'teal', sells: 'tea', ground: SHELF, reach: 1.5 }); b.draw('basket', [1.9, 0, .1], 0, { seed: 5 }); });
  b.at([REST.x - 3.4, SHELF + .06, REST.z + .1], 8, () => yoke(b, { seed: 71 })); b.at([REST.x + 4, SHELF + .06, REST.z + .1], 180, () => sacks(b, { wide: 2, high: 2, seed: 73 }));
}
