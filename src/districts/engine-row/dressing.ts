// Where everything stands on Engine Row, by hand: the boards and the rock, the engines, the yard under engine five, and what people keep by their doors here:
// all of it tied, weighted or with a lid on.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import type { Green, RGB } from '../../look/green/green';
import { hang, line, type Piece } from '../../look/green/washing';
import { wire } from '../../look/things/make';
import { facade } from '../../look/street/dress';
import { dice } from '../../look/stand/street';
import { IRON, OCHRE, RED, WOOD, mast } from './engine';
import { STAND } from './keepers';
import { HOUSES } from './plan';
import { BACK, BRAKE, DRUM, ENGINES, FIVE, GATE, MOUTH, ROAD, SHELF, type V2 } from './where';

const STONE: Paint = { scan: 'concrete-stained', tint: [1, .93, .82], wet: .15, grime: .7 }, ROCK: Paint = { scan: 'paving-blocks', tint: [.92, .82, .7], wet: .15, grime: .6 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.98, .8, .6], wet: .15, grime: .5 }, BRICK: Paint = { scan: 'paving-blocks', tint: [1.1, .62, .46], wet: .15, grime: .8 };
/** the ground: planks where one walks, worn stone behind them and in the yard */
export function paving(wet: Shape): void {
  const r = dice(77), cell = 2.4;
  for (let z = -170; z < -84; z += cell) for (let x = -250; x < -221; x += cell) {
    const edge = z < -109 ? -222.8 : z < -104 ? -223.2 : z < -99.5 ? -223.7 : z < -95 ? -224.6 : z < -91 ? -225.8 : -229.2, x1 = Math.min(x + cell, edge), z1 = Math.min(z + cell, -88); if (x1 - x < .1 || z1 - z < .1) continue;
    const by = x > -228.6 ? BOARDS : ROCK, y = ROAD + .012, lay = (a: number, b: number, k: number): void => { if (b - a > .05) wet.quad([a, y, z1], [b, y, z1], [b, y, z], [a, y, z], { ...by, tint: [by.tint![0] * k, by.tint![1] * k, by.tint![2] * k] }, { u0: Math.floor(r() * 5), v0: Math.floor(r() * 5) }); }, k = .84 + r() * .3;
    // the boards are worn pale where everybody walks, and dark along the doors and the rail
    if (by === ROCK) lay(x, x1, k); else for (const [a, b, worn] of [[-229, -227.2, .98], [-227.2, -224.7, 1.8], [-224.7, -222, 1.02]] as const) lay(Math.max(x, a), Math.min(x1, b), worn * (.92 + k * .1));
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
/** the line past the tea stand, piece by piece: work clothes in faded cream, brick and blue, each pegged at both shoulders */
const CREAM: RGB = [.95, .8, .56], BRICKED: RGB = [.78, .28, .2], BLUE: RGB = [.34, .5, .66];
const LINE: readonly (readonly [Piece, RGB])[] = [['shirt', CREAM], ['blouse', BRICKED], ['check', BLUE], ['vest', CREAM], ['shirt', BRICKED], ['blouse', BLUE]];
function clothes(b: Block, a: V3, to: V3): void {
  const long = to[0] - a[0], sag = long * .05, high = (x: number): number => a[1] + (to[1] - a[1]) * x / long - Math.sin(Math.min(1, x / long) * Math.PI) * sag; let x = .55; wire(b.walls, a, to, sag, .005, undefined, 9);
  for (const [i, [piece, dye]] of LINE.entries()) {
    // (the kit chooses its own colour by the seed: here each point of a piece is dyed on its way into the cloth)
    const c = b.washing, dyed = { point: (...[p, n, u, v, t, ...more]: Parameters<Green['point']>) => c.point(p, n, u, v, [t[0] * dye[0], t[1] * dye[1], t[2] * dye[2]], ...more), tri: (...p: Parameters<Green['tri']>) => c.tri(...p) } as unknown as Green;
    const wide = hang(dyed, piece, [a[0] + x, high(x + .35), a[2]], { seed: 71 + i * 5, near: b.distant ? 0 : 1, smooth: .75 }); for (const q of [.08, .92]) b.walls.box([a[0] + x + wide * q - .008, high(x + wide * q) - .045, a[2] - .014], [a[0] + x + wide * q + .008, high(x + wide * q) + .025, a[2] + .014], WOOD); x += wide + .07;
  }
}
/** a rusty drum with three hoops at the rail, and a thick rope laid down beside it in uneven rings */
function drum(s: Shape): void {
  s.at([DRUM.x, ROAD, DRUM.z], 30, () => { s.tube([[0, 0, 0], [0, .9, 0]], .3, { scan: 'metal-flaking', tint: [.5, .62, .56], grime: .9 }, 18, true); for (const y of [.04, .32, .6, .88]) s.tube([[0, y - .018, 0], [0, y + .018, 0]], .316, { scan: 'metal-flaking', tint: [.72, .4, .26], grime: .8 }, 18, true); });
  const r = dice(9), rope: Paint = { scan: 'wood-planks', tint: [1.15, .84, .5], grime: .4 };
  for (let i = 0; i < 7; i++) { const wide = .33 - (i % 3) * .05 + r() * .03, ox = (r() - .5) * .07, oz = (r() - .5) * .07, y = ROAD + .035 + i * .045, ring: V3[] = Array.from({ length: 17 }, (_, k): V3 => { const a = k / 16 * Math.PI * 2 + i; return [-223.72 + ox + Math.cos(a) * wide, y + Math.sin(a * 2 + i) * .008, -128.36 + oz + Math.sin(a) * wide * .92]; }); s.tube(ring, .026, rope, 5); }
}
export function byHand(b: Block): void {
  const s = b.walls;
  for (const e of ENGINES) s.at([e.x, ROAD, e.z], e.turn, () => mast(s, e.n, e === FIVE));
  for (const line of BACK) line.slice(1).forEach((q, i) => parapet(s, line[i]!, q));
  // the free sides of the houses: north of the first, over the alley, and to the yard
  for (const [i, h] of HOUSES.entries()) for (const south of [true, false]) { const z = south ? h.south + .06 : h.north - .06; if (i === 1 && south || i === 2 && !south) continue; const near = h.x - .1, far = h.x - h.deep * .92; facade(b, { left: [south ? far : near, z], right: [south ? near : far, z], from: SHELF + .1, top: h.top, seed: 31 + i * 2 + (south ? 1 : 0), reach: .6 }); }
  for (const a of ALLEYS) b.at([a.x, SHELF, a.z], 90, () => { s.box([-a.half, 0, -.15], [a.half, 3.4, .15], BRICK); s.box([-a.half, 3.4, -.24], [a.half, 3.55, .24], STONE); if (a.half > 1) { b.draw('door', [0, .05, .16], 0, { seed: 5, wide: 1.2, high: 2.4 }); s.lamp({ at: [0, 2.9, .8], colour: [1, .68, .38], power: 24, reach: 7, kind: 'lamp' }); } });
  // the sheds' ground slab is the city's and sticks out a foot all round: a stone kerb over it
  s.box([-235.55, SHELF - .05, -107.25], [-229.65, SHELF + .135, -99.95], STONE, { bevel: .03 });
  // two ochre lines along the doors, trodden off in places: what stands outside must stay behind them
  { const r = dice(41), OLD: Paint = { scan: 'plain', tint: [.52, .31, .06], wet: .1, grime: .9 }; for (const x of [-227.36, -227.18]) for (let z = -159; z < -111;) { const long = 1.2 + r() * 3.4, z1 = Math.min(-111, z + long); s.quad([x - .045, ROAD + .03, z1], [x + .045, ROAD + .03, z1], [x + .045, ROAD + .03, z], [x - .045, ROAD + .03, z], OLD); z = z1 + (r() < .4 ? .3 + r() * 1.1 : .04); } }
  // grease that never comes out
  for (const [x, z, q] of [[-226.2, -122.6, .34], [-225.8, -122.9, .2], [-226.9, -131.4, .26], [-225.1, -136.8, .3], [-226.4, -149.2, .36], [-226.8, -149.6, .2], [-227.6, -119.2, .4]] as const) s.tube([[x, ROAD + .01, z], [x, ROAD + .026, z]], q, { scan: 'plain', tint: [.035, .028, .022], wet: .7 }, 14, true);
  // two amber lanterns under the tea stand's awning
  for (const a of [-.95, .95]) { const at: V3 = [STAND.x + .5, ROAD + 2, STAND.z + a]; s.tube([[at[0], at[1] + .16, at[2]], [at[0], at[1] + .42, at[2]]], .008, IRON, 4); s.tube([[at[0], at[1] - .15, at[2]], [at[0], at[1] + .13, at[2]]], .1, { scan: 'plain', tint: [1, .56, .16], glow: .9 }, 10, true); for (const y of [-.16, .13]) s.tube([[at[0], at[1] + y, at[2]], [at[0], at[1] + y + .03, at[2]]], .07, IRON, 10, true); s.lamp({ at, colour: [1, .58, .2], power: 9, reach: 4.5, kind: 'lamp' }); }
  drum(s);
  // the barred gangway
  { const { x, north, south, high } = MOUTH; for (const z of [north, south]) s.box([x - .06, ROAD, z - .06], [x + .06, ROAD + high + .12, z + .06], RED, { bevel: .01 }); for (const y of [.12, 1.1, high]) s.box([x - .025, ROAD + y - .03, north], [x + .025, ROAD + y + .03, south], IRON); for (let z = north + .15; z < south - .05; z += .15) s.tube([[x, ROAD + .12, z], [x, ROAD + high + .1, z]], .014, IRON, 6); s.box([x - .09, ROAD + .98, -125.62], [x + .05, ROAD + 1.24, -125.38], OCHRE, { bevel: .015 }); }
  // the bolted gate to the deck behind the sixth engine: bars, and a bolt as thick as an arm
  b.at([GATE.x, SHELF, GATE.z], 90, () => { const w = GATE.wide / 2; for (const e of [-w, w]) s.box([e - .14, 0, -.14], [e + .14, 2.7, .14], RED, { bevel: .03 }); for (let x = -w + .3; x < w - .1; x += .24) s.tube([[x, .1, 0], [x, 2.45, 0]], .028, IRON, 5); for (const h of [.14, 1.2, 2.45]) s.box([-w, h - .05, -.045], [w, h + .05, .045], IRON); s.tube([[-1.1, 1.36, .12], [1.1, 1.36, .12]], .07, OCHRE, 8, true); for (const x of [-.8, .8]) s.box([x - .1, 1.22, .02], [x + .1, 1.5, .22], IRON, { bevel: .02 }); });
  // where the brake's lever stands, and the cable to its engine
  b.at([BRAKE.x, ROAD, BRAKE.z], BRAKE.turn, () => { s.box([-.42, 0, -.3], [.42, .16, .3], STONE, { bevel: .02 }); for (const e of [-.2, .2]) s.box([e - .05, .16, -.22], [e + .05, .72, .22], IRON, { bevel: .02 }); });
  s.tube([[BRAKE.x, ROAD + .3, BRAKE.z], [FIVE.x + 1.6, ROAD + .24, FIVE.z - 1.2], [FIVE.x + .6, ROAD + .8, FIVE.z]], .035, IRON, 6);
  for (const [i, [x, z]] of BARRELS.entries()) b.at([x, ROAD, z], i * 47, () => { s.tube([[0, 0, 0], [0, .86, 0]], .3, i % 3 ? RED : { scan: 'metal-green', tint: [.8, 1, .9], grime: .7 }, 14, true); for (const h of [.06, .43, .8]) s.tube([[0, h - .02, 0], [0, h + .02, 0]], .32, IRON, 14, true); s.box([-.15, .87, -.12], [.13, 1.02, .13], STONE, { bevel: .05 }); });
  for (const [i, [x, z]] of SAILS.entries()) b.at([x, ROAD, z], 90 + i * 6, () => { for (const e of [-1, 1]) s.tube([[e * 1, 0, .3], [e * 1, 2.1, 0]], .05, WOOD, 6); s.tube([[-1.05, 2.05, 0], [1.05, 2.05, 0]], .05, WOOD, 6); for (const k of [1, -1]) s.quad([-.95 * k, .35, .26], [.95 * k, .35, .26], [.95 * k, 2, .03], [-.95 * k, 2, .03], { scan: 'plain', tint: i ? [.62, .22, .14] : [.78, .7, .54] }); });
  // what sells and what waits by the rail. Every cloth is lashed, no pot stands without a lid
  for (const [z, seed, wide] of [[-156, 11, 2.4], [-150.4, 23, 2.2], [-136.4, 37, 2.6]] as const) b.draw('stall', [-223.6, ROAD, z], -90, { seed, wide, out: .8 });
  for (const [name, x, z, turn, seed] of [['crates', -228.6, -148.4, 90, 3], ['basket', -228.5, -140.2, 0, 5], ['gas', -228.5, -133.8, 0, 2], ['pot', -228.6, -127, 0, 4], ['pot', -228.6, -122.2, 0, 7], ['cart', -237.4, -119.6, 80, 6], ['crates', -229.4, -108, 0, 8], ['pot', -223.9, -123.35, 0, 9], ['basket', -224.1, -131.2, 0, 10], ['gas', -229.5, -102, 0, 11], ['pot', -229.4, -104.6, 0, 12]] as const) b.draw(name, [x, ROAD, z], turn, { seed });
  // lines from the roofs to posts at the rail: washing on the short days, lanterns after dark
  for (const [z, what] of [[-158, 'line'], [-151, 'lanterns'], [-142, 'line'], [-134.6, 'lanterns'], [-122.4, 'line']] as const) { const post: V3 = [-223.35, ROAD, z]; s.tube([post, [post[0], ROAD + 4.6, z]], .06, RED, 8, true); if (what === 'lanterns') b.draw(what, [-229.1, ROAD + 5, z], 0, { seed: Math.round(-z), to: [5.7, -.5, 0], open: true }); else if (z === -122.4) clothes(b, [-229.1, ROAD + 5, z], [-223.4, ROAD + 4.5, z]); else line(b.washing, b.walls, [-229.1, ROAD + 5, z], [-223.4, ROAD + 4.5, z], { seed: Math.round(-z), near: b.distant ? 0 : 1, only: WASH, smooth: .6 }); }
  for (const z of [-154.4, -144.9, -130, -101.8]) b.draw('lampPost', [z < -109 ? -223.5 : -224.5, ROAD, z], -90, { seed: Math.round(-z), open: true });
  for (const [x, z, k] of [[-233, -156, 0], [-234, -150, 1], [-232.6, -140, 1], [-235, -135, 0], [-233, -128, 0], [-232.4, -104, 1]] as const) b.draw(k ? 'cistern' : 'aerial', [x, 456.65, z], 20, { seed: Math.round(-x - z) });
}
