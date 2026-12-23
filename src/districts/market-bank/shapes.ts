// The shapes of the bank at the wall stair, for a worker (src/zone/city/shapes.ts): trodden slabs with a gutter, brick walls beside the gate, tin over the lampless lane's door, and in the
// corner a tin roof with one lamp under it. The last lamp hangs before the lane's door: inside nobody hangs one.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { Shape, type Paint } from '../../look/parts/shape';
import { plain } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { lampOver, shade } from '../station-road/road';
import { walls, wallSolids } from '../station-road/walls';
import { BACKS, CORNER, FLEX, LAMP, LANE, solids, WALLS, WIRE, X0, X1, Y, Z0, Z1 } from './plan';

/** the height at which ../station-road/walls.ts builds */ const THEIRS = 250.1;
const SLAB: Paint = { scan: 'paving-granite', tint: [.6, .62, .64], wet: 1, grime: .9 }, DIRT: Paint = { scan: 'concrete-dark', tint: [.44, .42, .38], grime: 1, wet: .75 }, GUTTER = plain([.012, .018, .016], { wet: 1 });
const TINS: readonly Paint[] = [{ scan: 'roof-tin', tint: [.42, .4, .4], grime: .8, wet: .4 }, { scan: 'metal-sheet', tint: [.36, .4, .42], grime: .8, wet: .4 }, { scan: 'roof-tin', tint: [.5, .36, .28], grime: .8, wet: .4 }], BEAM: Paint = { scan: 'wood-dark', tint: [.5, .42, .34], grime: .8 };
const RED = plain([.42, .035, .02], { wet: .3, grime: .4 });

function ground(wet: Shape): void {
  // slabs of a metre and a half, each a little lighter or darker, trodden earth in the corner; the market's own paving lies 2 cm higher round the stair
  const n = 9, m = 8, w = (X1 - X0) / n, d = (Z1 - Z0) / m; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const x = X0 + i * w, z = Z0 + k * d, corner = x > CORNER.x0 - 1 && z > CORNER.z0 - .4, v = .88 + hash2(i + 31, k) * .24, q = corner ? DIRT : { ...SLAB, tint: [.6 * v, .62 * v, .64 * v] as const }; wet.quad([x, Y + .012, z + d - .012], [x + w - .012, Y + .012, z + d - .012], [x + w - .012, Y + .012, z], [x, Y + .012, z], q, { normal: [0, 1, 0], uv: [[x, -z - d], [x + w, -z - d], [x + w, -z], [x, -z]] }); }
  wet.quad([X0, Y + .006, Z1], [X1, Y + .006, Z1], [X1, Y + .006, Z0], [X0, Y + .006, Z0], GUTTER, { normal: [0, 1, 0] });
}
/** sheets of tin side by side along x, from y0 to y1, at z, seen from both sides */
function tin(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number): void {
  for (let x = x0, n = 0; x < x1; n++) { const X = Math.min(x1, x + .7 + hash2(n, 23) * .5), top = y1 - hash2(n, 24) * .25; s.box([x - .03, y0, z + (n % 2) * .03], [X + .02, top, z + (n % 2) * .03 + .025], TINS[n % 3]!, { bevel: .004 }); for (let k = x + .1; k < X; k += .17) s.tube([[k, y0 + .02, z - .004], [k, top - .02, z - .004]], .013, TINS[n % 3]!, 4); x = X; }
}
/** a lean-to over those who rest: two posts, a beam, tin that slopes to the front, and the lamp */
function shelter(s: Shape): void {
  const x0 = 196, x1 = X1 - .1, front = BACKS.z - 2, high = Y + 2.55, low = Y + 2.2;
  for (const x of [x0 + .1, x1 - .2]) s.box([x - .05, Y, front - .05], [x + .05, low, front + .05], BEAM, { skip: 'y', bevel: .008 }); s.box([x0, low - .1, front - .05], [x1, low, front + .05], BEAM, { bevel: .008 });
  for (let x = x0 - .15, n = 0; x < x1; n++) { const X = Math.min(x1 + .05, x + .85), up = (n % 2) * .02; s.quad([x, low + up - .02, front - .35], [X, low + up - .02, front - .35], [X, high + up, BACKS.z], [x, high + up, BACKS.z], TINS[(n + 1) % 3]!); s.quad([x, high + up + .02, BACKS.z], [X, high + up + .02, BACKS.z], [X, low + up, front - .35], [x, low + up, front - .35], TINS[(n + 1) % 3]!); x = X - .04; }
  // red paper over the altar, on the stair's own wall
  s.box([194.45, Y + 1.25, CORNER.z0 - .16], [194.95, Y + 1.75, CORNER.z0 - .14], RED);
}
export const bankSolids = (): Solid[] => [...solids(), ...wallSolids(WALLS).map((b) => ({ ...b, y: b.y + Y - THEIRS }))];
export const shapes: Shapes = () => {
  const s = new Shape(), wet = new Shape(); ground(wet); s.at([0, Y - THEIRS, 0], 0, () => walls(s, WALLS));
  // over the lane's door, and between the houses' backs and the brick
  tin(s, X0 + .1, BACKS.x0 + .1, Y + LANE.high, Y + LANE.top, Z1 - .12); s.box([X0 + .1, Y + LANE.high - .02, Z1 - .2], [BACKS.x0 + .1, Y + LANE.high + .18, Z1 + .02], BEAM, { bevel: .01 });
  shelter(s); lampOver(s, [LAMP[0], Y - .5, LAMP[1] - 1], Y + 2.35); for (const [x, y, z, top] of FLEX) lampOver(s, [x, y, z], top); s.tube([[...WIRE.from], [WIRE.lamp[0], WIRE.lamp[1] + .3, WIRE.lamp[2]], [...WIRE.to]], .012, plain([.01, .01, .01]), 4, true); shade(s, [...WIRE.lamp], 52, 10);
  return { look: { shapes: { 'the bank': s }, wet }, prints: [], lamps: s.lamps, solids: [], ground: { solids: bankSolids() } };
};
