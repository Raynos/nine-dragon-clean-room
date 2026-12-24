// Where everything stands on Engine Row, by hand: the boards and the rock, the engines, the yard under engine five, and what people keep by their doors here:
// all of it tied, weighted or with a lid on.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import type { Green, RGB } from '../../look/green/green';
import { hang, line, type Piece } from '../../look/green/washing';
import { turned, wire } from '../../look/things/make';
import { facade } from '../../look/street/dress';
import { dice } from '../../look/stand/street';
import { IRON, OCHRE, RED, WOOD, mast } from './engine';
import { forge } from './forge';
import { END, STAND } from './keepers';
import { head } from './head';
import { north } from './north';
import { HOUSES } from './plan';
import { BACK, BRAKE, DRUM, ENGINES, FIVE, GATE, MOUTH, ROAD, SHELF, type V2 } from './where';

const STONE: Paint = { scan: 'concrete-stained', tint: [1, .93, .82], wet: .15, grime: .7 }, ROCK: Paint = { scan: 'paving-blocks', tint: [.92, .82, .7], wet: .15, grime: .6 }, BOARDS: Paint = { scan: 'wood-planks', tint: [1.32, 1.12, .9], wet: .28, grime: .3 }, BRICK: Paint = { scan: 'paving-blocks', tint: [1.1, .62, .46], wet: .15, grime: .8 };
/** the ground: planks where one walks, worn stone behind them and in the yard */
export function paving(wet: Shape): void {
  const r = dice(77), cell = 2.4;
  for (let z = -162.8; z < -84; z += cell) for (let x = -250; x < -221; x += cell) {
    const edge = z < -109 ? -222.8 : z < -104 ? -223.2 : z < -99.5 ? -223.7 : z < -95 ? -224.6 : z < -91 ? -225.8 : -229.2, x1 = Math.min(x + cell, edge), z1 = Math.min(z + cell, -88); if (x1 - x < .1 || z1 - z < .1) continue;
    const by = x > -228.6 ? BOARDS : ROCK, y = ROAD + .012, lay = (a: number, b: number, k: number): void => { if (b - a > .05) wet.quad([a, y, z1], [b, y, z1], [b, y, z], [a, y, z], { ...by, tint: [by.tint![0] * k, by.tint![1] * k, by.tint![2] * k] }, { u0: Math.floor(r() * 5), v0: Math.floor(r() * 5) }); }, k = .84 + r() * .3;
    // the boards are worn pale where everybody walks, and darken by and by towards the doors and the rail
    if (by === ROCK) lay(x, x1, k); else for (const [a, b, worn] of [[-229, -228.1, 1.4], [-228.1, -227.2, 1.6], [-227.2, -226.5, 1.85], [-226.5, -225.1, 2.05], [-225.1, -224.4, 1.75], [-224.4, -223.6, 1.65], [-223.6, -222, 1.5]] as const) lay(Math.max(x, a), Math.min(x1, b), worn * (.92 + k * .1));
  }
}
/** walls of stone, breast high, with a coping: round the yard and at the south end */
function parapet(s: Shape, a: V2, b: V2): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI;
  s.at([(a[0] + b[0]) / 2, SHELF, (a[1] + b[1]) / 2], turn, () => { s.box([-long / 2, -.9, -.18], [long / 2, 1.18, .18], BRICK); s.box([-long / 2 - .05, 1.18, -.26], [long / 2 + .05, 1.32, .26], STONE, { bevel: .03 }); });
}
/** the alleys between the houses, each shut by a wall a little back from the fronts */
export const ALLEYS = [{ x: -231, z: -145.15, half: 2.1 }, { x: -230.6, z: -132.45, half: .5 }] as const;
/** barrels of grease, with a stone on every lid */
export const BARRELS: readonly V2[] = [[-228.1, -120.4], [-228.8, -120.9], [-238.2, -109.6], [-238.9, -110.3], [-238.1, -110.6], [-229.2, -99.6], [-230, -99.3], [-240.6, -118]];
/** canvas on frames, sewn for the wheels, in the yard */
export const SAILS: readonly V2[] = [[-239.8, -113.2], [-239.8, -115.6]];

