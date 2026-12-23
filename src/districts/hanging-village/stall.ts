// Three things people have put up here: a kitchen on the planks at the head of the stair to the second row, where he eats; the mender's bench over it, on the third; and, on the second street, old
// steps of the path tied across the flight that goes down to the yards, with a notice: nobody has been let down there since the houses stand on the path.
import type { Veil } from '../../core/physics';
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { HEMP, IRON, lantern, lashing, luck, slack } from './houses';
import { PATH, floorOf } from './where';

/** so many old steps are tied up there */
const TAKEN = 7, Y = 331.25;
const wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.35 * k, 1.08 * k, .82 * k], wet: .3, grime: .45 }), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .45 }, TIN: Paint = { scan: 'metal-flaking', tint: [.8, .84, .82], wet: .5, grime: .5 };

/** where the steps are tied up: from x, to x, along which z, how high: from the rock to the flight that goes on up, on the landing before the first house */
export const BAR = { x: [-177.9, -174.66], y: Y, z: -156.62, high: 2.35 } as const;
export function bar(s: Shape): void {
  const { x: [a, b], z, high } = BAR, posts = [a + .22, -175.95, b - .06];
  for (const x of posts) { s.tube([[x, Y - .3, z], [x + .02, Y + high, z]], .062, wood(1.05), 8, true); s.tube([[x, Y + 1.5, z - .02], [x, Y - .1, z - 1]], .04, OLD, 6); }
  // each step as long as the path is wide; two of them reach across it, one after the other, and hardly one lies level
  for (let k = 0; k < TAKEN; k++) {
    const y = Y + .2 + k * .29, c = luck('taken', k), lean = (luck('lean', k) - .5) * .16, from = k % 2 ? a + .05 : b - PATH.wide - .02, x0 = from + (c - .5) * .12, w = .115;
    s.quad([x0, y - w, z + .1], [x0 + PATH.wide, y + lean - w, z + .1], [x0 + PATH.wide, y + lean + w, z + .1], [x0, y + w, z + .1], wood(.75 + c * .5)); s.quad([x0, y + w, z + .1], [x0 + PATH.wide, y + lean + w, z + .1], [x0 + PATH.wide, y + lean + w, z + .06], [x0, y + w, z + .06], wood(.9 + c * .4));
    s.quad([x0 + PATH.wide, y + lean - w, z + .06], [x0, y - w, z + .06], [x0, y + w, z + .06], [x0 + PATH.wide, y + lean + w, z + .06], wood(.7 + c * .4));
    for (const x of posts) if (x > x0 && x < x0 + PATH.wide) lashing(s, [x, y + lean * (x - x0) / PATH.wide, z + .02], .1, 2);
  }
  for (const y of [2.2, 1.95]) for (let i = 0; i < 2; i++) slack(s, [posts[i]!, Y + y, z], [posts[i + 1]!, Y + y, z], .13, .028, HEMP, 9);
  s.box([-177.8, Y + 1.18, z + .12], [-175.82, Y + 1.7, z + .16], OLD, { bevel: .01 }); s.board({ id: 'no-way', at: [-177.75, Y + 1.21, z + .165], wide: 1.88, tall: .47, glow: 0 });
  // a storm lamp on the post beside it, or nobody can read it under the stair
  s.box([-175.6, Y + 1.72, z + .14], [-175.38, Y + 1.74, z + .3], OLD); lantern(s, [-175.57, Y + 1.46, z + .15], [-175.41, Y + 1.7, z + .29]); s.lamp({ at: [-175.7, Y + 1.62, z + .7], colour: [1, .68, .36], power: 9, reach: 4.5, kind: 'lamp' });
}

