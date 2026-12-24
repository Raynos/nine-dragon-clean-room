// A foundry street's workshop: one storey open to the street, and somebody's rooms over it. Soot, tin and iron; what light there is comes out of the hearth.
// Drawn about the middle of its front: +x along it, +z out into the street, y 0 the paving.
import { shopBoard } from '../../look/doors/fronts';
import { awning, pipes, shutFront, wallWith, window } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { STANDS as LIFT } from '../gorge-lift/where';
import { DEEP, PASSAGE, WEST, type Shop } from './where';

export const SOOT: Paint = { scan: 'concrete-dark', tint: [.62, .56, .52], grime: 1, wet: .15 }, WALL: Paint = { scan: 'concrete-stained', tint: [.66, .58, .52], grime: 1, wet: .15 }, TIN: Paint = { scan: 'roof-tin', tint: [.62, .5, .42], grime: 1, wet: .2 }, IRON: Paint = { scan: 'metal-flaking', tint: [.42, .39, .38], grime: .8, wet: .15 }, RUST: Paint = { scan: 'metal-flaking', tint: [.85, .5, .34], grime: .9, wet: .1 }, WOOD: Paint = { scan: 'wood-dark', tint: [.62, .5, .42], grime: .9 }, SAND: Paint = { scan: 'plain', tint: [.075, .06, .05], wet: 0 }, BRICK: Paint = { scan: 'paving-blocks', tint: [.72, .42, .32], grime: 1, wet: .05 };
/** a bar's bare cut, and what still glows in a hearth */
export const STEEL: Paint = { scan: 'plain', tint: [.3, .3, .31], metal: 1, wet: .35 }, EMBER: Paint = { scan: 'plain', tint: [1, .3, .05], glow: .75 }, WHITE: Paint = { scan: 'plain', tint: [1, .62, .26], glow: 1 };
const HIGH = 3.3, ROOM = 2.7;

