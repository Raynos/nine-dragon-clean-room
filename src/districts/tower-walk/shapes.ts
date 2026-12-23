// The shapes of the maintenance walk round the New Tower's foot, for a worker (src/zone/city/shapes.ts): a steel grating on brackets, a plain railing, caged lamps, and two fan houses in the way.
import { Shape, type Paint } from '../../look/parts/shape';
import { painted } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { ARM, FANS, FIRST, floors, frame, half, HOUSE, LAST, OUT, RAIL, rails, solids, WIDE } from './plan';

const PLATE: Paint = { scan: 'metal-sheet', tint: [1.05, 1.08, 1.04], metal: .25, wet: .55, grime: .5 }, EDGE = painted([.42, .27, .03], { wet: .5 }), STEEL: Paint = { scan: 'metal-green', tint: [.5, .55, .5], wet: .5, grime: .8 };
const BAR = painted([.05, .1, .09], { wet: .5 }), DARK: Paint = { scan: 'plain', tint: [.03, .035, .035], wet: .5, grime: .5 }, HOOD: Paint = { scan: 'metal-flaking', tint: [.55, .58, .54], wet: .4, grime: .9 }, GLASS: Paint = { scan: 'plain', tint: [1, .72, .42], glow: .5 };
/** m between the posts of the railing, at most */
const POSTS = 2.3;

function railing(s: Shape, [x0, z0]: readonly [number, number], [x1, z1]: readonly [number, number]): void {
  const long = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(long / POSTS)); for (const [y, r] of [[RAIL, .026], [.6, .018]] as const) s.tube([[x0, y, z0], [x1, y, z1]], r, BAR, 6, true);
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; s.box([x - .025, -.12, z - .025], [x + .025, RAIL, z + .025], BAR, { skip: 'yY' }); }
  s.box([Math.min(x0, x1) - .012, 0, Math.min(z0, z1) - .012], [Math.max(x0, x1) + .012, .13, Math.max(z0, z1) + .012], BAR, { skip: 'y' });
}
/** a caged lamp on a post of the railing, turned in to the walk */
function lamp(s: Shape, x: number, z: number): void {
  s.tube([[x, 0, z], [x, 2.35, z], [x, 2.5, z - .1], [x, 2.5, z - .3]], .024, BAR, 6, true); s.tube([[x, 2.52, z - .34], [x, 2.44, z - .34]], .13, STEEL, 10, true); s.tube([[x, 2.44, z - .34], [x, 2.28, z - .34]], .055, GLASS, 8, true);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; s.tube([[x + Math.cos(a) * .09, 2.45, z - .34 + Math.sin(a) * .09], [x + Math.cos(a) * .085, 2.24, z - .34 + Math.sin(a) * .085]], .006, BAR, 4); }
  s.lamp({ at: [x, 2.25, z - .36], colour: [1, .7, .4], power: 46, reach: 10, kind: 'lamp' });
}
/** the fan house: a steel box against the wall, louvres to both landings, a round fan behind bars to the outside */
function house(s: Shape): void {
  const { x, z, high } = HOUSE; s.box([-x, 0, -.4], [x, high, z], HOOD, { skip: 'yz', bevel: .02 }); s.box([-x - .08, high - .06, -.4], [x + .08, high + .06, z + .1], STEEL, { bevel: .015 });
  for (const e of [-1, 1]) { s.box([Math.min(e * x, e * (x + .02)), .5, .5], [Math.max(e * x, e * (x + .02)), 2.2, 2.1], DARK); for (let y = .6; y < 2.15; y += .17) s.quad([e * (x + .02), y + .1, e > 0 ? 2.1 : .5], [e * (x + .02), y + .1, e > 0 ? .5 : 2.1], [e * (x + .09), y, e > 0 ? .5 : 2.1], [e * (x + .09), y, e > 0 ? 2.1 : .5], STEEL); }
  s.tube([[0, 1.4, z], [0, 1.4, z + .05]], .98, STEEL, 24, true); s.tube([[0, 1.4, z + .05], [0, 1.4, z + .055]], .88, DARK, 24, true); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .3; s.tube([[0, 1.4, z + .07], [Math.cos(a) * .84, 1.4 + Math.sin(a) * .84, z + .07]], .05, PLATE, 5); } for (const y of [-.6, -.3, 0, .3, .6]) { const w = Math.sqrt(.88 ** 2 - y * y); s.tube([[-w, 1.4 + y, z + .13], [w, 1.4 + y, z + .13]], .012, BAR, 5); }
  // a line of yellow on the landings' edges, where one jumps
  for (const e of [-1, 1]) { const a = e * ARM.from, b = e * (ARM.from + .14); s.box([Math.min(a, b), 0, WIDE + .15], [Math.max(a, b), .012, OUT.from], EDGE, { skip: 'y' }); }
}
export const shapes: Shapes = () => {
  const s = new Shape(), wet = new Shape();
  for (let n = FIRST; n <= LAST; n++) { const { at, turn } = frame(n);
    wet.at(at, turn, () => { for (const [a, b, c, d] of floors(n)) { const full = c === 0, l = full && a < 0 ? -half(0) : a, r = full ? half(0) : b; wet.quad([a, 0, d], [b, 0, d], [r, 0, c], [l, 0, c], PLATE, { normal: [0, 1, 0], uv: [[a, -d], [b, -d], [r, -c], [l, -c]] }); } });
    s.at(at, turn, () => {
      for (const [a, b, c, d] of floors(n)) { s.box([a, -.16, d - .06], [b, -.005, d], STEEL, { bevel: .008 }); if (c > 0) for (const x of [a, b]) s.box([x - .03, -.16, c], [x + .03, -.005, d], STEEL); s.quad([a, -.03, c], [b, -.03, c], [b, -.03, d], [a, -.03, d], DARK, { normal: [0, -1, 0] }); for (let x = a + 1.1; x < b - .5; x += 2.2) s.tube([[x, -.1, d - .1], [x, -.1, Math.max(c, 1.2)]], .05, STEEL, 5); }
      // brackets down to the wall under the ledge; longer ones carry the way round a fan house
      const far = (FANS as readonly number[]).includes(n); for (const x of n === LAST ? [3.6] : far ? [-2.8, 2.8] : [-2.2, 2.2]) { const z = far ? OUT.to - .3 : WIDE - .25; s.tube([[x, -.12, z], [x, far ? -5 : -2.2, .9]], far ? .09 : .06, STEEL, 6); s.tube([[x, -.14, z], [x, -.14, .9]], .05, STEEL, 5); }
      for (const line of rails(n)) line.slice(1).forEach((q, i) => railing(s, line[i]!, q)); if (far) house(s); if (n % 2 === 1 && n < LAST) lamp(s, 0, WIDE - .06); if (far) lamp(s, 0, OUT.to - .06);
    });
  }
  return { look: { shapes: { 'tower-walk': s }, wet, lens: [] }, prints: [], lamps: s.lamps, solids: [], ground: { solids: solids() } };
};
