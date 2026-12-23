// What the wind has hold of on Goodnight Bridge: strips of the show's old backcloths tied to poles along the gap, and washing. The wind blows through the
// gap from the square's side to the White Wards' and never quite stops; in the lee of the houses the same cloth hangs down.
import * as THREE from 'three/webgpu';
import { Shape, type Paint } from '../../look/parts/shape';
import { cloth, dyed, p } from '../../look/things/make';
import { DECK, MID } from './where';

const POLE: Paint = p('wood-planks', [1.1, .8, .5], { grime: .6 }), IRON: Paint = p('metal-flaking', [.4, .45, .42], { grime: .7 });
const ROPE: Paint = p('wood-planks', [1.4, 1.05, .62], { grime: .5 });
export interface Flag { x: number; q: number; up: number; long: number; wide: number; hue: readonly [number, number, number] }
const HUES = [[.62, .06, .04], [.72, .5, .1], [.05, .3, .32], [.6, .16, .26], [.1, .16, .36]] as const;
/** a pole at the kerb with its strip: along both sides of the gap, one before each mouth of the hall, and two at the yard in the west */
export const FLAGS: readonly Flag[] = [-49.6, -46.4, -43.2, -36.6].flatMap((x, i) => [{ x: Math.max(x, -48.2), q: 9.62, up: 4.4 + i % 2 * .5, long: 2.7 + i % 3 * .35, wide: .62, hue: HUES[i % 5]! }, { x: x + 1.1, q: -9.62, up: 4.7 - i % 2 * .4, long: 2.4 + (i + 1) % 3 * .4, wide: .58, hue: HUES[(i + 2) % 5]! }]).concat([{ x: -90.2, q: -9.62, up: 4.6, long: 2.6, wide: .6, hue: HUES[1] }, { x: -82.2, q: -9.62, up: 4.9, long: 3, wide: .6, hue: HUES[0] }]);
/** long banners at the studio's front, high before the bare steel on both sides of its mouth, each on an iron of its own */
export const BANNERS: readonly Flag[] = [
  { x: -34.7, q: 8.5, up: 5.9, long: 3.6, wide: .8, hue: [.7, .1, .06] }, { x: -35, q: 7.9, up: 4.9, long: 3.1, wide: .72, hue: [.06, .36, .36] }, { x: -34.6, q: 8.8, up: 6.8, long: 3, wide: .66, hue: [.76, .55, .16] },
  { x: -34.7, q: -4.2, up: 5.8, long: 3.5, wide: .78, hue: [.7, .1, .06] }, { x: -35, q: -5, up: 4.9, long: 3, wide: .7, hue: [.06, .36, .36] },
];
export function poles(s: Shape): void { for (const k of [1, -1]) { const mine = BANNERS.filter((f) => f.q * k > 0), out = k > 0 ? 9.2 : -9.2, near = k > 0 ? 4 : -3.9; for (const { x, q, up } of mine) { s.tube([[-33.7, DECK + up + .5, MID + near], [(x - 33.7) / 2 - .1, DECK + up + .1, MID + (near + q) / 2], [x, DECK + up - .06, MID + q], [-33.8, DECK + up + .35, MID + out]], .014, ROPE, 5); } } for (const { x, q, up } of FLAGS) { const z = MID + q; s.tube([[x, DECK, z], [x, DECK + up, z]], .042, POLE, 7, true); s.box([x - .08, DECK + .9, z - .08], [x + .08, DECK + .98, z + .08], IRON); s.box([x - .08, DECK + .2, z - .08], [x + .08, DECK + .28, z + .08], IRON); } }
/** the cloth from its pole along +z: long soft waves in it, narrower towards its end, one colour. `cloth` gives it a round shade and a back */
function strip({ long, wide, hue }: Flag, seed: number): Shape {
  const s = new Shape(), paint = dyed([hue[0], hue[1], hue[2]], { grime: .3 });
  cloth(s, (t, k) => [Math.sin(t * 6.2 + seed) * .2 * t + Math.sin(t * 13 + seed * 2 + k) * .035 * t, -(k - .5) * wide * (1 - .55 * t * t) - .5 * wide - t * t * .5 + Math.sin(t * 5 + seed) * .06 * t, .04 + t * long], 26, 3, paint, { wide: long, tall: wide });
  return s;
}
const euler = new THREE.Euler();
/** how hard it blows at that second, 0 to 1: a breath of some 11 s with gusts in it */
export const wind = (s: number, x: number): number => .55 + .25 * Math.sin(s * .57 - x * .05) + .2 * Math.sin(s * 1.31 + x * .09) * Math.sin(s * .29);
export const blown = (): { shape: Shape; at(s: number, m: THREE.Matrix4): void }[] => [...FLAGS, ...BANNERS].map((f, i) => ({ shape: strip(f, i * 1.7), at: (s, m) => {
  const w = wind(s, f.x), flap = Math.sin(s * 6.1 + i * 2.1) * .1 * w + Math.sin(s * 3.3 + i) * .08; m.makeRotationFromEuler(euler.set((1 - w) * 1.05 + Math.sin(s * 4.4 + i) * .05, Math.PI + (i % 3 - 1) * .16 + flap, Math.sin(s * 5.2 + i) * .12 * w, 'YXZ')).setPosition(f.x, DECK + f.up - .1, MID + f.q); } }));
