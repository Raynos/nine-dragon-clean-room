// Where everything stands on Engine Row, by hand: the boards and the rock, the engines, the yard under engine five, and what people keep by their doors here:
// all of it tied, weighted or with a lid on.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { line } from '../../look/green/washing';
import { facade } from '../../look/street/dress';
import { dice } from '../../look/stand/street';
import { IRON, OCHRE, RED, WOOD, mast } from './engine';
import { HOUSES } from './plan';
import { BACK, BRAKE, ENGINES, FIVE, GATE, ROAD, SHELF, type V2 } from './where';

const STONE: Paint = { scan: 'concrete-stained', tint: [1, .93, .82], wet: .15, grime: .7 }, ROCK: Paint = { scan: 'paving-blocks', tint: [.92, .82, .7], wet: .15, grime: .6 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.98, .8, .6], wet: .15, grime: .5 }, BRICK: Paint = { scan: 'paving-blocks', tint: [1.1, .62, .46], wet: .15, grime: .8 };
/** the ground: planks where one walks, worn stone behind them and in the yard */
export function paving(wet: Shape): void {
  const r = dice(77), cell = 2.4;
  for (let z = -170; z < -84; z += cell) for (let x = -250; x < -221; x += cell) {
    const edge = z < -109 ? -222.8 : z < -104 ? -223.2 : z < -99.5 ? -223.7 : z < -95 ? -224.6 : z < -91 ? -225.8 : -229.2, x1 = Math.min(x + cell, edge), z1 = Math.min(z + cell, -88); if (x1 - x < .1 || z1 - z < .1) continue;
    const k = .84 + r() * .3, by = x > -228.6 ? BOARDS : ROCK, y = ROAD + .012; wet.quad([x, y, z1], [x1, y, z1], [x1, y, z], [x, y, z], { ...by, tint: [by.tint![0] * k, by.tint![1] * k, by.tint![2] * k] }, { u0: Math.floor(r() * 5), v0: Math.floor(r() * 5) });
  }
}
/** walls of stone, breast high, with a coping: round the yard and at the south end */
function parapet(s: Shape, a: V2, b: V2): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI;
  s.at([(a[0] + b[0]) / 2, SHELF, (a[1] + b[1]) / 2], turn, () => { s.box([-long / 2, 0, -.18], [long / 2, 1.18, .18], BRICK); s.box([-long / 2 - .05, 1.18, -.26], [long / 2 + .05, 1.32, .26], STONE, { bevel: .03 }); });
}
/** the alleys between the houses, each shut by a wall a little back from the fronts */
export const ALLEYS = [/* (beside the shutter at the north end, so that nobody walks round it) */ { x: -229, z: -161.5, half: 1.85 }, { x: -231, z: -145.15, half: 2.1 }, { x: -230.6, z: -132.45, half: .5 }] as const;
/** barrels of grease, with a stone on every lid */
export const BARRELS: readonly V2[] = [[-228.1, -120.4], [-228.8, -120.9], [-238.2, -109.6], [-238.9, -110.3], [-238.1, -110.6], [-229.2, -99.6], [-230, -99.3], [-240.6, -118]];
/** canvas on frames, sewn for the wheels, in the yard */
export const SAILS: readonly V2[] = [[-239.8, -113.2], [-239.8, -115.6]];

