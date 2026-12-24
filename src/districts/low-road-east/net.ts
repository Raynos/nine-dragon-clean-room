// The net over the yard of the low road, rope by rope, from the roof of the houses to the next house: what falls off the city stays in it. It lies full of hats, umbrellas, cases and coats, and three
// lanterns that fell in still burn. It gives when something lands in it, and that comes about every quarter of a minute: falls.ts moves both.
import { lantern } from '../../look/parts/parts';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { plain } from '../../look/things/make';
import { thing, type Kind } from './found';
import { NET } from './where';

const ROPE: Paint = plain([.58, .45, .24], { grime: .3 }), IRON = plain([.03, .035, .04], { wet: .5 }), BLUE = plain([.07, .22, .46], { grime: .2 }), MESH = .72;
/** where it hangs deeper, because something lies there: x, z, m */
const HEAVY = [[53.6, 82.2, .3], [58.8, 84.4, .55], [55.6, 87.6, .4], [59.6, 89.4, .25], [57, 80.8, .2], [55.4, 84.6, .35], [57.6, 87, .3]] as const;
/** its height: hung up at both houses, deepest in the middle, and deeper where something lies */
export const high = (x: number, z: number): number => { const v = (z - NET.z0) / (NET.z1 - NET.z0), u = (x - NET.x0) / (NET.x1 - NET.x0); return NET.y - NET.sag * 4 * v * (1 - v) * (.55 + 1.8 * u * (1 - u)) - HEAVY.reduce((a, [hx, hz, d]) => a + d * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / .8), 0); };
/** the lanterns in it, whose light falls on the yard: x, z */ export const BURNS = [[54.6, 85.6], [58.4, 82.6], [58, 88.4]] as const;
/** where nothing lies yet: there it comes down (falls.ts) */
export const FREE = [[56.6, 85.4], [54, 88.8], [57, 82.4], [59.6, 86.4], [53.8, 83.8], [56.8, 90], [59.8, 81.6]] as const;
const LIE: readonly Kind[] = ['hat', 'case', 'open', 'shoes', 'coat', 'bag', 'felt', 'drum', 'umbrella', 'cage', 'pile', 'kettle'];
const rope = (from: readonly [number, number], to: readonly [number, number], n: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const x = from[0] + (to[0] - from[0]) * i / n, z = from[1] + (to[1] - from[1]) * i / n; return [x, high(x, z), z]; });

/** the hooks in both walls: they don't move with it */
export function hooks(s: Shape): void { const { x0, x1, z0, z1, y } = NET, nx = Math.round((x1 - x0) / MESH); for (let i = 0; i <= nx; i += 2) { const x = x0 + (x1 - x0) * i / nx; for (const [z, d] of [[z0, -.2], [z1, .3]] as const) s.tube([[x, y, z], [x, y + .06, z + d]], .03, IRON, 5, true); } }
/** the net and all that lies in it, as they hang at rest, in the city's metres */
export function net(): Shape {
  const s = new Shape(), { x0, x1, z0, z1 } = NET, nx = Math.round((x1 - x0) / MESH), nz = Math.round((z1 - z0) / MESH), r = dice(53);
  for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, edge = i === 0 || i === nx; s.tube(rope([x, z0], [x, z1], nz), edge ? .05 : .021, ROPE, edge ? 5 : 4, true); }
  for (let k = 0; k <= nz; k++) { const z = z0 + (z1 - z0) * k / nz; s.tube(rope([x0, z], [x1, z], nx), k === 0 || k === nz ? .05 : .021, ROPE, 4, true); }
  for (let i = 0; i < 34; i++) {
    const [hx, hz] = HEAVY[i % HEAVY.length]!, a = r() * Math.PI * 2, d = Math.sqrt(r()) * 1.15, x = Math.min(x1 - .5, Math.max(x0 + .5, hx + Math.cos(a) * d)), z = Math.min(z1 - .8, Math.max(z0 + .8, hz + Math.sin(a) * d)); if (FREE.some(([fx, fz]) => Math.hypot(fx - x, fz - z) < .55) || BURNS.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < .4)) continue;
    thing(s, LIE[Math.floor(r() * LIE.length)]!, Math.floor(r() * 97), false, [x, high(x, z) + .02, z], r() * 360);
  }
  for (const [i, [x, z]] of BURNS.entries()) s.at([x, high(x, z) + .24, z], 0, () => { lantern(s, { size: .27, colour: i ? [1, .5, .13] : [1, .22, .08] }); });
  // a kite of blue paper, and its tail that hangs through
  s.at([57, high(57, 80.8) + .06, 80.8], 40, () => { s.quad([-.6, 0, 0], [0, .14, .5], [.6, 0, 0], [0, .12, -.75], BLUE); s.quad([0, .12, -.75], [.6, 0, 0], [0, .14, .5], [-.6, 0, 0], BLUE); s.tube([[0, .1, -.7], [.1, -.3, -.8], [-.05, -.8, -.75], [.06, -1.25, -.8]], .02, BLUE, 4); });
  s.lamps.length = 0; return s;
}
