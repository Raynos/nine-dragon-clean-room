import { Vector3 } from 'three/webgpu';
import type { BodyParams } from './params';
import { clamp, ss } from './rng';

// Relief in mm, measured normal to the pinna. Each row follows a contour,
// from the canal to the rolled helix. Four columns at a time run back,
// top, front, bottom. The two arms of the antihelix separate at the top
// around the triangular fossa. On the front the tragus laps over the bowl,
// leaving a notch before the antitragus just above the soft lobule.
const relief = [
  [-6.1],
  [-3.6,-3.9,-3.8,-3.3, -2.4,-1.7,-1.3,  .7,   .2, -.7,-3.4,-3.9, -2.1,-1.5,-2.6,-3.1],
  [ 3.3, 3.1, 2.7, 2.6,  2.4, 1.9,-1.7, 2.4,  5.3, 4.6,  .4, 2.7,  3.2, 2.2, 2.4, 3.2],
  [  .7, 1.1, 2.6, 2.8, -1.6, -.6, 2.3, 1.8,  4.9, 3.3, -.7, 1.6,  1.4,  .1, -.7, -.4],
  [-1.1,-1.3, -.5,  .3, -1.7,  .1, 1.6, 2.1,  2.9, 1.4,  .2, 2.1,  2.7, 1.3, -.7,-1.1],
  [ 1.7, 1.4, 1.3, 1.4,  1.7, 2.3, 3.2, 3.3,  1.4,  .8, 1.4, 3.1,  3.5, 2.8, 1.4, 1.2],
  [ 4.2, 4.6, 4.7, 4.8,  4.9, 4.7, 4.1, 2.3,   .1,  .2,  .9, 2.5,  2.4, 2.2, 2.4, 3.6],
  [ 1.8, 1.9, 2.2, 2.4,  2.3, 2.1, 1.1,  .1,  -.9,-1.3, -.3,  .6,   .2,  .1,  .7, 1.2],
];
export const arc = [0, .23, .45, .596, .692, .794, .918, 1];
export const sectors = relief[1].length;
const inner = [arc.length - 1, 5, 2];

export function earOf(p: BodyParams, side: number) {
  const f = p.face, older = ss(35, 78, p.age), young = ss(18, 6, p.age);
  const shape = clamp(.63 * f.noseLen - .44 * f.lips + .36 * f.chin, -1, 1);
  const skew = side * (.016 + .006 * clamp(f.eyeTilt, -1, 1));
  const angle = .443 + .091 * f.noseBridge + .031 * f.jawWidth + skew;
  const tilt = .213 + .066 * f.cheek + .42 * skew;
  const up = new Vector3(0, Math.cos(tilt), -Math.sin(tilt));
  const back = new Vector3(side * Math.sin(angle), 0, -Math.cos(angle));
  back.addScaledVector(up, -back.dot(up)).normalize();
  const normal = new Vector3().crossVectors(back, up).multiplyScalar(side);
  const width = 1 + .072 * shape + .034 * older - .053 * young;
  const top = 31 + 1.83 * shape + .75 * older - 2 * young;
  const bottom = 29 + 1.4 * shape + 4.5 * older - 1.9 * young;
  const fold = 1 + .115 * f.browTilt + .072 * older;
  return {
    normal,
    place(out: Vector3, ring: number, sector: number, inset = 0) {
      const row = ring < arc.length ? ring : inner[ring - arc.length];
      const i = sector % sectors, theta = i * 2 * Math.PI / sectors;
      const c = Math.cos(theta), s = Math.sin(theta), r = arc[row];
      const lower = ss(-.43, -.94, s);
      const rx = (c > 0 ? 17.6 : 13.8) * width * (1 + .125 * s) * (1 - (.12 - .09 * f.fat) * lower);
      const x = c * rx * r - 1 - 1.65 * (1 - r);
      const y = s * (s > 0 ? top : bottom) * r * (1 + .31 * skew) - 3.1 * (1 - r);
      const h = relief[row][row ? i : 0] * fold;
      // The floor under the fork follows the convex temple. Let the
      // helix roll into the skin at its outer edge, past the crease.
      const base = .0045 * ss(2, 5.5, i) * ss(8.5, 6, i) * ss(.21, .57, r) * ss(1, .918, r);
      out.set(side * (.078 + .012 * skew + base), .039, -.009)
        .addScaledVector(back, x * .001).addScaledVector(up, y * .001).addScaledVector(normal, h * .001 + inset);
      return .001 * (h - (row === 0 ? 5 : row === 1 ? 1.8 : 0));
    },
  };
}