/** what hangs over the street: work shirts and towels, pegged at every corner because of the gusts */
const WASH = ['shirt', 'towel', 'check', 'vest', 'towel', 'jacket'] as const;
/** the line past the tea stand, piece by piece: work clothes in faded cream, brick and blue, each pegged at both shoulders */
const CREAM: RGB = [1.5, 1.2, .8], BRICKED: RGB = [1.25, .34, .22], BLUE: RGB = [.24, .42, .7];
const LINE: readonly (readonly [Piece, RGB])[] = [['shirt', CREAM], ['blouse', BRICKED], ['check', BLUE], ['vest', CREAM], ['shirt', BRICKED], ['blouse', BLUE]];
function clothes(b: Block, a: V3, to: V3): void {
  const long = to[0] - a[0], sag = long * .05, high = (x: number): number => a[1] + (to[1] - a[1]) * x / long - Math.sin(Math.min(1, x / long) * Math.PI) * sag; let x = .55; wire(b.walls, a, to, sag, .005, undefined, 9);
  for (const [i, [piece, dye]] of LINE.entries()) {
    // (the kit chooses its own colour by the seed: here each point of a piece is dyed on its way into the cloth)
    const c = b.washing, dyed = { point: (...[p, n, u, v, t, ...more]: Parameters<Green['point']>) => c.point(p, n, u, v, [t[0] * dye[0], t[1] * dye[1], t[2] * dye[2]], ...more), tri: (...p: Parameters<Green['tri']>) => c.tri(...p) } as unknown as Green;
    const wide = hang(dyed, piece, [a[0] + x, high(x + .35), a[2]], { seed: 71 + i * 5, near: b.distant ? 0 : 1, smooth: .3 }); for (const q of [.08, .92]) b.walls.box([a[0] + x + wide * q - .008, high(x + wide * q) - .045, a[2] - .014], [a[0] + x + wide * q + .008, high(x + wide * q) + .025, a[2] + .014], WOOD); x += wide + .07;
  }
}
/** a rusty drum with three hoops at the rail, and a thick rope laid down beside it in uneven rings */
function drum(s: Shape): void {
  s.at([DRUM.x, ROAD, DRUM.z], 30, () => { s.tube([[0, 0, 0], [0, .9, 0]], .3, { scan: 'metal-flaking', tint: [.8, 1.25, 1.2], grime: .55 }, 18, true); for (const y of [.04, .32, .6, .88]) s.tube([[0, y - .018, 0], [0, y + .018, 0]], .316, { scan: 'metal-flaking', tint: [1.5, .72, .4], grime: .6 }, 18, true); });
  const r = dice(9), rope: Paint = { scan: 'wood-planks', tint: [2.1, 1.5, .85], grime: .2 };
  for (let i = 0; i < 7; i++) { const wide = .33 - (i % 3) * .05 + r() * .03, ox = (r() - .5) * .07, oz = (r() - .5) * .07, y = ROAD + .035 + i * .045, ring: V3[] = Array.from({ length: 17 }, (_, k): V3 => { const a = k / 16 * Math.PI * 2 + i; return [-223.72 + ox + Math.cos(a) * wide, y + Math.sin(a * 2 + i) * .008, -128.36 + oz + Math.sin(a) * wide * .92]; }); s.tube(ring, .026, rope, 5); }
}
/** What one sees of the tea stand from down the street: a striped cloth on two posts, wider than the stand, with a scalloped edge at the front and at the end that
 *  faces the stop; two lanterns; and a counter across that end with kettles and cups in their light */
