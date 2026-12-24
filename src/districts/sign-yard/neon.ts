// What burns in the yard: the phoenix in bent glass on its scaffold, shop signs that work again, street lamps of five kinds; and what doesn't: a heap of dead signs. Beside it the bench where glass is bent, with its blue flame and its rack of tubes.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { neonSign } from '../../look/parts/parts';
import { dyed, plain, turned, type RGB } from '../../look/things/make';
import type { Block } from '../../look/kit/block';
import { yardLamp } from '../station-road/along';
import { BENCH, PHOENIX, POSTS, SIGNS, Y } from './where';

const CANE: Paint = { scan: 'wood-planks', tint: [1.1, 1, .5], wet: .2, grime: .3 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.6, 1.2, .9], wet: .3, grime: .4 }, IRON: Paint = { scan: 'metal-flaking', tint: [.5, .5, .55], wet: .5, grime: .6 }, STEEL = plain([.42, .43, .46], { metal: 1, wet: .5 });
type XY = readonly [x: number, y: number];
/** a smooth line through those points */
function bent(points: readonly XY[], z: number, every = 5): V3[] {
  const out: V3[] = [], at = (i: number): XY => points[Math.max(0, Math.min(points.length - 1, i))]!; for (let i = 0; i + 1 < points.length; i++) for (let k = 0; k < every; k++) { const t = k / every, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (j: 0 | 1): number => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1), z]); } const l = points[points.length - 1]!; out.push([l[0], l[1], z]); return out;
}
const RED: RGB = [1, .12, .06], GOLD: RGB = [1, .62, .12], PINK: RGB = [1, .2, .5], TEAL: RGB = [.1, .95, .8], WHITE: RGB = [1, .9, .75];
/** nine metres from wing to wing: two fans of feathers, a neck like an S, and five long tails */
function phoenix(s: Shape): void {
  const tube = (points: readonly XY[], c: RGB, z = .2, r = .034): void => { s.tube(bent(points, z), r, plain(c, { glow: .72 }), 7, true); };
  for (const e of [-1, 1]) {
    for (let i = 0; i < 7; i++) { const a = (186 - i * 13.5) * Math.PI / 180, long = 4 - Math.max(0, i - 2) * .36 - (i ? 0 : .5), x = (r: number): number => e * (.42 - Math.cos(a) * r), y = (r: number): number => 3.1 + Math.sin(a) * r * .8 + .5 * Math.sin(r * .8); const n = .13; tube([[x(.3), y(.3)], [x(long * .5), y(long * .5) + n], [x(long * .86), y(long * .86) + n], [x(long), y(long)], [x(long * .86), y(long * .86) - n], [x(long * .5), y(long * .5) - n], [x(.3), y(.3)]], i % 2 ? GOLD : RED, .2 + i * .012); if (i % 2 === 0) tube([[x(.9), y(.9)], [x(long * .8), y(long * .8)]], PINK, .25, .022); }
    for (let i = 0; i < 2; i++) { const w = 1.1 + i * 1.15; tube([[e * .16, 2], [e * w * .5, 1.35 - i * .1], [e * w, .95 - i * .12], [e * (w + .35), .4], [e * (w + .1), .08], [e * (w - .16), .3]], i ? TEAL : GOLD, .22 + i * .02); }
  }
  tube([[0, 2], [.05, 1.2], [-.08, .6], [.1, .1]], RED); tube([[-.42, 3.1], [-.46, 2.5], [0, 1.86], [.46, 2.5], [.42, 3.1]], RED, .26); for (let k = 0; k < 4; k++) tube([[-.3 + k * .02, 2.4 + k * .25], [0, 2.2 + k * .25], [.3 - k * .02, 2.4 + k * .25]], GOLD, .27, .022);
  tube([[-.4, 3.08], [-.3, 3.6], [.12, 3.95], [.1, 4.4], [-.24, 4.72], [-.6, 4.66], [-.96, 4.44], [-.62, 4.42], [-.4, 4.2], [-.12, 3.86], [-.02, 3.5], [.42, 3.08]], RED, .26); tube([[-.36, 4.6], [-.3, 4.56], [-.34, 4.52]], WHITE, .28, .04); for (let k = 0; k < 3; k++) tube([[-.2 + k * .1, 4.72 - k * .05], [-.1 + k * .22, 5.15 - k * .1], [.12 + k * .26, 5.2 - k * .2]], k === 1 ? TEAL : PINK, .26, .024);
  // the scaffold: canes and three planks, the wires, and the box they come from
  for (const x of [-4.2, -1.4, 1.4, 4.2]) { s.tube([[x, 0, 0], [x, x * x > 9 ? 5.4 : 6, 0]], .05, CANE, 7); s.tube([[x, 2.6, 0], [x, 0, -.72]], .035, CANE, 6); } for (const y of [.5, 2, 3.5, 5.1]) s.tube([[-4.6, y, .06], [4.6, y, .06]], .035, CANE, 6); s.box([-4.4, 1.92, -.5], [-1.2, 1.97, -.08], WOOD);
  for (const x of [-3, -.6, 1.9]) s.tube([[x, 2.1, .08], [x + .4, 1.2, .1], [1.2, .5, .12]], .01, STEEL, 4); s.box([.9, .1, -.1], [1.6, .9, .16], IRON, { bevel: .02 }); s.box([1.02, .62, .16], [1.12, .72, .18], plain([.3, 1, .4], { glow: .5 }));
  s.lamp({ at: [-2, 2.8, 1.5], colour: [1, .34, .16], power: 40, reach: 11, kind: 'sign' }); s.lamp({ at: [2, 2.8, 1.5], colour: [1, .42, .26], power: 40, reach: 11, kind: 'sign' });
}
/** four kinds of old lamps, each with the light of its time */
function post(s: Shape, kind: 0 | 1 | 2 | 3): void {
  const foot = (r: number): void => { turned(s, [0, 0, 0], [[r, 0], [r, .1], [r * .6, .2], [r * .42, .8], [r * .3, .9]], IRON, 10); }; foot(.24);
  if (kind === 0) { yardLamp(s); s.lamp({ at: [0, 4.05, 1.5], colour: [1, .74, .42], power: 26, reach: 9, kind: 'lamp' }); return; }
  s.tube([[0, .8, 0], [0, 3.5, 0]], .05, IRON, 8); const globe = (x: number, y: number, r: number, c: RGB): void => { turned(s, [x, y, 0], [[r * .4, 0], [r * .9, r * .4], [r, r], [r * .8, r * 1.6], [r * .3, r * 1.95], [0, r * 2]], plain(c, { glow: .42 }), 12); turned(s, [x, y - .08, 0], [[r * .5, 0], [r * .55, .09]], IRON, 10); };
  if (kind === 1) { for (const x of [-.46, .46]) { s.tube([[0, 3, 0], [x * .7, 3.05, 0], [x, 3.3, 0]], .026, IRON, 6); globe(x, 3.36, .16, WHITE); } globe(0, 3.56, .19, WHITE); s.lamp({ at: [0, 3.5, .4], colour: [1, .88, .7], power: 24, reach: 8.5, kind: 'lamp' }); }
  else if (kind === 2) { for (const x of [-.2, .2]) for (const z of [-.2, .2]) s.box([x - .02, 3.5, z - .02], [x + .02, 4.02, z + .02], IRON); s.box([-.17, 3.54, -.17], [.17, 3.98, .17], plain([1, .6, .24], { glow: .34 }), { bevel: .02 }); turned(s, [0, 4.02, 0], [[.34, 0], [.2, .14], [.07, .2], [.05, .32], [0, .34]], IRON, 8); s.lamp({ at: [0, 3.7, .5], colour: [1, .64, .3], power: 24, reach: 8.5, kind: 'lamp' }); }
  else { s.tube([[0, 3.4, 0], [0, 3.9, .1], [0, 4.1, .5], [0, 4.1, 1.1]], .04, IRON, 7); s.box([-.1, 4.02, .5], [.1, 4.14, 1.5], IRON, { bevel: .03 }); s.box([-.07, 3.99, .56], [.07, 4.02, 1.44], plain([.7, .95, 1], { glow: .6 })); s.lamp({ at: [0, 3.8, 1], colour: [.66, .92, 1], power: 26, reach: 9, kind: 'lamp' }); }
}
/** signs that nobody can mend any more, stacked against each other */
function dead(s: Shape, many: number, seed: number): void { const c: readonly RGB[] = [[.42, .06, .05], [.08, .26, .22], [.5, .36, .08], [.1, .14, .36], [.4, .38, .33]]; for (let i = 0; i < many; i++) { const w = .7 + .5 * ((i * 7 + seed) % 5) / 4, h = 1.1 + .9 * ((i * 3 + seed) % 4) / 3; s.at([.12 * ((i * 5 + seed) % 3) - .1, 0, -i * .2], ((i * 11 + seed) % 7) - 3, () => { s.box([-w, .02, -.07], [w, h, .07], IRON, { bevel: .02 }); s.box([-w + .06, .1, .07], [w - .06, h - .06, .085], dyed(c[(i + seed) % 5]!, { grime: .8 })); s.tube([[-w * .7, h * .3, .11], [-w * .2, h * .7, .11], [w * .3, h * .35, .11], [w * .7, h * .75, .11]], .014, plain([.45, .44, .42], { wet: .8 }), 5); }); } }
function bench(s: Shape): void {
  s.box([-1.5, .8, -.42], [1.5, .87, .42], WOOD, { bevel: .01 }); for (const x of [-1.4, 1.4]) for (const z of [-.34, .34]) s.box([x - .04, 0, z - .04], [x + .04, .8, z + .04], WOOD); turned(s, [0, .87, 0], [[.09, 0], [.09, .03], [.03, .05], [.03, .16], [.05, .18], [0, .18]], STEEL, 10);
  turned(s, [0, 1.05, 0], [[.03, 0], [.045, .05], [.026, .18], [0, .3]], plain([.35, .6, 1], { glow: .7 }), 8); turned(s, [0, 1.05, 0], [[.016, 0], [.02, .04], [0, .13]], plain([.9, .95, 1], { glow: .9 }), 6); s.lamp({ at: [0, 1.5, .2], colour: [.5, .7, 1], power: 13, reach: 5, kind: 'lamp' });
  s.tube(bent([[-1.1, .92], [-.5, .93], [-.1, 1.2], [.3, 1.2], [.6, .95], [1.1, .95]], .16), .014, plain([.8, .86, .9], { wet: 1, glow: .05 }), 6);
  // the rack of tubes behind it, each in the colour it will burn in
  for (const x of [-1.6, 1.6]) s.tube([[x, 0, -1.3], [x, 2.3, -1.3]], .04, CANE, 6); for (const y of [.35, 1.9]) s.tube([[-1.7, y, -1.3], [1.7, y, -1.3]], .03, CANE, 6); const c: readonly RGB[] = [RED, GOLD, PINK, TEAL, WHITE, [.3, .5, 1]]; for (let i = 0; i < 18; i++) { const x = -1.5 + i * .177; s.tube([[x, .06, -1.02], [x + .03, 2.1 + .24 * ((i * 5) % 4) / 3, -1.27]], .016, plain(c[(i * 5) % 6]!, { wet: 1, glow: i % 5 === 1 ? .55 : .05 }), 6); }
}
export function neon(b: Block): void {
  const s = b.walls;
  s.at([PHOENIX.x, Y + .02, PHOENIX.z], PHOENIX.turn, () => { phoenix(s); });
  for (const [word, x, z, turn, up, size, colour, upright] of SIGNS) s.at([x, Y + up, z], turn, () => { const { wide } = neonSign(s, word, { size, colour, upright, both: up > 2, power: 9, glow: .66, sides: 6 }); if (up > 2) for (const e of [-1, 1]) { s.tube([[e * (wide / 2 + .1), -up, 0], [e * (wide / 2 + .1), 1.9, 0]], .07, IRON, 8); s.tube([[e * (wide / 2 + .1), 0, 0], [e * wide / 2, 0, 0]], .04, IRON, 6); } else for (const e of [-.4, .4]) s.box([e * wide - .06, -up, -.3], [e * wide + .06, 0, .3], WOOD); });
  for (const [x, z, kind, lean] of POSTS) s.at([x, Y + .02, z], -90 + lean * 3, () => { post(s, kind); });
  s.at([184.9, Y + .02, 196.6], -90, () => { dead(s, 5, 2); }); s.at([168.8, Y + .02, 215.6], 0, () => { dead(s, 3, 4); }); s.at([179, Y + .02, 239.2], 90, () => { dead(s, 5, 1); }); s.at([BENCH.x, Y + .02, BENCH.z], BENCH.turn, () => { bench(s); });
}
