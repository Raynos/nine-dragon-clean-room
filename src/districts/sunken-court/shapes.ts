// The sunken court's shapes, for a worker (src/zone/city/shapes.ts): the tower's own pale stone, bronze and jade, a floor that never quite dries, plain benches, and the back of it all one screen.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import type { Shapes } from '../../zone/city/shapes';
import { BRASS, BRONZE, FOOT, JADE, PALE, STONE, nine } from '../new-tower/foot';
import { Y } from '../new-tower/plan';
import { BENCHES, COPING, FOOT_Z, LAMPS, LOW, MID, RISE, SCREEN, SEAT, STAIR, WALL, X, Z, solids } from './plan';

const WARM = [1, .64, .32] as const, WET: Paint = { ...STONE, tint: [.62, .62, .6], wet: 1, grime: .45 }, SLAB: Paint = { ...STONE, tint: [.86, .84, .78], grime: .3 }, TILE: Paint = { scan: 'tile-white', tint: [.8, .8, .74], wet: .5, grime: .45 }, WOOD: Paint = { scan: 'wood-planks', tint: [.62, .4, .22], wet: .5, grime: .4 }, IRON: Paint = { scan: 'plain', tint: [.05, .055, .058], metal: .7, wet: .4, grime: .4 };
/** the mark the water has left on the walls, and what lies in the drain */
const SCUM: Paint = { scan: 'plain', tint: [.16, .15, .1], wet: .8, grime: .5 }, GLASS: Paint = { scan: 'plain', tint: [.012, .014, .018], wet: 1, grime: .1 }, LAMP: Paint = { scan: 'plain', tint: [1, .72, .4], glow: .4 };