export const AWNING = { x0: -228.92, x1: -226.72, z0: -126.55, z1: -122.6, high: 3.02, low: 2.5 } as const;
const STRIPES: readonly Paint[] = [{ scan: 'plain', tint: [.37, .035, .022], wet: .1 }, { scan: 'plain', tint: [.56, .44, .28], wet: .1 }], BRASS: Paint = { scan: 'plain', tint: [.3, .15, .035], metal: 1, wet: .4, grime: .7 }, CUP: Paint = { scan: 'plain', tint: [.72, .69, .62], wet: .7 }, BOARD: Paint = { scan: 'wood-planks', tint: [.85, .42, .28], wet: .3, grime: .3 };
function tea(s: Shape): void {
  const { x0, x1, z0, z1, high, low } = AWNING, n = 13, wide = (z1 - z0) / n, at = (x: number): number => ROAD + high + (low - high) * (x - x0) / (x1 - x0);
  // each strip from above and from below, its hem a half round
  const both = (a: V3, b: V3, c: V3, e: V3, by: Paint): void => { s.quad(a, b, c, e, by); s.quad(e, c, b, a, by); }, hem = (p: (q: number) => V3, y: number, by: Paint): void => { for (let i = 0; i < 6; i++) { const q = i / 6, q1 = (i + 1) / 6, drop = (k: number): number => .13 + .1 * Math.sin(k * Math.PI), a = p(q), b = p(q1); both([a[0], y - drop(q), a[2]], [b[0], y - drop(q1), b[2]], [b[0], y, b[2]], [a[0], y, a[2]], by); } };
  for (let i = 0; i < n; i++) { const a = z0 + i * wide, b = a + wide, by = STRIPES[i % 2]!; both([x0, at(x0), a], [x0, at(x0), b], [x1, at(x1), b], [x1, at(x1), a], by); hem((q) => [x1, 0, a + wide * q], at(x1), by); }
  for (let i = 0, m = 7, w = (x1 - x0) / m; i < m; i++) { const a = x0 + i * w, by = STRIPES[i % 2]!; both([a, at(x1), z0], [a + w, at(x1), z0], [a + w, at(a + w), z0], [a, at(a), z0], by); hem((q) => [a + w * q, 0, z0], at(x1), by); }
  for (const z of [z0 + .05, z1 - .05]) { s.tube([[x1 - .05, ROAD, z], [x1 - .05, at(x1), z]], .028, IRON, 6); s.tube([[x0, at(x0) - .03, z], [x1, at(x1) - .03, z]], .018, IRON, 5); }
  for (const [x, z] of [[x1 - .4, z0 + .3], [x1 - .4, STAND.z + .95]] as const) {
    const y = ROAD + 2.02; s.tube([[x, y + .2, z], [x, at(x) - .04, z]], .008, IRON, 4); turned(s, [x, y - .19, z], [[.05, 0], [.12, .05], [.15, .17], [.15, .23], [.12, .34], [.05, .39]], { scan: 'plain', tint: [1, .46, .1], glow: .7 }, 14); for (const h of [-.21, .19]) s.tube([[x, y + h, z], [x, y + h + .035, z]], .075, IRON, 10, true);
    s.lamp({ at: [x, y, z], colour: [1, .55, .17], power: 19, reach: 5.5, kind: 'lamp' });
  }
  // the counter across the end: planks, a red board, a cloth of steam over the kettles (look.ts)
  s.at([END.x, ROAD, END.z], 0, () => {
    const { half: w, deep: e, high: h } = END; s.box([-w, .03, -e], [w, h - .05, e], BOARD, { bevel: .01 }); s.box([-w - .05, h - .05, -e - .06], [w + .05, h, e + .04], WOOD, { bevel: .012 }); s.box([-w + .1, .3, -e - .012], [w - .1, h - .2, -e], { scan: 'plain', tint: [.3, .035, .022], wet: .3, grime: .4 });
    for (const [x, k] of [[-.42, 1.15], [-.08, .95], [.24, 1.05]] as const) kettle(s, [x, h, .02], k); for (let i = 0; i < 6; i++) turned(s, [.4 + (i % 2) * .09, h, -.17 + Math.floor(i / 2) * .1], [[.02, 0], [.036, .03], [.04, .055], [.034, .055], [.02, .012], [0, .01]], CUP, 10);
  });
}
function kettle(s: Shape, [x, y, z]: V3, k: number): void {
  turned(s, [x, y, z], [[.09 * k, 0], [.12 * k, .04 * k], [.125 * k, .09 * k], [.09 * k, .16 * k], [.05 * k, .185 * k], [.045 * k, .2 * k], [.012 * k, .215 * k], [.018 * k, .24 * k], [0, .25 * k]], BRASS, 16);
  s.tube([[x - .1 * k, y + .08 * k, z - .03], [x - .17 * k, y + .13 * k, z - .06], [x - .2 * k, y + .2 * k, z - .08]], .014 * k, BRASS, 7); s.tube([[x - .075 * k, y + .17 * k, z], [x - .06 * k, y + .29 * k, z], [x + .06 * k, y + .29 * k, z], [x + .075 * k, y + .17 * k, z]], .009 * k, IRON, 6);
}
/** beside the alley's door, where the work hangs out: planks in a frame under a small roof, and the slips pinned to them (metres of the alley's wall) */
function works(s: Shape): void {
  const x = 1.38; s.box([x - .62, .95, .15], [x + .62, 2.02, .2], WOOD); for (const e of [-1, 1]) s.box([x + e * .64 - .035, .5, .15], [x + e * .64 + .035, 2.16, .25], RED, { bevel: .01 }); for (const y of [.93, 2.04]) s.box([x - .64, y - .03, .15], [x + .64, y + .03, .24], RED, { bevel: .01 }); s.box([x - .8, 2.14, .1], [x + .8, 2.2, .46], RED, { bevel: .015 });
  for (const [i, [q, y, size]] of ([[-.4, 1.7, .36], [.02, 1.66, .42], [.42, 1.72, .32], [-.3, 1.24, .4], [.24, 1.22, .44]] as const).entries()) s.bill((i * 5 + 2) % 12, [x + q, y, .206 + i * .002], size);
}
/** Side walls that are plain up to the first floor: to the yard, where the forge is, and where a room has its door (indoors.ts): there no balcony and no counter may stand */
const PLAIN = (house: number, south: boolean): boolean => (south ? house === 2 || house === 3 : house === 0);
export function byHand(b: Block): void {
  const s = b.walls;
  for (const e of ENGINES) s.at([e.x, ROAD, e.z], e.turn, () => mast(s, e.n, e === FIVE));
  for (const line of BACK) line.slice(1).forEach((q, i) => parapet(s, line[i]!, q));
  // the free sides of the houses: north of the first, over the alley, and to the yard
  for (const [i, h] of HOUSES.entries()) for (const south of [true, false]) { const z = south ? h.south + .06 : h.north - .06; if (i === 1 && south || i === 2 && !south) continue; const near = h.x - .1, far = h.x - h.deep * .92; facade(b, { left: [south ? far : near, z], right: [south ? near : far, z], from: PLAIN(i, south) ? SHELF + 3.4 : SHELF + .1, top: h.top, seed: 31 + i * 2 + (south ? 1 : 0), reach: .6 }); }
  for (const [i, h] of HOUSES.entries()) for (const south of [true, false]) if (PLAIN(i, south)) {
    const z = south ? h.south : h.north, k = south ? 1 : -1, x0 = h.x - h.deep * .98, x1 = h.x - .1, wall = (y0: number, y1: number, from: number, to: number, by: Paint, o: Parameters<Shape['box']>[3] = {}): void => s.box([x0, y0, Math.min(z + k * from, z + k * to)], [x1, y1, Math.max(z + k * from, z + k * to)], by, o);
    wall(SHELF, SHELF + 3.4, -.05, .06, { scan: 'concrete-stained', tint: [.86, .8, .68], grime: .85, wet: .1 }); wall(SHELF + 3.36, SHELF + 3.5, 0, .14, STONE, { bevel: .02 }); wall(SHELF, SHELF + .7, 0, .075, BRICK);
  }
  for (const a of ALLEYS) b.at([a.x, SHELF, a.z], 90, () => { s.box([-a.half, 0, -.15], [a.half, 3.4, .15], BRICK); s.box([-a.half, 3.4, -.24], [a.half, 3.55, .24], STONE); if (a.half > 1) { b.draw('door', [0, .05, .16], 0, { seed: 5, wide: 1.2, high: 2.4 }); s.lamp({ at: [0, 2.9, .8], colour: [1, .68, .38], power: 24, reach: 7, kind: 'lamp' }); works(s); } });
  // the sheds' ground slab is the city's and sticks out a foot all round: a stone kerb over it
  s.box([-235.55, SHELF - .05, -107.25], [-229.65, SHELF + .135, -99.95], STONE, { bevel: .03 });
  // two ochre lines along the doors, trodden off in places: what stands outside must stay behind them
  { const r = dice(41), OLD: Paint = { scan: 'plain', tint: [.27, .17, .05], wet: .1, grime: 1 }; for (const x of [-227.36, -227.18]) for (let z = -159; z < -111;) { const long = .35 + r() * 1.5, z1 = Math.min(-111, z + long), a = x - .045 + r() * .035, c = x + .045 - r() * .035, k = .6 + r() * .5; s.quad([a, ROAD + .03, z1], [c, ROAD + .03, z1], [x + .045 - r() * .03, ROAD + .03, z], [x - .045 + r() * .03, ROAD + .03, z], { ...OLD, tint: [.27 * k, .17 * k, .05 * k] }); z = z1 + (r() < .45 ? .25 + r() * 1.3 : .05); } }
  // grease that never comes out: brown and thin, or it reads as a hole in the boards
  for (const [x, z, q] of [[-226.2, -122.6, .34], [-225.8, -122.9, .2], [-226.9, -131.4, .26], [-225.1, -136.8, .3], [-226.4, -149.2, .36], [-226.8, -149.6, .2], [-227.6, -119.2, .4]] as const) for (const [dx, dz, k] of [[0, 0, .62], [.5, .3, .34], [-.35, .55, .26]] as const) s.tube([[x + dx * q, ROAD + .01, z + dz * q], [x + dx * q, ROAD + .024 + k * .002, z + dz * q]], q * k, { scan: 'wood-planks', tint: [.5, .36, .24], wet: .35, grime: .5 }, 11, true);
  tea(s);
  drum(s);
  forge(s);
  north(b); head(b);
  // the barred gangway
  { const { x, north, south, high } = MOUTH; for (const z of [north, south]) s.box([x - .06, ROAD, z - .06], [x + .06, ROAD + high + .12, z + .06], RED, { bevel: .01 }); for (const y of [.12, 1.1, high]) s.box([x - .025, ROAD + y - .03, north], [x + .025, ROAD + y + .03, south], IRON); for (let z = north + .15; z < south - .05; z += .15) s.tube([[x, ROAD + .12, z], [x, ROAD + high + .1, z]], .014, IRON, 6); s.box([x - .09, ROAD + .98, -125.62], [x + .05, ROAD + 1.24, -125.38], OCHRE, { bevel: .015 }); }
  // the bolted gate to the deck behind the sixth engine: bars, and a bolt as thick as an arm
  b.at([GATE.x, SHELF, GATE.z], 90, () => { const w = GATE.wide / 2; for (const e of [-w, w]) s.box([e - .14, 0, -.14], [e + .14, 2.7, .14], RED, { bevel: .03 }); for (let x = -w + .3; x < w - .1; x += .24) s.tube([[x, .1, 0], [x, 2.45, 0]], .028, IRON, 5); for (const h of [.14, 1.2, 2.45]) s.box([-w, h - .05, -.045], [w, h + .05, .045], IRON); s.tube([[-1.1, 1.36, .12], [1.1, 1.36, .12]], .07, OCHRE, 8, true); for (const x of [-.8, .8]) s.box([x - .1, 1.22, .02], [x + .1, 1.5, .22], IRON, { bevel: .02 }); });
  // where the brake's lever stands, and the cable to its engine
  b.at([BRAKE.x, ROAD, BRAKE.z], BRAKE.turn, () => { s.box([-.42, 0, -.3], [.42, .16, .3], STONE, { bevel: .02 }); for (const e of [-.2, .2]) s.box([e - .05, .16, -.22], [e + .05, .72, .22], IRON, { bevel: .02 }); });
  s.tube([[BRAKE.x, ROAD + .3, BRAKE.z], [FIVE.x + 1.6, ROAD + .24, FIVE.z - 1.2], [FIVE.x + .6, ROAD + .8, FIVE.z]], .035, IRON, 6);
  for (const [i, [x, z]] of BARRELS.entries()) b.at([x, ROAD, z], i * 47, () => { s.tube([[0, 0, 0], [0, .86, 0]], .3, i % 3 ? RED : { scan: 'metal-green', tint: [.8, 1, .9], grime: .7 }, 14, true); for (const h of [.06, .43, .8]) s.tube([[0, h - .02, 0], [0, h + .02, 0]], .32, IRON, 14, true); s.box([-.15, .87, -.12], [.13, 1.02, .13], STONE, { bevel: .05 }); });
  for (const [i, [x, z]] of SAILS.entries()) b.at([x, ROAD, z], 90 + i * 6, () => { for (const e of [-1, 1]) s.tube([[e * 1, 0, .3], [e * 1, 2.1, 0]], .05, WOOD, 6); s.tube([[-1.05, 2.05, 0], [1.05, 2.05, 0]], .05, WOOD, 6); for (const k of [1, -1]) s.quad([-.95 * k, .35, .26], [.95 * k, .35, .26], [.95 * k, 2, .03], [-.95 * k, 2, .03], { scan: 'plain', tint: i ? [.36, .12, .075] : [.62, .55, .42] }); });
  // what sells and what waits by the rail. Every cloth is lashed, no pot stands without a lid
  for (const [z, seed, wide] of [[-156, 11, 2.4], [-150.4, 23, 2.2], [-136.4, 37, 2.6]] as const) b.draw('stall', [-223.6, ROAD, z], -90, { seed, wide, out: .8, pieces: true });
  for (const [name, x, z, turn, seed] of [['crates', -228.6, -148.4, 90, 3], ['basket', -228.5, -140.2, 0, 5], ['gas', -228.5, -133.8, 0, 2], ['pot', -228.6, -127, 0, 4], ['pot', -228.6, -122.2, 0, 7], ['crates', -229.4, -108, 0, 8], ['pot', -223.9, -123.35, 0, 9], ['basket', -224.1, -131.2, 0, 10], ['gas', -229.5, -102, 0, 11], ['pot', -229.4, -104.6, 0, 12]] as const) b.draw(name, [x, ROAD, z], turn, { seed });
  // lines from the roofs to posts at the rail: washing on the short days, lanterns after dark
  for (const [z, what] of [[-158, 'line'], [-151, 'lanterns'], [-142, 'line'], [-134.6, 'lanterns'], [-122.4, 'line']] as const) { const post: V3 = [-223.35, ROAD, z]; s.tube([post, [post[0], ROAD + 4.6, z]], .06, RED, 8, true); if (what === 'lanterns') b.draw(what, [-229.1, ROAD + 5, z], 0, { seed: Math.round(-z), to: [5.7, -.5, 0], open: true }); else if (z === -122.4) clothes(b, [-229.1, ROAD + 5, z], [-223.4, ROAD + 4.5, z]); else line(b.washing, b.walls, [-229.1, ROAD + 5, z], [-223.4, ROAD + 4.5, z], { seed: Math.round(-z), near: b.distant ? 0 : 1, only: WASH, smooth: .6 }); }
  for (const z of [-154.4, -144.9, -130, -101.8]) b.draw('lampPost', [z < -109 ? -223.5 : -224.5, ROAD, z], -90, { seed: Math.round(-z), open: true });
  for (const [x, z, k] of [[-233, -156, 0], [-234, -150, 1], [-232.6, -140, 1], [-235, -135, 0], [-233, -128, 0], [-232.4, -104, 1]] as const) b.draw(k ? 'cistern' : 'aerial', [x, 456.65, z], 20, { seed: Math.round(-x - z) });
}
