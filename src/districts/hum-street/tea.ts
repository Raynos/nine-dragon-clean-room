// The tea cart on the Gauge's bridge, between the landing and the trolley: it stands on the live row and boils with what runs under it. A striped red roof, a string of
// odd bulbs, three glowing rings with kettles on them. In the bridge's own metres (bridge-where.ts): x along it, z to the side; one buys from its middle, and she stands at the rail.
import * as THREE from 'three/webgpu';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { cloth } from '../../look/things/make';
import { CART, UP } from './bridge-where';
import { BRASS, CHINA, COPPER, INOX, IRON, PLANK, RUBBER, STEEL, WARM, WORN_INOX, bulb, can, live, p, painted, plain, turned, wire } from './made';

const LONG = CART.to - CART.from, DEEP = CART.far - CART.near, TOP = .92, TEAL: Paint = painted([.03, .2, .18], { grime: .55, wet: .3 }), RED: Paint = painted([.5, .05, .03], { grime: .4, wet: .3 }), CREAM: Paint = plain([.95, .74, .42], { glow: .5 }), SIGN: Paint = plain([.62, .045, .025], { glow: .16 });
const GLOW: Paint = plain([1, .2, .04], { glow: 1 }), BLIND: Paint = plain([.56, .035, .022], { grime: .35, wet: .3 }), STRIPE: Paint = plain([.72, .55, .3], { grime: .35, wet: .3 });
/** where its three rings are, along the cart from its middle, and what stands on each */
const RINGS = [[-.55, 'copper'], [-.08, 'steel'], [.4, 'pot']] as const, BACK = .12;
/** what steams, on the bridge */
export const STEAMS: readonly { at: V3; high: number; wide: number; thick: number }[] = RINGS.map(([x, is]) => ({ at: [(CART.from + CART.to) / 2 + x + (is === 'pot' ? 0 : .2), UP + TOP + (is === 'pot' ? .3 : .3), (CART.near + CART.far) / 2 + BACK], high: is === 'pot' ? 1.1 : .7, wide: is === 'pot' ? .24 : .09, thick: is === 'pot' ? .6 : .4 }));

const ring = (s: Shape, at: V3, q: number, thick: number, paint: Paint): void => s.tube(Array.from({ length: 19 }, (_, i): V3 => [at[0] + Math.cos(i / 18 * 6.2832) * q, at[1], at[2] + Math.sin(i / 18 * 6.2832) * q]), thick, paint, 5);
function kettle(s: Shape, [x, y, z]: V3, q: number, paint: Paint): void {
  turned(s, [x, y, z], [[q * .9, 0], [q, q * .3], [q * .96, q * .9], [q * .62, q * 1.35], [q * .3, q * 1.42], [q * .28, q * 1.5], [0, q * 1.52]], paint, 18); can(s, [x, y + q * 1.52, z], q * .1, q * .18, BRASS, 8);
  s.tube([[x + q * .85, y + q * .5, z], [x + q * 1.25, y + q * .8, z], [x + q * 1.45, y + q * 1.3, z]], q * .13, paint, 8); s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = Math.PI * i / 8; return [x + Math.cos(a) * q * .75, y + q * 1.05 + Math.sin(a) * q * 1.15, z]; }), q * .055, RUBBER, 6);
}
/** tea, as one paints it with a broad brush: from, to, a metre high */
const TEA: readonly (readonly [number, number, number, number])[] = [[-.36, .9, .36, .9], [-.15, 1, -.15, .8], [.15, 1, .15, .8], [0, .76, -.42, .46], [0, .76, .42, .46], [-.26, .4, .26, .4], [0, .52, 0, 0], [-.04, .36, -.3, .1], [.04, .36, .3, .1]];

