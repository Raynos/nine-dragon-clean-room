// The kite makers' two bays across from the first houses, hung on the wall of the tower beyond the wind: benches, rolls of paper, string on spools, and sheets
// that dry on a line in front of it all. As deep as an arm is long, for behind them is the tower and before them the drop.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { luck, slack } from '../hanging-village/houses';
import { SHOPS } from './solid';
import { STREET } from './where';

const linear = (hex: number): readonly [number, number, number] => { const c = (n: number): number => ((n / 255) + .055) / 1.055; return [c(hex >> 16) ** 2.4, c((hex >> 8) & 255) ** 2.4, c(hex & 255) ** 2.4]; };
const plain = (hex: number, k = 1.25): Paint => { const [r, g, b] = linear(hex); return { scan: 'plain', tint: [r * k, g * k, b * k], grime: .2 }; };
const PAPER = [0xb95b49, 0xdca65d, 0x72866c, 0x555978, 0xd9b48a].map((h) => plain(h)), WOOD: Paint = { scan: 'wood-planks', tint: [1.35, .98, .66], wet: .1, grime: .3 }, BEAM: Paint = { scan: 'wood-dark', tint: [1.15, .86, .66], wet: .15, grime: .4 }, STRING: Paint = { scan: 'plain', tint: [.62, .5, .32] };
/* (by day it lies in the towers' shadow: light wood, or the paper before it is not seen) */ const BACK: Paint = { scan: 'wood-planks', tint: [1.7, 1.3, .92], wet: .1, grime: .35 };
const of = (i: number): Paint => PAPER[((i % PAPER.length) + PAPER.length) % PAPER.length]!;