/** the kitchen: its counter's front looks out over the drop, he stands before it, and she cooks behind it */
export const KITCHEN = { y: floorOf(1) + .03, front: -174.84, back: -175.42, z: [-122.3, -120.1], top: .94 } as const;
/** the mender: as the kitchen, a floor higher, where the rock leaves a little less room */
export const MENDER = { y: floorOf(2) + .03, front: -175.14, back: -175.66, z: [-122.3, -120.1], top: .94 } as const;
type Stall = typeof KITCHEN | typeof MENDER;
export const kitchen = (s: Shape): void => stall(s, KITCHEN);
function stall(s: Shape, at: Stall): void {
  const { y, front, back, z: [a, b], top } = at, mid = (a + b) / 2, n = 8;
  for (let i = 0; i < n; i++) { const c = luck('counter', i), z0 = a + (b - a) * i / n; s.box([front - .04, y, z0 + .006], [front, y + top - .05, z0 + (b - a) / n - .006], wood(.8 + c * .45), { skip: 'xy' }); }
  for (const z of [a, b - .04]) s.box([back, y, z], [front - .04, y + top - .05, z + .04], wood(.85), { skip: 'y' });
  s.box([back - .06, y + top - .05, a - .08], [front + .09, y + top, b + .08], wood(1.15), { bevel: .012 }); s.box([back, y + .42, a + .04], [front - .06, y + .45, b - .04], OLD);
  // a roof of tin on four poles, higher over the drop, so that the light comes in on the pots
  const high = (x: number): number => y + 2.5 + (x - back) * .16, x0 = back - 1.05, x1 = front + .5;
  for (const x of [x0 + .1, front + .02]) for (const z of [a - .02, b + .02]) { s.tube([[x, y, z], [x, high(x), z]], .042, wood(1.1), 7); lashing(s, [x, high(x) - .1, z], .06, 2); }
  for (const x of [x0 + .1, front + .02]) s.tube([[x, high(x), a - .35], [x, high(x), b + .35]], .04, wood(1), 6, true);
  for (let i = 0; i < 9; i++) { const z0 = a - .4 + (b - a + .8) * i / 9, z1 = z0 + (b - a + .8) / 9 + .03, up = .05 + (i % 2) * .018; s.quad([x0, high(x0) + up, z1], [x1, high(x1) + up, z1], [x1, high(x1) + up, z0], [x0, high(x0) + up, z0], TIN); s.quad([x0, high(x0) + up - .012, z0], [x1, high(x1) + up - .012, z0], [x1, high(x1) + up - .012, z1], [x0, high(x0) + up - .012, z1], TIN); }
  // a bulb on its wire over the pots, and a lamp of oiled paper on each front pole, which lights whoever stands there
  s.tube([[back + .1, high(back) - .02, mid], [back + .1, y + 1.82, mid]], .008, OLD, 4); s.tube([[back + .1, y + 1.74, mid], [back + .1, y + 1.83, mid]], .035, { scan: 'plain', tint: [1, .72, .4], glow: .5 }, 8, true); s.lamp({ at: [back + .1, y + 1.72, mid], colour: [1, .7, .4], power: 9, reach: 3.6, kind: 'lamp' });
  for (const z of [a - .02, b + .02]) { const x = front + .16; s.tube([[front + .02, y + 2.2, z], [x, y + 2.2, z], [x, y + 2.08, z]], .014, OLD, 5); lantern(s, [x - .09, y + 1.8, z - .09], [x + .09, y + 2.07, z + .09]); s.lamp({ at: [x + .35, y + 1.8, z + (z < mid ? .3 : -.3)], colour: [1, .68, .36], power: 13, reach: 4.2, kind: 'lamp' }); }
}
/** what lies on his bench and hangs over it: a grindstone, a vice, a hammer, and irons that somebody has worn thin */
export function mender(s: Shape): void {
  stall(s, MENDER); const { y, front, back, z: [a, b], top } = MENDER, t = y + top, x = (front + back) / 2, STONE: Paint = { scan: 'concrete-stained', tint: [.8, .76, .7], wet: .3, grime: .5 }, BRIGHT: Paint = { scan: 'metal-flaking', tint: [1.1, 1.05, 1], wet: .6, grime: .2 };
  // the stone turns in a trough of water; its crank looks to him
  for (const e of [-.16, .16]) s.box([x - .17, t, a + .36 + e - .02], [x + .17, t + .2, a + .36 + e + .02], OLD, { bevel: .005 }); s.box([x - .17, t, a + .22], [x + .17, t + .1, a + .5], OLD); s.tube([[x, t + .22, a + .3], [x, t + .22, a + .42]], .17, STONE, 16, true); s.tube([[x, t + .22, a + .42], [x, t + .22, a + .6], [x - .1, t + .22, a + .6], [x - .1, t + .22, a + .68]], .011, IRON, 6);
  // the vice, with a hook in its jaws
  s.box([x - .09, t, mid(a, b) - .1], [x + .09, t + .05, mid(a, b) + .1], IRON, { bevel: .008 }); for (const e of [-.055, .055]) s.box([x - .05, t + .05, mid(a, b) + e - .03], [x + .05, t + .19, mid(a, b) + e + .03], IRON, { bevel: .008 }); s.tube([[x, t + .11, mid(a, b) + .08], [x, t + .11, mid(a, b) + .24]], .012, BRIGHT, 7); s.tube([[x - .08, t + .11, mid(a, b) + .22], [x + .08, t + .11, mid(a, b) + .22]], .007, BRIGHT, 5);
  iron(s, [x, t + .36, mid(a, b)], .07, BRIGHT);
  // a block with a hammer on it, and a tin of rivets
  s.tube([[x, t, b - .36], [x, t + .12, b - .36]], .1, OLD, 12, true); s.box([x - .035, t + .12, b - .42], [x + .035, t + .165, b - .3], IRON, { bevel: .006 }); s.tube([[x, t + .142, b - .4], [x + .02, t + .13, b - .1]], .012, wood(1.2), 6); s.tube([[x - .14, t, b - .12], [x - .14, t + .07, b - .12]], .045, TIN, 12, true);
  // on a rail under the roof, over his shoulder: mended irons, and a coil of line for each
  s.tube([[back - .2, y + 2, a + .05], [back - .2, y + 2, b - .05]], .018, IRON, 7); for (let i = 0; i < 6; i++) { const z = a + .25 + i * .34, r = .06 + luck('iron', i) * .03; s.tube([[back - .2, y + 2.01, z], [back - .2, y + 1.88, z]], .005, IRON, 3); iron(s, [back - .2, y + 1.88, z], r, i % 3 ? IRON : BRIGHT); }
}
const mid = (a: number, b: number): number => (a + b) / 2;
/** a hook as he throws it: a shank and three claws; its ring at that place */
function iron(s: Shape, [x, y, z]: V3, r: number, by: Paint): void { s.tube([[x, y, z], [x, y - r * 2.4, z]], r * .14, by, 4); for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3 + .4, c = Math.cos(t), d = Math.sin(t); s.tube([[x, y - r * 2.4, z], [x + c * r * .7, y - r * 2.5, z + d * r * .7], [x + c * r * 1.2, y - r * 1.9, z + d * r * 1.2]], r * .11, by, 4); } }
/** a stall's roof, for the lens alone */
const lidOf = (K: Stall): Veil => { const x0 = K.back - 1.05, x1 = K.front + .5, a = Math.atan(.16); return { x: (x0 + x1) / 2, y: K.y + 2.55 + ((x0 + x1) / 2 - K.back) * .16, z: (K.z[0] + K.z[1]) / 2, hx: (x1 - x0) / 2 / Math.cos(a), hy: .05, hz: (K.z[1] - K.z[0]) / 2 + .4, rot: { x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) } }; };
export const stallLids = (): Veil[] => [KITCHEN, MENDER].map(lidOf);
export const stallSolids = (): Solid[] => [
  ...[KITCHEN, MENDER].map((K): Solid => ({ x: (K.front + K.back) / 2, y: K.y + K.top / 2, z: (K.z[0] + K.z[1]) / 2, hx: (K.front - K.back) / 2 + .06, hy: K.top / 2, hz: (K.z[1] - K.z[0]) / 2 + .06, tone: 'wall' })),
  { x: (BAR.x[0] + BAR.x[1]) / 2, y: BAR.y + BAR.high / 2, z: BAR.z, hx: (BAR.x[1] - BAR.x[0]) / 2, hy: BAR.high / 2, hz: .12, tone: 'wall' },
];