/** what hangs over the street: work shirts and towels, pegged at every corner because of the gusts */
const WASH = ['shirt', 'towel', 'check', 'vest', 'towel', 'jacket'] as const;
export function byHand(b: Block): void {
  const s = b.walls;
  for (const e of ENGINES) s.at([e.x, ROAD, e.z], e.turn, () => mast(s, e.n, e === FIVE));
  for (const line of BACK) line.slice(1).forEach((q, i) => parapet(s, line[i]!, q));
  // the free sides of the houses: north of the first, over the alley, and to the yard
  for (const [i, h] of HOUSES.entries()) for (const south of [true, false]) { const z = south ? h.south + .06 : h.north - .06; if (i === 1 && south || i === 2 && !south) continue; const near = h.x - .1, far = h.x - h.deep * .92; facade(b, { left: [south ? far : near, z], right: [south ? near : far, z], from: SHELF + .1, top: h.top, seed: 31 + i * 2 + (south ? 1 : 0), reach: .6 }); }
  for (const a of ALLEYS) b.at([a.x, SHELF, a.z], 90, () => { s.box([-a.half, 0, -.15], [a.half, 3.4, .15], BRICK); s.box([-a.half, 3.4, -.24], [a.half, 3.55, .24], STONE); if (a.half > 1) { b.draw('door', [0, .05, .16], 0, { seed: 5, wide: 1.2, high: 2.4 }); s.lamp({ at: [0, 2.9, .8], colour: [1, .68, .38], power: 24, reach: 7, kind: 'lamp' }); } });
  // the sheds' ground slab is the city's and sticks out a foot all round: a stone kerb over it
  s.box([-235.55, SHELF - .05, -107.25], [-229.65, SHELF + .135, -99.95], STONE, { bevel: .03 });
  // the bolted gate to the deck behind the sixth engine: bars, and a bolt as thick as an arm
  b.at([GATE.x, SHELF, GATE.z], 90, () => { const w = GATE.wide / 2; for (const e of [-w, w]) s.box([e - .14, 0, -.14], [e + .14, 2.7, .14], RED, { bevel: .03 }); for (let x = -w + .3; x < w - .1; x += .24) s.tube([[x, .1, 0], [x, 2.45, 0]], .028, IRON, 5); for (const h of [.14, 1.2, 2.45]) s.box([-w, h - .05, -.045], [w, h + .05, .045], IRON); s.tube([[-1.1, 1.36, .12], [1.1, 1.36, .12]], .07, OCHRE, 8, true); for (const x of [-.8, .8]) s.box([x - .1, 1.22, .02], [x + .1, 1.5, .22], IRON, { bevel: .02 }); });
  // where the brake's lever stands, and the cable to its engine
  b.at([BRAKE.x, ROAD, BRAKE.z], BRAKE.turn, () => { s.box([-.42, 0, -.3], [.42, .16, .3], STONE, { bevel: .02 }); for (const e of [-.2, .2]) s.box([e - .05, .16, -.22], [e + .05, .72, .22], IRON, { bevel: .02 }); });
  s.tube([[BRAKE.x, ROAD + .3, BRAKE.z], [FIVE.x + 1.6, ROAD + .24, FIVE.z - 1.2], [FIVE.x + .6, ROAD + .8, FIVE.z]], .035, IRON, 6);
  for (const [i, [x, z]] of BARRELS.entries()) b.at([x, ROAD, z], i * 47, () => { s.tube([[0, 0, 0], [0, .86, 0]], .3, i % 3 ? RED : { scan: 'metal-green', tint: [.8, 1, .9], grime: .7 }, 14, true); for (const h of [.06, .43, .8]) s.tube([[0, h - .02, 0], [0, h + .02, 0]], .32, IRON, 14, true); s.box([-.15, .87, -.12], [.13, 1.02, .13], STONE, { bevel: .05 }); });
  for (const [i, [x, z]] of SAILS.entries()) b.at([x, ROAD, z], 90 + i * 6, () => { for (const e of [-1, 1]) s.tube([[e * 1, 0, .3], [e * 1, 2.1, 0]], .05, WOOD, 6); s.tube([[-1.05, 2.05, 0], [1.05, 2.05, 0]], .05, WOOD, 6); for (const k of [1, -1]) s.quad([-.95 * k, .35, .26], [.95 * k, .35, .26], [.95 * k, 2, .03], [-.95 * k, 2, .03], { scan: 'plain', tint: i ? [.62, .22, .14] : [.78, .7, .54] }); });
  // what sells and what waits by the rail. Every cloth is lashed, no pot stands without a lid
  for (const [z, seed, wide] of [[-156, 11, 2.4], [-150.4, 23, 2.2], [-136.4, 37, 2.6]] as const) b.draw('stall', [-223.6, ROAD, z], -90, { seed, wide, out: .8 });
  for (const [name, x, z, turn, seed] of [['crates', -228.6, -148.4, 90, 3], ['basket', -228.5, -140.2, 0, 5], ['gas', -228.5, -133.8, 0, 2], ['pot', -228.6, -127, 0, 4], ['pot', -228.6, -122.2, 0, 7], ['cart', -237.4, -119.6, 80, 6], ['crates', -229.4, -108, 0, 8], ['pot', -223.9, -122.4, 0, 9], ['basket', -224.1, -131.2, 0, 10], ['gas', -229.5, -102, 0, 11], ['pot', -229.4, -104.6, 0, 12]] as const) b.draw(name, [x, ROAD, z], turn, { seed });
  // lines from the roofs to posts at the rail: washing on the short days, lanterns after dark
  for (const [z, what] of [[-158, 'line'], [-151, 'lanterns'], [-142, 'line'], [-134.6, 'lanterns'], [-124, 'line']] as const) { const post: V3 = [-223.35, ROAD, z]; s.tube([post, [post[0], ROAD + 4.6, z]], .06, RED, 8, true); if (what === 'lanterns') b.draw(what, [-229.1, ROAD + 5, z], 0, { seed: Math.round(-z), to: [5.7, -.5, 0], open: true }); else line(b.washing, b.walls, [-229.1, ROAD + 5, z], [-223.4, ROAD + 4.5, z], { seed: Math.round(-z), near: b.distant ? 0 : 1, only: WASH, smooth: .6 }); }
  for (const z of [-154.4, -144.9, -130, -101.8]) b.draw('lampPost', [z < -109 ? -223.5 : -224.5, ROAD, z], -90, { seed: Math.round(-z), open: true });
  for (const [x, z, k] of [[-233, -156, 0], [-234, -150, 1], [-232.6, -140, 1], [-235, -135, 0], [-233, -128, 0], [-232.4, -104, 1]] as const) b.draw(k ? 'cistern' : 'aerial', [x, 456.65, z], 20, { seed: Math.round(-x - z) });
}
