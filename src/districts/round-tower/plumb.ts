// The plumb line of the round tower, by which its builders kept it straight: a rope with lanterns from the crown on its wall down to a bronze bob over the scrap yard, 106 m long, and it swings as slowly as so
// long a line does. One sees it from the bottom and from every gallery. It is one stiff piece that leans, so it costs one matrix.
import type * as THREE from 'three/webgpu';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { TOWER } from '../tower-rail';
import { leans, PLUMB } from './where';

const ROPE: Paint = { scan: 'metal-flaking', tint: [.3, .24, .2], wet: .5, grime: .8 }, BRONZE: Paint = { scan: 'plain', tint: [.72, .48, .17], metal: .85, wet: .6, grime: .3 }, DARK: Paint = { scan: 'plaster-pink', tint: [.5, .26, .1], metal: .5, wet: .6, grime: .7 };
/** m from lantern to lantern, and where the first hangs under the crown */ const STEP = 4.6, FIRST = 9;
/** its zero is the point it hangs from; it reaches down along -y */
export function line(): Shape {
  const s = new Shape(), { long } = PLUMB, bob = -long; s.tube([[0, .3, 0], [0, bob + 3.7, 0]], .06, ROPE, 6, true); turned(s, [0, -.5, 0], [[.1, 0], [.3, .1], [.3, .5], [.1, .7]], BRONZE, 12);
  // the bob: a point below, a belly, a neck with a ring
  turned(s, [0, bob, 0], [[0, 0], [.1, .3], [.5, 1.1], [1.02, 1.9], [1.16, 2.3], [1.1, 2.7], [.72, 3], [.3, 3.16], [.24, 3.5], [.36, 3.6], [.3, 3.8], [.08, 3.95]], BRONZE, 26); for (const [y, r] of [[2.12, 1.13], [2.46, 1.16]] as const) s.tube(Array.from({ length: 27 }, (_, i): V3 => [Math.sin(i / 26 * 6.2832) * r, bob + y, Math.cos(i / 26 * 6.2832) * r]), .035, DARK, 5);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; s.at([Math.sin(a) * 1.13, bob + 2.29, Math.cos(a) * 1.13], a * 57.2958, () => s.box([-.09, -.09, -.02], [.09, .09, .045], DARK, { bevel: .02 })); }
  // the lanterns: red above, golden towards the fire below
  for (let y = -FIRST, i = 0; y > bob + 6; y -= STEP, i++) { const q = i / 20, glass: Paint = { scan: 'plain', tint: [1, .2 + q * .42, .06 + q * .16], glow: .7 }; turned(s, [0, y - .42, 0], [[.12, 0], [.34, .14], [.4, .42], [.34, .7], [.12, .84]], glass, 10); turned(s, [0, y + .4, 0], [[.2, 0], [.16, .1], [.06, .14]], ROPE, 8); turned(s, [0, y - .52, 0], [[0, 0], [.14, .02], [.18, .12]], ROPE, 8); s.tube([[0, y - .5, 0], [.03, y - 1, .02]], .03, glass, 5, true); }
  return s;
}
/** leans the whole line about the point it hangs from: its y axis goes over to where the swing is at that second */
export function hangs(s: number, m: THREE.Matrix4): void {
  const [a, c] = leans(s), n = 1 / Math.hypot(a, 1, c), y = [-a * n, n, -c * n] as const, x = [y[1], -y[0], 0] as const, q = 1 / Math.hypot(x[0], x[1]), u = [x[0] * q, x[1] * q, 0] as const, w = [u[1] * y[2], -u[0] * y[2], u[0] * y[1] - u[1] * y[0]] as const;
  m.set(u[0], y[0], w[0], TOWER.x, u[1], y[1], w[1], PLUMB.y, u[2], y[2], w[2], TOWER.z, 0, 0, 0, 1);
}
