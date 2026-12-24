// What burns in the yard: the phoenix in bent glass on its scaffold, shop signs that work again, street lamps of five kinds; and what doesn't: a heap of dead signs. Beside it the bench where glass is bent, with its blue flame and its rack of tubes.
import type { Paint, Shape } from '../../look/parts/shape';
import { neonSign } from '../../look/parts/parts';
import { dyed, plain, turned, type RGB } from '../../look/things/make';
import type { Block } from '../../look/kit/block';
import { yardLamp } from '../station-road/along';
import { bent, GOLD, phoenix, PINK, RED, TEAL, WHITE } from './phoenix';
import { BENCH, PHOENIX, POSTS, SIGNS, Y } from './where';

const CANE: Paint = { scan: 'wood-planks', tint: [1.1, 1, .5], wet: .2, grime: .3 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.6, 1.2, .9], wet: .3, grime: .4 }, IRON: Paint = { scan: 'metal-flaking', tint: [.5, .5, .55], wet: .5, grime: .6 }, STEEL = plain([.42, .43, .46], { metal: 1, wet: .5 });
/** the phoenix's glass, dark by itself: what burns in it is a light of its own, for it can leave (phoenix-light.ts) */
function glass(s: Shape): void {
  for (const { line, colour, r } of phoenix()) s.tube(line, r, plain([.05 + colour[0] * .06, .05 + colour[1] * .06, .05 + colour[2] * .06], { wet: 1 }), 7, true);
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
  s.at([PHOENIX.x, Y + .02, PHOENIX.z], PHOENIX.turn, () => { glass(s); });
  for (const [word, x, z, turn, up, size, colour, upright] of SIGNS) s.at([x, Y + up, z], turn, () => { const { wide } = neonSign(s, word, { size, colour, upright, both: up > 2, power: 9, glow: .66, sides: 6 }); if (up > 2) for (const e of [-1, 1]) { s.tube([[e * (wide / 2 + .1), -up, 0], [e * (wide / 2 + .1), 1.9, 0]], .07, IRON, 8); s.tube([[e * (wide / 2 + .1), 0, 0], [e * wide / 2, 0, 0]], .04, IRON, 6); } else for (const e of [-.4, .4]) s.box([e * wide - .06, -up, -.3], [e * wide + .06, 0, .3], WOOD); });
  for (const [x, z, kind, lean] of POSTS) s.at([x, Y + .02, z], -90 + lean * 3, () => { post(s, kind); });
  s.at([184.9, Y + .02, 196.6], -90, () => { dead(s, 5, 2); }); s.at([168.8, Y + .02, 215.6], 0, () => { dead(s, 3, 4); }); s.at([179, Y + .02, 239.2], 90, () => { dead(s, 5, 1); }); s.at([BENCH.x, Y + .02, BENCH.z], BENCH.turn, () => { bench(s); });
}
