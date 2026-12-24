// What grows in the meadow: long grass in tufts with white flowers between, a pine, bamboo; the stones he walks on, and the two beams the boat lies on, with a lantern at its bow.
import { Green } from '../../look/green/green';
import { lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { between } from '../../look/things/make';
import { bamboo, blades, cloudPine } from '../cloud-gardens/plants';
import { sheet, TURF } from '../dam-gardens/grown';
import { byBoat, GRASS, GROVE, HEDGES, inside, NET, PINE } from './plan';
import { BENCH, BOAT, NORTH, SOUTH, STEPS, Y } from './where';

type RGB = readonly [number, number, number];
/** the place on the leaves' page that is plain white */ const PLAIN = [.00390625, .9947916666666666] as const;
const BEAM: Paint = { scan: 'wood-dark', tint: [1.5, 1.15, .85], wet: .3, grime: .7 }, STONE: Paint = { scan: 'paving-granite', tint: [.8, .8, .7], wet: .5, grime: .8 };
/** the grass, in the wet floor's own shape */ export function meadow(wet: Shape): void { sheet(wet, GRASS, TURF, Y); }
const legs = STEPS.flatMap((way) => way.slice(1).map((b, i) => [way[i]!, b] as const));
/** m to the nearest stone's line */
const toStep = (x: number, z: number): number => Math.min(...legs.map(([[ax, az], [bx, bz]]) => { const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * k, z - az - dz * k); }));
export function grow(s: Shape, g: Green): void {
  const r = dice(613), box = { x0: -140, x1: -98.5, z0: NORTH, z1: SOUTH };
  for (const [[ax, az], [bx, bz]] of legs) { const n = Math.round(Math.hypot(bx - ax, bz - az) / .78); for (let i = 0; i < n; i++) { const k = (i + .5) / n, w = between(r, .2, .3), d = between(r, .17, .24); s.at([ax + (bx - ax) * k + between(r, -.1, .1), Y, az + (bz - az) * k + between(r, -.1, .1)], between(r, 0, 180), () => s.box([-w, -.05, -d], [w, .035, d], STONE, { bevel: .03 })); } }
  blades(g, 61, box, Y + .005, (x, z) => inside(x, z, .05) && toStep(x, z) > .3);
  // tufts: high at the edges and between the stones and the houses, low where one walks and sits
  for (let i = 0; i < 5200; i++) {
    const x = between(r, box.x0, box.x1), z = between(r, box.z0, box.z1), step = toStep(x, z); if (!inside(x, z, .25) || step < .55 || Math.hypot(x - BENCH[0], z - BENCH[1]) < 1.5 || Math.hypot(x - BOAT[0], z - BOAT[1]) < 1.3) continue;
    const patch = .5 + .5 * Math.sin(x * .55 + 1.3 * Math.sin(z * .31)) * Math.sin(z * .47 + x * .13), high = (.2 + .42 * patch) * Math.min(1, step / 2) * between(r, .75, 1.25); if (patch < .16) continue;
    const m = between(r, .75, 1.3), dry = r() < .2, beat = r(), tint = (k: number): RGB => (dry ? [.5 * m * k, .42 * m * k, .15 * m * k] : [.2 * m * k, .4 * m * k, .09 * m * k]);
    for (let k = 0; k < 9; k++) { // single blades, one bent triangle pair each, dark at the foot and light at the tip
      const a = r() * 6.28, h = Math.max(.1, high * between(r, .6, 1.25)), w = between(r, .006, .012), c = Math.cos(a) * w, q = Math.sin(a) * w, lx = between(r, -.4, .4) * h, lz = between(r, -.4, .4) * h, fx = x + between(r, -.08, .08), fz = z + between(r, -.08, .08), n: V3 = [Math.cos(a + 1.57) * .35, .93, Math.sin(a + 1.57) * .35];
      const A = g.point([fx - c, Y, fz - q], n, ...PLAIN, tint(.4), .55, 0, beat), B = g.point([fx + c, Y, fz + q], n, ...PLAIN, tint(.4), .55, 0, beat), C = g.point([fx + lx * .35 - c * .8, Y + h * .6, fz + lz * .35 - q * .8], n, ...PLAIN, tint(.85), .9, .25, beat), D = g.point([fx + lx * .35 + c * .8, Y + h * .6, fz + lz * .35 + q * .8], n, ...PLAIN, tint(.85), .9, .25, beat), T = g.point([fx + lx, Y + h, fz + lz], n, ...PLAIN, tint(1.35), 1, .5, beat); g.tri(A, B, C); g.tri(B, D, C); g.tri(C, D, T);
    }
    if (r() < .2) { const f = high * 1.05 + .06, X = x + .04, N: V3 = [0, 1, 0], white: RGB = r() < .7 ? [1.5, 1.45, 1.25] : [1.5, 1.05, .3]; g.stem([[x, Y, z], [X, Y + f, z]], .004, [.2, .35, .1], { sides: 3, sway: .5, beat }); for (let k = 0; k < 5; k++) { const a = k * 1.257 + beat * 6, R = .034, P = (u: number, d: number, h: number): number => g.point([X + Math.cos(u) * d, Y + f + h, z + Math.sin(u) * d], N, ...PLAIN, white, 1, .5, beat); g.tri(P(a, 0, 0), P(a - .5, R, .012), P(a + .5, R, .012)); } }
  }
  cloudPine(g, s, 9, PINE, Y, 6.8, 250, .7); bamboo(g, 31, GROVE, Y, 6.4, 70); for (const [i, h] of HEDGES.entries()) bamboo(g, 32 + i, h, Y, 4.8, i ? 14 : 40);
  // the boat's two beams, and at its bow a pole with a lantern
  for (const along of [-1.5, 1.4]) { const [x, z] = byBoat(along, 0); s.at([x, Y, z], BOAT[2], () => s.box([-.95, 0, -.1], [.95, .2, .1], BEAM, { bevel: .015 })); }
  const [bx, bz] = byBoat(2.75, .5); s.tube([[bx, Y, bz], [bx, Y + 2.2, bz]], .03, BEAM, 6); s.tube([[bx, Y + 2.15, bz], [bx - .5, Y + 2.3, bz]], .02, BEAM, 5); s.at([bx - .46, Y + 1.72, bz], 0, () => lantern(s, { size: .2, colour: [1, .5, .16] })); s.lamp({ at: [bx - .46, Y + 1.5, bz], colour: [1, .66, .34], power: 20, reach: 8, kind: 'lamp' });
  const a = NET[2] * Math.PI / 180; for (const k of [-1.1, 1.1]) s.tube([[NET[0] + Math.cos(a) * k, Y, NET[1] - Math.sin(a) * k], [NET[0] + Math.cos(a) * k, Y + 1.75, NET[1] - Math.sin(a) * k]], .03, BEAM, 6); s.tube([-1.25, 1.25].map((k) => [NET[0] + Math.cos(a) * k, Y + 1.68, NET[1] - Math.sin(a) * k] as const), .022, BEAM, 5);
}