/** one bay, its back against the wall, open to +z */
function bay(s: Shape, half: number, n: number): void {
  const deep = SHOPS.x1 - SHOPS.x0 - .1, high = 2.95;
  s.box([-half, -.22, 0], [half, 0, deep], BEAM, { bevel: .02 }); s.box([-half, 0, 0], [half, high, .04], BACK, { skip: 'z' }); s.box([-half, high, 0], [half, high + .12, deep], BEAM, { skip: 'z' });
  for (const e of [-1, 1]) { s.box([e > 0 ? half - .16 : -half, 0, deep - .16], [e > 0 ? half : -half + .16, high, deep], BEAM, { bevel: .015 }); s.tube([[e * (half - .3), -.15, deep - .05], [e * (half - .3), -1.1, .05]], .06, BEAM, 6); }
  s.box([-half, high - .34, deep - .12], [half, high, deep], BEAM, { bevel: .015 });
  // a little roof of tin over the front
  s.quad([-half - .1, high + .02, deep + .38], [half + .1, high + .02, deep + .38], [half + .1, high + .42, 0], [-half - .1, high + .42, 0], { scan: 'roof-tin', tint: [.8, .74, .7], wet: .3, grime: .5 }); s.quad([-half - .1, high + .4, 0], [half + .1, high + .4, 0], [half + .1, high, deep + .38], [-half - .1, high, deep + .38], BEAM);
  // the bench: a top, legs, a shelf with rolls under it
  const a = -half + .35, b = a + 3, z0 = .1, z1 = .72; s.box([a, .78, z0], [b, .85, z1], WOOD, { bevel: .015 }); s.box([a + .1, .26, z0 + .04], [b - .1, .3, z1 - .04], WOOD); for (const x of [a + .08, (a + b) / 2, b - .08]) for (const z of [z0 + .06, z1 - .06]) s.box([x - .045, 0, z - .045], [x + .045, .78, z + .045], WOOD);
  for (let i = 0; i < 5; i++) { const low = i < 2, r = .105 + luck('roll', i + n) * .025, x = low ? a + .75 + (i % 2) * 1.4 : a + .8 + (i - 2) * .08, y = low ? .3 + r : .85 + r + (i === 4 ? .2 : 0), z = low ? .4 : i === 4 ? .4 : .27 + (i % 2) * .26, long = .62 + luck('roll', i + n + 30) * .08; s.tube([[x - long, y, z], [x + long, y, z]], r, of(i + n), 9, true); for (const e of [-1, 1]) s.tube([[x + e * (long + .002), y, z], [x + e * (long + .006), y, z]], r * .4, BEAM, 6, true); }
  for (let i = 0; i < 2; i++) { const x = b - .3 - i * .5, z = .42; s.tube([[x, .88, z], [x, 1.24, z]], .16, of(i * 2 + n), 12, true); for (const y of [.87, 1.25]) s.tube([[x, y - .018, z], [x, y + .018, z]], .21, WOOD, 12, true); }
  // paper that stands in the corner, and what is pinned to the boards: the ribs of a kite that has no paper yet
  for (let i = 0; i < 5; i++) s.tube([[half - .35 - i * .13, 0, .3 + (i % 2) * .12], [half - .4 - i * .12, 1.35 + luck('stand', i + n) * .5, .1]], .05, of(i + 2 + n), 7, true);
  const k: V3 = [half - 1.35, 1.75, .07]; s.tube([[k[0], k[1] - .5, k[2]], [k[0], k[1] + .5, k[2]]], .012, STRING, 4); s.tube([[k[0] - .55, k[1] + .1, k[2]], [k[0], k[1] + .3, k[2]], [k[0] + .55, k[1] + .1, k[2]]], .012, STRING, 4); s.tube([[k[0] - .55, k[1] + .1, k[2]], [k[0], k[1] - .5, k[2]], [k[0] + .55, k[1] + .1, k[2]]], .01, STRING, 4);
  // the line before it all, sagging, and five sheets that dry on it: thin paper, the lamp behind shines through a little
  const y = 2.86, z = deep + .24, at = (x: number): number => y - .24 * (1 - (x / half) ** 2); slack(s, [-half + .05, y, z], [half - .05, y, z], .24, .012, STRING, 9);
  for (let i = 0; i < 5; i++) { const x = -half + .5 + i * (half * 2 - 1) / 4, w = .24, t = at(x), low = t - .66 - luck('sheet', i + n) * .12, sway = (luck('sheet', i + n + 9) - .5) * .12, p: V3[] = [[x - w, low, z + sway], [x + w, low, z + sway * .6], [x + w, t, z], [x - w, t, z]], paint: Paint = { ...of(i + n * 2), glow: .1 }; s.quad(p[0]!, p[1]!, p[2]!, p[3]!, paint); s.quad(p[1]!, p[0]!, p[3]!, p[2]!, paint); for (const e of [-1, 1]) s.box([x + e * w * .7 - .012, t - .05, z - .015], [x + e * w * .7 + .012, t + .03, z + .015], WOOD); }
  // one lamp under the eaves
  const l: V3 = [.35, high - .42, deep - .4]; s.tube([[l[0], high, l[2]], [l[0], l[1] + .14, l[2]]], .01, BEAM, 4); s.box([l[0] - .11, l[1] - .14, l[2] - .11], [l[0] + .11, l[1] + .14, l[2] + .11], { scan: 'plain', tint: [1, .7, .38], glow: .5 }, { bevel: .05 }); s.lamp({ at: [l[0], l[1] - .22, l[2] + .05], colour: [1, .62, .27], power: 32, reach: 6, kind: 'room' });
}
/** both bays, and boards over the tower's bare wall to the north of them, where one looks at it from the stop */
export function workshop(s: Shape): void {
  const { x0, z0, z1 } = SHOPS, half = (z1 - z0) / 4; [z1 - half, z0 + half].forEach((z, i) => s.at([x0 + .06, STREET, z], 90, () => bay(s, half, i * 3 + 1)));
  for (let z = z0 - 9; z < z0 - .05; z += .3) s.box([x0 + .02, STREET - 1.4, z], [x0 + .07 + luck('board', z) * .03, STREET + 3.1 + luck('board', z + 70) * .12, z + .285], { scan: 'wood-dark', tint: [1.6 + luck('board', z + 9) * .5, 1.3, 1.05], wet: .2, grime: .5 }, { skip: 'x' });
  // under both bays too: the tower's bright panes there outshone the goods
  for (let z = z0 - 9, i = 0; z < z1 - .05; z += .5, i++) s.box([x0 + .02, STREET - 6.2 - luck('foot', i) * .3, z], [x0 + .07 + luck('foot', i + 50) * .03, STREET - (z < z0 ? 1.35 : .2), Math.min(z1, z + .485)], { scan: 'wood-dark', tint: [1 + luck('foot', i + 90) * .35, .8, .66], wet: .2, grime: .5 }, { skip: 'x' });
  for (const y of [-2.6, -5]) s.box([x0 + .08, STREET + y, z0 - 9], [x0 + .15, STREET + y + .14, z1], BEAM);
  for (const y of [-.9, 1.1, 2.8]) s.box([x0 + .08, STREET + y, z0 - 9], [x0 + .14, STREET + y + .14, z0], BEAM);
  // above them, up to the third floor, the tower's windows are boarded up: dark panels between uprights, and three long rails with a pale upper edge
  const a = z0 - 9, low = STREET + 3.5, high = STREET + 13; for (let z = a, i = 0; z < z1 - .05; z += .42, i++) s.box([x0 + .01, low, z], [x0 + .06 + luck('front', i) * .03, high + luck('front', i + 90) * .2, Math.min(z1, z + .405)], { scan: 'wood-dark', tint: [.5 + luck('front', i + 40) * .16, .4, .34], wet: .15, grime: .5 }, { skip: 'x' });
  for (let z = a; z < z1 + .1; z += (z1 - a) / 5) s.box([x0 + .06, low, z - .08], [x0 + .18, high + .25, z + .08], BEAM);
  for (const y of [.35, 4.3, 8.2]) { s.box([x0 + .06, low + y, a - .1], [x0 + .26, low + y + .12, z1 + .1], BEAM, { bevel: .015 }); s.box([x0 + .06, low + y + .12, a - .1], [x0 + .27, low + y + .15, z1 + .1], plain(0xc5955c)); }
}