/** a hearth with its hood, its coals and the anvil before it: the light of a forge */
function hearth(s: Shape, x: number, side: number): void {
  const z = -ROOM + .1; s.box([x - .75, 0, z], [x + .75, .82, z + 1.05], BRICK, { bevel: .03, skip: 'yz' }); s.box([x - .5, .82, z + .2], [x + .5, .86, z + .9], EMBER, { skip: 'y' });
  for (let i = 0; i < 14; i++) { const a = i * 2.4, d = .11 * Math.sqrt(i), px = x + Math.cos(a) * d, pz = z + .55 + Math.sin(a) * d * .8; s.box([px - .06, .85, pz - .05], [px + .06, .92 + (i % 3) * .02, pz + .05], i % 4 ? { scan: 'plain', tint: [.03, .025, .025] } : WHITE, { bevel: .02, skip: 'y' }); }
  // the hood, narrowing into the pipe that goes up the front
  const lo: V3[] = [[x - .85, 1.75, z + 1.15], [x + .85, 1.75, z + 1.15], [x + .85, 1.75, z], [x - .85, 1.75, z]], hi: V3[] = [[x - .22, 2.7, z + .5], [x + .22, 2.7, z + .5], [x + .22, 2.7, z], [x - .22, 2.7, z]];
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 4, a = i === 2 ? 3 : i, b = i === 2 ? 0 : j; if (i < 2) s.quad(lo[i]!, lo[j]!, hi[j]!, hi[i]!, IRON); else s.quad(lo[a]!, lo[b]!, hi[b]!, hi[a]!, IRON); }
  s.box([x - .22, 2.7, z], [x + .22, HIGH, z + .5], IRON, { skip: 'yYz' }); s.lamp({ at: [x + side * .5, 1.45, z + 1.6], colour: [1, .4, .12], power: 46, reach: 9, kind: 'room' });
  // a bar with a red end, which lies across the anvil (gear.ts), and a tub of water
  const ax = x + side * 1.35, az = -.95;
  s.box([ax - .1, .885, az - .02], [ax + .16, .915, az + .02], WHITE); s.box([ax + .16, .885, az - .02], [ax + .85, .915, az + .02], IRON);
  s.tube([[x + side * 2.05, 0, -1.9], [x + side * 2.05, .62, -1.9]], .3, RUST, 12); s.quad([x + side * 2.05 - .26, .55, -1.64], [x + side * 2.05 + .26, .55, -1.64], [x + side * 2.05 + .26, .55, -2.16], [x + side * 2.05 - .26, .55, -2.16], { scan: 'plain', tint: [.01, .012, .014], wet: 1 });
}
/** the smith's counter, beside his hearth: a board on two trestles with what he has to sell on it. `x`: its middle */
export const SELLS = { at: 1.95, keeper: -1.15 } as const;
function counter(s: Shape, x: number): void {
  s.box([x - 1, .88, -.62], [x + 1, .95, -.06], WOOD, { bevel: .015 }); for (const k of [-.85, .85]) s.box([x + k - .05, 0, -.58], [x + k + .05, .88, -.1], WOOD, { skip: 'yY' }); s.box([x - .85, .12, -.14], [x + .85, .8, -.1], SOOT);
  for (let i = 0; i < 5; i++) { const q = x - .72 + i * .34, l = .22 + (i % 3) * .05; s.box([q - .022, .952, -.36 - l], [q + .022, .964, -.3 + l * .4], STEEL, { bevel: .004 }); s.box([q - .018, .952, -.3 + l * .4], [q + .018, .982, -.18 + l * .4], WOOD, { bevel: .008 }); }
}
/** iron bars standing in a rack and lying on the floor before it; their ends are bare */
function bars(s: Shape, w: number, r: () => number): void {
  for (const y of [.5, 1.9]) s.box([-w, y, -1.2], [w, y + .08, -1.12], IRON); for (const x of [-w + .1, 0, w - .1]) s.box([x - .05, 0, -1.22], [x + .05, 2, -1.1], IRON);
  for (let x = -w + .22; x < w - .2; x += .13 + r() * .09) { const h = 1.9 + r() * .95, q = .018 + r() * .022, paint = r() < .35 ? STEEL : r() < .5 ? RUST : IRON; s.tube([[x, .03, -.95 - r() * .1], [x + r() * .1 - .05, h, -1.24]], q, paint, 6, true); }
  // frames of beds, forty thousand of them: these lean on the wall behind
  for (let i = 0; i < 4; i++) { const z = -ROOM + .16 + i * .16, x0 = -w + .4 + i * .13, x1 = x0 + 1.95, y = .85 - i * .015; for (const h of [.05, y]) s.tube([[x0, h, z + .08], [x1, h, z + .08]], .025, RUST, 6); for (let k = 0; k <= 8; k++) s.tube([[x0 + (x1 - x0) * k / 8, .05, z + .08], [x0 + (x1 - x0) * k / 8, y, z + .08]], k % 8 ? .01 : .025, RUST, 5); }
}
/** boxes of sand with the hollow of what is to be cast in them, on a bench and stacked */
function moulds(s: Shape, w: number, r: () => number): void {
  s.box([-w + .2, .78, -1.5], [w - .2, .86, -.6], WOOD, { bevel: .015 }); for (const x of [-w + .3, 0, w - .3]) for (const z of [-1.4, -.7]) s.box([x - .05, 0, z - .05], [x + .05, .78, z + .05], WOOD, { skip: 'yY' });
  const flask = (x: number, y: number, z: number, hot: boolean): void => { for (const k of [-1, 1]) { s.box([x - .32, y, z + k * .24 - .025], [x + .32, y + .2, z + k * .24 + .025], IRON, { skip: 'y' }); s.box([x + k * .32 - .025, y, z - .24], [x + k * .32 + .025, y + .2, z + .24], IRON, { skip: 'y' }); } s.quad([x - .3, y + .17, z + .22], [x + .3, y + .17, z + .22], [x + .3, y + .17, z - .22], [x - .3, y + .17, z - .22], SAND); s.box([x - .18, y + .17, z - .03], [x + .18, y + .178, z + .03], hot ? EMBER : { ...SAND, tint: [.03, .025, .022] }, { skip: 'y' }); };
  for (let x = -w + .6; x < w - .4; x += .78) flask(x, .86, -1.05, r() < .4); for (let i = 0; i < 7; i++) flask(-w + .45 + (i % 2) * .72, .21 * (i >> 1), -2.2, false); for (let i = 0; i < 5; i++) flask(w - .5, .21 * i, -2.25, i === 4);
  /* (a room's: as a lamp it drew one white line over the whole street's paving) */ s.lamp({ at: [0, 2.3, -1], colour: [1, .5, .2], power: 24, reach: 8, kind: 'room' }); s.tube([[0, HIGH, -1], [0, 2.5, -1]], .008, SAND, 4); s.tube([[0, 2.52, -1], [0, 2.4, -1]], .09, IRON, 8, true); s.tube([[0, 2.4, -1], [0, 2.3, -1]], .045, WHITE, 8, true);
}