export function teaCart(s: Shape): void {
  s.at([(CART.from + CART.to) / 2, UP, (CART.near + CART.far) / 2], 0, () => {
    const l = LONG / 2, d = DEEP / 2, across = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    // on two wheels and two legs; a body in teal with red boards let in, its counter in tin
    for (const z of [-d + .02, d - .06]) { s.at([.42, .27, z], 0, () => { can(s, [0, 0, 0], .27, .045, RUBBER, 20, WORN_INOX); can(s, [0, -.01, 0], .06, .07, BRASS, 10); }, across); s.box([-l + .1, 0, z], [-l + .15, .34, z + .05], IRON); }
    s.box([-l + .02, .32, -d + .04], [l - .02, TOP - .04, d - .04], TEAL, { bevel: .012 }); for (let i = 0; i < 3; i++) { const x = -l + .1 + i * (LONG - .16) / 3; s.box([x, .4, -d + .022], [x + (LONG - .16) / 3 - .06, TOP - .12, -d + .042], RED, { bevel: .006 }); }
    s.box([-l, TOP - .04, -d], [l, TOP, d], INOX, { bevel: .008 }); s.box([l, TOP - .16, -d + .1], [l + .32, TOP - .12, d - .1], PLANK, { bevel: .006 }); s.tube([[-l, .7, -d + .08], [-l - .26, .78, -d + .08], [-l - .26, .78, d - .08], [-l, .7, d - .08]], .017, STEEL, 6);
    // its rings hang on the row under it, with a lamp to say so
    for (const [x, is] of RINGS) {
      ring(s, [x, TOP + .016, BACK], .1, .012, GLOW); ring(s, [x, TOP + .016, BACK], .062, .011, GLOW); ring(s, [x, TOP + .02, BACK], .135, .01, IRON); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832 + .4; s.box([x + Math.cos(a) * .1 - .012, TOP, BACK + Math.sin(a) * .1 - .012], [x + Math.cos(a) * .1 + .012, TOP + .05, BACK + Math.sin(a) * .1 + .012], IRON); }
      if (is === 'copper') kettle(s, [x, TOP + .05, BACK], .15, COPPER); else if (is === 'steel') kettle(s, [x, TOP + .05, BACK], .125, WORN_INOX); else { can(s, [x, TOP + .05, BACK], .15, .24, INOX, 18, plain([.12, .05, .02], { wet: 1 })); for (const k of [-1, 1]) s.box([x + k * .15 - .02, TOP + .2, BACK - .04], [x + k * .15 + .02, TOP + .22, BACK + .04], RUBBER); }
      wire(s, [x, TOP - .06, d - .02], [x * .4, .1, d + .02], .12, .014, RUBBER, 9);
    }
    live(s, [-.02, .03, d + .04], true);
    // cups in a row, a tray of tarts, two flasks, a tin for the money
    for (let i = 0; i < 7; i++) turned(s, [-l + .12 + i * .1, TOP, -d + .1 + (i % 2) * .02], [[.022, 0], [.036, .05], [.032, .05], [.02, .008], [0, .008]], CHINA, 10); s.box([.12, TOP, -d + .05], [.56, TOP + .015, -d + .24], WORN_INOX, { bevel: .004 });
    for (let i = 0; i < 8; i++) { const x = .18 + (i % 4) * .105, z = -d + .1 + Math.floor(i / 4) * .09; can(s, [x, TOP + .015, z], .038, .022, plain([.6, .33, .12], { grime: .3 }), 10, plain([.95, .62, .1], { wet: .7 })); }
    for (const [x, c] of [[.68, RED], [.77, TEAL]] as const) { can(s, [x, TOP, BACK + .05], .042, .24, c, 12); can(s, [x, TOP + .24, BACK + .05], .034, .06, WORN_INOX, 12); } can(s, [.7, TOP, -d + .13], .05, .09, BRASS, 12);
    // four posts, a striped cloth over them, and the odd bulbs she has found, one of them dead
    const high = 2.12, w = l + .14, e = d + .3; for (const x of [-l + .05, l - .05]) for (const z of [-d + .05, d - .05]) s.tube([[x, .5, z], [x, high + .06, z]], .018, STEEL, 6); for (const z of [-d + .05, d - .05]) s.tube([[-l, high, z], [l, high, z]], .015, STEEL, 6); s.tube([[-w, high + .27, 0], [w, high + .27, 0]], .017, STEEL, 6);
    const sag = (u: number): number => Math.sin(u * Math.PI * 2) ** 2 * .025, hem = (u: number): number => .13 + Math.abs(Math.sin(u * Math.PI * 7)) * .045, all = e * 2 + .3;
    cloth(s, (u, v): V3 => { const x = (u - .5) * 2 * w, q = v * all; if (q < .15) return [x, high + .02 - sag(u) - (1 - q / .15) * hem(u), -e - .012]; if (q > all - .15) return [x, high + .02 - sag(u) - (1 - (all - q) / .15) * hem(u), e + .012]; const z = q - .15 - e; return [x, high + .02 + (1 - Math.abs(z) / e) * .27 - sag(u) * (Math.abs(z) / e), z]; }, 28, 16, BLIND, { wide: w * 2, tall: all, stripes: STRIPE });
    const BULBS = [[.045, 1], [.032, .9], [.056, 1], [.03, 0], [.04, .95], [.05, 1], [.034, .85]] as const, cord = (t: number): V3 => [-w + t * 2 * w, high - .1 - Math.sin(t * Math.PI) * .09, -e + .06]; s.tube(Array.from({ length: 13 }, (_, i) => cord(i / 12)), .006, RUBBER, 4);
    BULBS.forEach(([q, glow], i) => { const [x, y, z] = cord((i + .5) / BULBS.length); bulb(s, [x, y - q * 2.3 - .01, z], q, glow, i % 3 === 1 ? [1, .5, .16] : [1, .76, .42]); });
    s.lamp({ at: [-.15, 1.82, -.42], colour: WARM, power: 13, reach: 5.5, kind: 'lamp' }); s.lamp({ at: [-.1, TOP + .3, BACK], colour: [1, .3, .08], power: 5, reach: 2.4, kind: 'lamp' });
    // the word itself, on a cloth at its end, to whoever comes over from the landing; and again at the other
    for (const k of [-1, 1]) s.at([k * (w + .03), 1.42, -.02], k * 90, () => { cloth(s, (u, v): V3 => [(u - .5) * .44, .58 - v * .58, Math.sin(v * 2.4 + u) * .012], 6, 8, SIGN, { wide: .44, tall: .58 }); s.tube([[-.25, .59, 0], [.25, .59, 0]], .011, PLANK, 5); s.tube([[0, .59, 0], [0, .76, -.05]], .006, RUBBER, 4); for (const [a, b, c, f] of TEA) s.tube([[a * .4, .1 + b * .4, .022], [c * .4, .1 + f * .4, .022]], .019, CREAM, 5); });
    s.box([-l + .06, .02, d - .3], [-l + .34, .28, d - .06], p('wood-planks', [1.1, .9, .7], { grime: .6 }), { bevel: .008 });
  });
}