function floor(s: Shape, wet: Shape): void {
  const r = dice(1909), [x0, x1] = X, [z0, z1] = Z; s.box([x0 - WALL, LOW - .55, z0 - .1], [x1 + WALL, LOW - .02, z1 + WALL], PALE);
  // slabs a man's length wide, some wetter than others; and a drain down the aisle
  const nx = 10, nz = 7; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, c = z0 + (z1 - z0) * k / nz, d = z0 + (z1 - z0) * (k + 1) / nz, low = r() < .42; wet.quad([a + .012, LOW + .004, d - .012], [b - .012, LOW + .004, d - .012], [b - .012, LOW + .004, c + .012], [a + .012, LOW + .004, c + .012], low ? WET : SLAB, { u0: a, v0: -d }); }
  s.box([MID - .16, LOW - .02, FOOT_Z + .1], [MID + .16, LOW + .008, z1 - .2], IRON, { skip: 'y' }); for (let z = FOOT_Z + .2; z < z1 - .3; z += .16) s.box([MID - .15, LOW + .008, z], [MID + .15, LOW + .018, z + .07], BRONZE, { skip: 'y' });
}
function walls(s: Shape): void {
  const [x0, x1] = X, [z0, z1] = Z, top = Y + COPING, line = LOW + 1.02;
  // each wall from inside: tiles up to the street, the water's mark along them, a coping of granite
  const wall = (long: number, draw: () => void, at: V3, turn: number): void => s.at(at, turn, () => { s.box([-long / 2, LOW - .5, -WALL], [long / 2, top, 0], TILE, { skip: 'y' }); s.box([-long / 2, LOW, 0], [long / 2, LOW + .16, .05], FOOT, { skip: 'zy', bevel: .01 }); s.box([-long / 2, line, 0], [long / 2, line + .05, .004], SCUM, { skip: 'z' }); s.box([-long / 2 - .02, top, -WALL - .06], [long / 2 + .02, top + .1, .08], FOOT, { bevel: .02 }); s.box([-long / 2, Y - .95, -WALL - .06], [long / 2, Y - .8, -WALL], BRONZE); draw(); });
  const deep = z1 - z0, wide = x1 - x0; for (const [x, turn] of [[x0, 90], [x1, -90]] as const) wall(deep, () => { for (const q of [-deep / 2 + .9, deep / 2 - .9]) s.box([q - .16, LOW, 0], [q + .16, top, .09], PALE, { skip: 'zyY', bevel: .01 }); }, [x, 0, (z0 + z1) / 2], turn);
  wall(wide, () => { for (const q of [-6.9, -4.9, 4.9, 6.9]) s.box([q - .16, LOW, 0], [q + .16, top, .09], PALE, { skip: 'zyY', bevel: .01 }); }, [MID, 0, z1], 180);
  // under the street: the bridge's own side, tiled as far as one can touch it, and a pipe that drips
  s.box([x0, LOW, z0 - .06], [x1, Y - .1, z0], TILE, { skip: 'zyY' }); s.box([x0, line, z0], [x1, line + .05, z0 + .004], SCUM, { skip: 'z' }); s.tube([[x0 + .1, LOW + 1.2, z0 + .1], [STAIR.x[0] - .5, LOW + 1.16, z0 + .1], [STAIR.x[0] - .42, LOW + .3, z0 + .1]], .05, BRONZE, 8);
  // what holds it: four arms from the bridge's foot out under the floor
  for (const x of [x0 + .6, x0 + 5.4, x1 - 5.4, x1 - .6]) { s.tube([[x, Y - 4.7, z0], [x, LOW - .5, z1 - 1.4]], .16, JADE, 8); s.box([x - .14, LOW - .9, z0], [x + .14, LOW - .5, z1 + .2], JADE); }
}
function stair(s: Shape): void {
  const [a, b] = STAIR.x; s.box([a, Y - .3, Z[0] - .32], [b, Y + .012, STAIR.z], STONE);
  for (let i = 0; i < STAIR.steps - 1; i++) { const z = STAIR.z + i * STAIR.deep, y = Y - RISE * (i + 1); s.box([a, LOW, z], [b, y, z + STAIR.deep], STONE, { skip: 'yz' }); s.box([a, y - .02, z + STAIR.deep - .05], [b, y + .006, z + STAIR.deep + .004], BRASS); }
  s.box([a, Y - RISE, STAIR.z - .02], [b, Y + .012, STAIR.z + .004], BRASS);
  for (const x of [a - .09, b + .09]) { const p = (z: number, up: number): V3 => [x, Math.max(LOW, Math.min(Y, Y - (z - STAIR.z) / STAIR.deep * RISE)) + up, z]; s.box([x - .09, LOW, Z[0]], [x + .09, Y - .02, STAIR.z + .1], PALE); s.quad([x - .001, LOW, FOOT_Z], [x - .001, LOW, STAIR.z], [x - .001, Y, STAIR.z], [x - .001, LOW + .05, FOOT_Z], PALE); s.quad([x + .001, LOW, STAIR.z], [x + .001, LOW, FOOT_Z], [x + .001, LOW + .05, FOOT_Z], [x + .001, Y, STAIR.z], PALE);
    s.tube([p(Z[0] + .02, .92), p(STAIR.z, .92), p(FOOT_Z, .92), [x, LOW + .84, FOOT_Z + .34]], .028, BRONZE, 8); for (const z of [Z[0] + .06, STAIR.z + .75, STAIR.z + 1.65, FOOT_Z]) s.tube([p(z, 0), p(z, .92)], .02, JADE, 6); }
}
function benches(s: Shape): void {
  for (const [a, b, z] of BENCHES) { for (const x of [a + .5, (a + b) / 2, b - .5]) s.box([x - .13, LOW, z - .17], [x + .13, LOW + SEAT - .06, z + .17], PALE, { skip: 'yY', bevel: .015 }); for (const q of [-.145, 0, .145]) s.box([a, LOW + SEAT - .06, z + q - .062], [b, LOW + SEAT, z + q + .062], WOOD, { bevel: .01 }); }
}
/** a dark pane as large as a house front, in a bronze frame on four posts, with the tower's own sign over it */
function screen(s: Shape): void {
  const { from, to, z, wide } = SCREEN, a = MID - wide / 2, b = MID + wide / 2; for (const x of [a + .4, a + wide / 3, b - wide / 3, b - .4]) s.box([x - .09, LOW, z + .06], [x + .09, from, z + .24], JADE, { skip: 'yY' });
  s.box([a - .18, from - .18, z], [b + .18, to + .18, z + .3], IRON, { bevel: .03 }); s.box([a - .18, from - .18, z - .06], [b + .18, from, z], BRONZE, { bevel: .012 }); s.box([a - .18, to, z - .06], [b + .18, to + .18, z], BRONZE, { bevel: .012 }); for (const x of [a - .18, b]) s.box([x, from, z - .06], [x + .18, to, z], BRONZE, { bevel: .012 });
  // six panes of dark glass, each a finger's breadth from the next
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const x0 = a + wide * i / 3 + .015, x1 = a + wide * (i + 1) / 3 - .015, y0 = from + (to - from) * k / 2 + .015, y1 = from + (to - from) * (k + 1) / 2 - .015; s.quad([x1, y0, z - .012], [x0, y0, z - .012], [x0, y1, z - .012], [x1, y1, z - .012], GLASS); }
  s.at([MID, to + .62, z + .14], 180, () => nine(s, 0, 0, 0, .34, BRASS)); s.box([MID - .03, to + .16, z + .1], [MID + .03, to + .3, z + .18], BRONZE); for (const x of [a - .5, b + .5]) { s.tube([[x, LOW, z + .1], [x, to - .6, z + .1]], .05, JADE, 8); s.at([x, to - .5, z + .02], 180, () => { s.tube([[0, 0, .05], [0, 0, .2], [0, 0, .36]], .13, BRONZE, 12, true); s.tube([[0, 0, .361], [0, 0, .37]], .11, IRON, 12, true); }); }
}
export const shapes: Shapes = () => {
  const s = new Shape(), wet = new Shape(); floor(s, wet); walls(s); stair(s); benches(s); screen(s);
  for (const [x, z, turn] of LAMPS) s.at([x, 0, z], turn, () => { s.box([-.16, LOW + 1.22, 0], [.16, LOW + 1.62, .08], BRONZE, { bevel: .012 }); s.quad([-.12, LOW + 1.26, .084], [.12, LOW + 1.26, .084], [.12, LOW + 1.58, .084], [-.12, LOW + 1.58, .084], LAMP); s.lamp({ at: [0, LOW + 1.5, .7], colour: WARM, power: 34, reach: 8, kind: 'lamp' }); });
  return { look: { shapes: { 'sunken-court': s }, wet }, lamps: s.lamps, prints: [], solids: [], ground: { solids: solids() } };
};