/** old paint, worn: the one cool colour among rust and soot, so that the fire beside it is orange and not everything */
const TEAL = [.2, .46, .45] as const;
/** The workshop one walks through, to the river or, in the `west`, to the slag road: walls black from a fire that is out, old bars along them, and a lamp in the middle of its ceiling */
function through(s: Shape, half: number, top: number, r: () => number, west: boolean): void {
  const { half: w, high } = PASSAGE, { out } = west ? WEST : PASSAGE, z = -DEEP;
  for (const k of [-1, 1]) {
    const a = k * w; if (k < 0) s.quad([a, 0, 0], [a, 0, z], [a, high, z], [a, high, 0], { ...SOOT, tint: [.5, .42, .38] }); else s.quad([a, 0, z], [a, 0, 0], [a, high, 0], [a, high, z], { ...SOOT, tint: [.5, .42, .38] });
    s.box([Math.min(a, a - k * .1), 0, z], [Math.max(a, a - k * .1), .14, 0], SOOT, { bevel: .02, skip: 'yzZ' });
    // behind it a screen of tin on each side, out to the edge of the deck: one gets to the bank, and not behind the houses
    if (out) { s.box([Math.min(a, a + k * .06), 0, z - out], [Math.max(a, a + k * .06), 2.9, z], TIN, { skip: 'y' }); for (const y of [.5, 1.7, 2.7]) s.box([Math.min(a, a - k * .06), y, z - out], [Math.max(a, a - k * .06), y + .08, z], IRON, { skip: 'zZ' }); }
    for (let i = 0; i < 7; i++) { const q = -1 - i * .16 - (k > 0 ? 2.2 : .6), h = 1.6 + r() * 1.2; s.tube([[a - k * .34, .02, q], [a - k * .05, h, q - .04]], .02 + r() * .016, i % 3 ? IRON : RUST, 6, true); }
  }
  // over it, to the street: this is also the way up to the Night Market, by the dyers' lift
  if (LIFT && !west) s.at([0, high + .22, .04], 0, () => shopBoard(s, 'night-market', { wide: 3, tall: .8, seed: 41 }));
  s.quad([-w, high, z], [w, high, z], [w, high, 0], [-w, high, 0], SOOT); for (const q of [-1.3, -3.1, -4.9]) s.box([-w, high - .2, q - .08], [w, high, q + .08], IRON, { skip: 'xXY' });
  s.at([0, 0, z], 180, () => { wallWith(s, [-half, 0, half, top], [[-w, 0, w, high]], WALL, .3, SOOT); s.box([-w - .1, high, 0], [w + .1, high + .16, .1], IRON, { bevel: .02, skip: 'z' }); });
  s.tube([[0, high - .2, -3.1], [0, high - .55, -3.1]], .01, SAND, 4); s.tube([[0, high - .56, -3.1], [0, high - .7, -3.1]], .13, IRON, 10, true); s.tube([[0, high - .7, -3.1], [0, high - .8, -3.1]], .05, WHITE, 8, true); s.lamp({ at: [0, high - 1, -3.1], colour: [1, .5, .22], power: 34, reach: 9, kind: 'room' });
}
/** `bricked`: what is drawn where the shutter was, `w` to both sides of the middle and `high` (bend.ts) */
export function works(s: Shape, o: Shop, seed: number, bricked: (s: Shape, w: number, high: number) => void, west = false): void {
  const r = dice(seed * 31 + 5), half = o.wide / 2, w = half - .24, top = o.high, back = -DEEP, floors = Math.round((top - HIGH) / 2.7), side = seed % 2 ? 1 : -1, wall = seed % 3 === 1 ? { ...WALL, tint: [.72, .54, .44] as const } : WALL;
  const wins: [number, number, number, number][] = []; for (let f = 0; f < floors; f++) for (const x of [-half * .52, half * .42]) wins.push([x - .62, HIGH + .75 + f * 2.75, x + .62, HIGH + 1.95 + f * 2.75]);
  wallWith(s, [-half, 0, half, top], [o.kind === 'through' ? [-PASSAGE.half, 0, PASSAGE.half, PASSAGE.high] : [-w, 0, w, HIGH - .35], ...wins], wall, .3, SOOT); for (const k of [-1, 1]) s.box([k > 0 ? half - .02 : -half, 0, back], [k > 0 ? half : -half + .02, top, 0], TIN, { skip: k > 0 ? 'yYzZx' : 'yYzZX' });
  wins.forEach((h, i) => window(s, { at: [h[0], h[1]], wide: 1.24, tall: 1.2, lit: r() < .55 ? .42 : 0, room: 3 + ((seed * 5 + i) % 6), tint: [.55, .5, .46], cage: r() < .35, cool: r() < .25 }));
  if (o.kind === 'through') through(s, half, top, r, west); else if (o.kind === 'bricked') s.at([0, 0, 0], 0, () => bricked(s, w, HIGH - .35)); else if (o.kind === 'shut') s.at([0, 0, 0], 0, () => shutFront(s, { wide: w * 2, high: HIGH - .35, tint: TEAL }));
  else {
    s.quad([-w, 0, 0], [w, 0, 0], [w, 0, -ROOM], [-w, 0, -ROOM], { ...SOOT, tint: [.4, .36, .34] }); s.quad([-w, 0, -ROOM], [w, 0, -ROOM], [w, HIGH, -ROOM], [-w, HIGH, -ROOM], SOOT); s.quad([-w, 0, 0], [-w, 0, -ROOM], [-w, HIGH, -ROOM], [-w, HIGH, 0], SOOT); s.quad([w, 0, -ROOM], [w, 0, 0], [w, HIGH, 0], [w, HIGH, -ROOM], SOOT); s.quad([-w, HIGH, -ROOM], [w, HIGH, -ROOM], [w, HIGH, 0], [-w, HIGH, 0], SOOT);
    s.at([0, 0, 0], 0, () => { if (o.kind === 'forge') hearth(s, -side * .7, side); else if (o.kind === 'bars') bars(s, w - .1, r); else moulds(s, w - .05, r); if (o.sells) counter(s, -side * SELLS.at); });
    // the shutter, rolled up under its box
    s.box([-w - .06, HIGH - .37, -.2], [w + .06, HIGH - .03, .16], { ...IRON, tint: seed % 3 ? [.5, .46, .44] : TEAL }, { bevel: .03 });
  }
  // a lean-to of tin, a sill of concrete, soot over the opening, and the pipe that takes the smoke over the roof
  s.at([0, HIGH + .42, 0], 0, () => awning(s, { wide: o.wide - .1, out: 1.35, drop: .42, tin: true, tint: [.55, .42, .35] })); for (const [a, b] of o.kind === 'through' ? [[-half, -PASSAGE.half], [PASSAGE.half, half]] as const : [[-half, half]] as const) s.box([a, 0, -.02], [b, .12, .1], SOOT, { bevel: .02, skip: 'yz' });
  if (o.kind !== 'shut' && o.kind !== 'bricked' && o.kind !== 'through') { const x = -side * .7, hood = top + 1.6; s.tube([[x, HIGH + .5, .24], [x, hood, .24]], .19, IRON, 12); for (let y = HIGH + 1; y < top; y += 1.7) s.box([x - .23, y, 0], [x + .23, y + .06, .45], RUST, { bevel: .01 }); s.tube([[x, hood + .12, .24], [x, hood + .2, .24]], .3, RUST, 12, true); for (const k of [-1, 1]) s.tube([[x + k * .17, hood - .05, .24], [x + k * .17, hood + .14, .24]], .012, RUST, 4); }
  s.at([side * (half - .5), 0, 0], 0, () => pipes(s, { from: HIGH + .5, to: top - .1, count: 2, radius: .045, paint: RUST }));
  // the roof: sheets with an edge, and a vent
  s.box([-half - .15, top, back - .1], [half + .15, top + .09, .28], TIN, { bevel: .02 }); s.box([side * half * .4 - .5, top + .09, -3], [side * half * .4 + .5, top + .75, -2.1], IRON, { bevel: .03, skip: 'y' });
}
