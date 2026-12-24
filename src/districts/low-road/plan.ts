// What stands on the low road's western half. The ground, the tower's wall and the pillars are the city's own; what is ours is made out of this list (../quarter.ts): slabs, lamps along the tower's
// wall, four stalls with their backs to it, at both ends a rack of lent lanterns, and those who make them (makers.ts).
// The slabs lie 2 cm over the city's ground: a district's lamps light only what the district itself has laid.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { lanterns } from '../../look/doors/fronts';
import type { Paint } from '../../look/parts/shape';
import { at, type Piece, type Quarter } from '../quarter';
import { makers, solids } from './makers';
import { RACKS, STALLS, WAY, Y, atWall } from './where';

const WOOD: Paint = { scan: 'wood-dark', tint: [.62, .44, .3], grime: .6, wet: .3 }, RED: Paint = { scan: 'plaster-pink', tint: [1.05, .18, .11], wet: .7, grime: .6 };
const slabs = (x0: number, x1: number, z0: number, z1: number): Piece => [at(x0), at(x1), z0, z1], wall = (deg: number, out: number, turn = deg) => [...atWall(deg, out), turn] as const;
/** a rack: a frame of posts under a little roof, and on three wires the lanterns that are in, some of them out */
function racks({ walls: s }: Block): void {
  for (const [i, [[ax, az], [bx, bz], side]] of RACKS.entries()) {
    const long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, front = Math.cos((side - turn) * Math.PI / 180) > 0 ? 1 : -1;
    s.at([ax, Y, az], turn, () => {
      for (const x of [0, long / 2, long]) { s.box([x - .06, 0, -.06], [x + .06, 2.95, .06], WOOD, { bevel: .01 }); s.box([x - .05, 0, -.3], [x + .05, .09, .3], WOOD, { bevel: .01 }); }
      s.box([-.2, 2.9, -.34], [long + .2, 2.99, .38], RED, { bevel: .02 }); s.box([-.26, 2.99, -.24], [long + .26, 3.06, .28], WOOD, { bevel: .02 }); s.box([0, .52, -.03], [long, .6, .03], WOOD, { bevel: .01 });
      for (const [k, up] of [1.34, 2.06, 2.78].entries()) lanterns(s, [.08, up, front * .1], [long - .08, up, front * .1], { seed: 31 + i * 7 + k * 5, count: 6 });
      s.lamp({ at: [long / 2, 1.9, front * 1], colour: [1, .5, .22], power: 26, reach: 9, kind: 'lamp' });
    });
  }
}
const rackSolids = (): Solid[] => RACKS.map(([[ax, az], [bx, bz]]) => { const t = Math.atan2(-(bz - az), bx - ax) / 2; return { tone: 'wall', x: (ax + bx) / 2, y: Y + 1.5, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + .1, hy: 1.5, hz: .16, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; });

export const QUARTER: Quarter = {
  plan: { id: 'low-road', seed: 641, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 2 })), yard: 4, fronts: [] }, y: Y,
  ground: [/* (the passage from the bank's gate) */ slabs(-50.9, -41, 46.8, 53.4), slabs(-41, -14, 45, 57), slabs(-14, 28, 51, 62), slabs(-19, -3.6, 62, 70), slabs(15.4, 27.4, 62, 70.6), slabs(28, 50, 50, 57.8), slabs(50, 72, 50, 57.4), slabs(57.4, 69, 43.6, 50), slabs(31, 39.6, 43, 50), slabs(66, 91, 57.4, 63), slabs(77.6, 104, 53.6, 57.4), slabs(92.6, 104, 44, 53.6)],
  rails: [], ends: [],
  // (along the tower's wall, and where the wall turns away from the road on the pillars' side)
  lamps: [wall(-41, .5), wall(-29, .5), wall(-10.8, .5), wall(6.2, .5), wall(20, .5), wall(33, .5), [40.4, 56.9, 180], [52, 50.8, 0], [66.6, 56.9, 60], [76.4, 62.6, 180], [86, 54, 0], [97, 57, 180], [101.6, 44.8, 0], [16, 69.6, 135]],
  lines: [[-46.4, 46.9, -45.6, 53.2, 4.3], [-19.4, 58.4, -13.4, 53.6, 4.6], [28.4, 58.6, 33, 45.2, 5]],
  goods: [
    ...STALLS.map((deg, i) => ['stall', ...wall(deg, 1.15), [22, 27, 32, 29][i]!] as const), ['crates', ...wall(-11.7, .7), 34], ['crates', ...wall(7.4, .7), 38], ['carton', ...wall(-2.6, .8), 6], ['basket', ...wall(4.8, 1), 9], ['basket', ...wall(-9.6, .8), 13], ['gas', ...wall(12.6, .5), 4],
    ['crates', 26.4, 69.4, 210, 42], ['crates', 25.6, 69.9, 170, 44], ['carton', 17, 70, 30, 10], ['cart', 43.4, 53.2, 96, 46], ['pot', -37.4, 50.7, 0, 48], ['pot', 94, 48.6, 0, 52], ['carton', 80.4, 53.9, 12, 15],
  ],
  benches: [[...wall(16, .8)], [-10.6, 60.6, 90], [87.6, 54.4, 0]], things: [['tea-counter', ...wall(24, 1.1)], ['jute-sack', 27, 68.4, 20], ['loading-basket', 41, 56.4, 180], ['hamper', ...wall(-17.6, .9)]],
  more: (b) => { racks(b); makers(b); }, also: () => [...rackSolids(), ...solids()],
};
