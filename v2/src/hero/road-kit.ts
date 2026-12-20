// Permanently worn travel gear. All pieces share the Courier's main
// skinned mesh and use the same body measurements as the coat underneath.
import { Vector3 } from 'three/webgpu';
import { beltY, coatRing, type Wardrobe, type RGB } from './garments';
import { MAT, Skin } from './geo';
import type { Side } from './skeleton';
import { lerp, ss } from './rng';

const iron: RGB = [0.058, 0.076, 0.105],
  rim: RGB = [0.324, 0.327, 0.286],
  brass: RGB = [0.53, 0.298, 0.102];
const russet: RGB = [0.16, 0.071, 0.031],
  hide: RGB = [0.081, 0.044, 0.022],
  wax: RGB = [0.242, 0.121, 0.052],
  soot: RGB = [0.016, 0.012, 0.014];
const red: RGB = [0.305, 0.018, 0.009],
  blue: RGB = [0.031, 0.043, 0.059],
  calf: RGB = [0.125, 0.079, 0.048];
const twopi = Math.PI * 2;
export function roadKit(W: Wardrobe) {
  const { B, gear: g } = W,
    s = B.s,
    light = B.q < 0.9,
    yb = beltY(B),
    top = B.rig.m.shY,
    p = new Vector3(),
    sk = new Skin();
  const body = (a: number, y: number, r: number, c: RGB, m: number, k = 1, u = 0, v = 0) => {
    g.ringPoint(coatRing(B, y, r * s), a, 0, p);
    sk.clear();
    B.torsoSkin(p, sk);
    return g.vert(p, sk, a * 0.187, y, m, [c[0] * k, c[1] * k, c[2] * k, 1], u, v);
  };
  const limb = (kind: 'arm' | 'leg', sd: Side, t: number, a: number, r: number, c: RGB, m: number, k = 1) => {
    const ring = B.limbRing(kind, sd, t, r * s);
    if (t < 0) ring.rz *= 0.91;
    g.ringPoint(ring, a, 0, p);
    sk.clear();
    B.limbSkin(kind, sd, t, sk);
    return g.vert(p, sk, a * 0.073, t * 0.38, m, [c[0] * k, c[1] * k, c[2] * k, 1]);
  };
  const grid = (nx: number, ny: number, point: (u: number, v: number, i: number, j: number) => number) => {
    const from = g.mark();
    g.grid(nx, ny, (i, j) => point(j / nx, i / ny, i, j));
    g.smooth(from);
  };

  // The cross-body baldric is cut on a bias and rolled under at the edges.
  // The keeper at the shoulder supports the scabbard over the opposite hip.
  for (const side of [-1, 1]) {
    const centre = (t: number) => (side < 0 ? Math.PI : 0) + side * lerp(-0.9, 1.03, t);
    const y = (t: number) => lerp(yb + 0.012 * s, top + 0.021 * s, t);
    const width = 0.207,
      slices = light ? 4 : 8;
    grid(slices, light ? 8 : 13, (u, t, _i, j) => {
      const a = centre(t) + (2 * u - 1) * width;
      const c = j === 0 || j === slices ? soot : j === 1 || j === slices - 1 ? wax : hide;
      const height = y(t) - s * side * (u - 0.5) * 0.043;
      return body(
        a,
        height,
        (0.023 + 0.012 * Math.sin(Math.PI * u) + 0.021 * ss(0.62, 1, t)) * (side < 0 ? 0.53 : 1),
        c,
        MAT.leather,
        0.81 + 0.25 * Math.cos(t * 28), 1.89 + u * 1.82, t * 57
      );
    });
    for (const at of light ? [0.4, 0.76] : [0.13, 0.36, 0.41, 0.75, 0.8]) {
      grid(4, 1, (u, v) =>
        body(
          centre(at) + (u - 0.5) * width * 1.95,
          y(at) + (v - 0.5) * 0.014 * s - s * side * (u - 0.5) * 0.035,
          (0.029 + 0.012 * Math.sin(Math.PI * u) + 0.021 * ss(0.62, 1, at)) * (side < 0 ? 0.57 : 1),
          at < 0.3 ? wax : brass,
          MAT.metal
        )
      );
    }
  }
  // A second end of the red wrap, pleated across the shoulder in front. It
  // lies flat against the strap. The other end is free to fly behind him.
  grid(light ? 6 : 11, light ? 6 : 11, (u, t) => {
    const a = 0.61 - 0.19 * t + 0.046 * Math.sin(5 * t) + (u - 0.5) * (0.57 + 0.12 * t);
    const y = lerp(yb - 0.116 * s, top + 0.052 * s, t) + (0.032 * u + 0.018 * Math.cos(17 * u)) * s * (1 - t);
    const ridge = Math.cos(16 * u + 1.3 * t);
    const dye = u === 0 || u === 1 ? russet : red;
    const drop = 0.061 + 0.014 * ridge + 0.023 * ss(.36, 0, t);
    return body(a, y, drop, dye, MAT.wool, 0.78 + 0.29 * ridge + 0.08 * Math.sin(26 * u + 7 * t), 6 + u, 1 - t);
  });

  // Embossed belt, spill of sash, satchels and metal keepers.
  grid(light ? 20 : 36, light ? 3 : 6, (u, t) => {
    const a = u * twopi,
      edge = t < 0.13 || t > 0.87;
    return body(
      a,
      yb + s * ((t - 0.5) * 0.086 - 0.012 - 0.012 * Math.cos(a - 0.44)),
      0.027 + 0.007 * Math.sin(Math.PI * t),
      edge ? wax : hide,
      MAT.leather,
      edge ? 0.68 : 1
    );
  });
  for (const a of light ? [-0.37, 0.39, 2.71, 3.5] : [-0.44, 0.36, 1.4, 2.69, 3.48, 4.08, 5.19]) {
    grid(2, 2, (u, t) =>
      body(
        a + 0.099 * (u - 0.5),
        yb + s * ((t - 0.5) * 0.099 - 0.012 - 0.012 * Math.cos(a - 0.44)),
        0.039 + 0.003 * Math.sin(Math.PI * u),
        u === 0.5 ? brass : hide,
        MAT.metal
      )
    );
  }
  for (const [a, span, h] of [
    [-0.89, 0.5, 0.159],
    [0.86, 0.39, 0.176],
    [3.99, 0.59, 0.133],
  ]) {
    const y = (v: number) => yb + s * (0.002 - h * (1 - v)),
      c = a < 0 ? russet : hide;
    grid(light ? 4 : 7, light ? 3 : 6, (u, t) => {
      const seam = u === 0 || u === 1 || t === 0;
      const bulge = Math.max(0, 1 - Math.pow(2 * u - 1, 6)) * ss(0, 0.23, t);
      return body(a + span * (u - 0.5), y(t), 0.033 + 0.049 * bulge, seam ? soot : c, MAT.leather, seam ? 0.41 : 1);
    });
    grid(light ? 4 : 7, light ? 2 : 4, (u, t) => {
      const v = 0.49 + 0.54 * t + 0.16 * (u - 0.5) ** 2;
      const bulge = Math.max(0, 1 - Math.pow(2 * u - 1, 6)) * (1 - 0.49 * ss(0.76, 1, t));
      return body(a + span * 1.04 * (u - 0.5), y(v), 0.041 + 0.05 * bulge, t === 0 ? wax : c, MAT.leather, t === 1 ? 0.4 : 1.16);
    });
    grid(2, 2, (u, t) =>
      body(a + 0.108 * (u - 0.5), y(0.465 + 0.211 * t), 0.094 + 0.004 * Math.sin(u * Math.PI), t === 0.5 ? brass : wax, MAT.metal)
    );
  }

  for (const sd of ['L', 'R'] as const) {
    const sign = sd === 'L' ? 1 : -1;
    // Two overlapping scales cover the sleeve cap. Their upper corners
    // pass under the scarf and their lower edge clears the watch ribbon.
    for (const row of light ? [1, 0] : [2, 1, 0]) {
      const n = light ? 4 : 6;
      grid(light ? 7 : 12, n, (u, t, i) => {
        const wing = Math.sin(u * Math.PI),
          a = (sign * Math.PI) / 2 + 3.52 * (u - 0.5);
        const station = (light ? 0.127 : 0.086) * row - 0.03 + 0.166 * t - 0.062 * (1 - wing) + 0.029 * Math.cos(u * 5.1);
        const d = 0.029 + 0.01 * wing + 0.008 * Math.sin(Math.PI * t) + 0.003 * t - 0.005 * row;
        const end = i === n || i === 0,
          line = i === n - 1;
        const tint = end ? soot : line ? (row === 0 ? brass : rim) : row === 0 ? iron : blue;
        return limb('arm', sd, station, a, d, tint, line ? MAT.metal : MAT.leather, 0.7 + 0.39 * wing);
      });
      if (!light)
        for (const u of [0.14, 0.46, 0.79]) {
          grid(2, 2, (x, t) =>
            limb(
              'arm',
              sd,
              0.086 * row + 0.044 + 0.038 * t,
              (sign * Math.PI) / 2 + 3.52 * (u - 0.5) + 0.125 * x,
              0.052 - 0.003 * row,
              x === 0.5 ? brass : hide,
              MAT.metal
            )
          );
        }
    }
    // Guard the back of the hand, leaving the fingers and the thumb free.
    const bone = B.rig.id['hand' + sd],
      q = B.rig.restQ[bone],
      pivot = B.rig.restPos[bone];
    grid(light ? 4 : 7, light ? 3 : 7, (u, t) => {
      const a = (u - 0.5) * 3.54,
        width = 0.031 + 0.012 * Math.sin(t * 2.45);
      p.set(Math.sin(a) * width, -0.011 + t * 0.09 - 0.009 * Math.cos(u * 5.91), Math.cos(a) * (0.035 - 0.011 * t))
        .applyQuaternion(q)
        .add(pivot);
      const stitch = t === 1 || t === 0,
        dye = stitch ? wax : hide;
      return g.vert(p, sk.one(bone), a * 0.036, t * 0.088, MAT.leather, [...dye, stitch ? 0.76 : 1]);
    });
    // Cross wraps keep the cuff clear when the fingers close on the hilt.
    grid(light ? 8 : 14, light ? 4 : 9, (u, t) => {
      const a = u * twopi,
        st = 1.56 + 0.371 * t + 0.026 * Math.cos(a);
      const dye = t < 0.081 || t > 0.921 ? brass : t > 0.35 && t < 0.55 ? calf : hide;
      return limb('arm', sd, st, a, 0.015 + 0.003 * Math.sin(19 * t), dye, t < 0.08 || t > 0.92 ? MAT.metal : MAT.leather);
    });
    // A leather tongue under the straps. Keep the top fold of the boots
    // broad, then pull in above the instep.
    for (let i = 0; i < (light ? 3 : 5); i++) {
      const station = light ? [1.23, 1.5, 1.78][i] : [1.19, 1.32, 1.5, 1.705, 1.83][i];
      const span = i === 0 ? 0.094 : 0.061;
      const wrap = i % 2 === 0;
      grid(light ? 9 : 14, light ? 3 : 5, (u, t) => {
        const a = u * twopi,
          st = station + span * t + 0.041 * Math.cos(a + (wrap ? 1.33 : -1.15));
        const dye = t === 0 || t === 1 ? soot : t < 0.27 ? wax : wrap ? calf : hide;
        return limb('leg', sd, st, a, 0.034 + 0.006 * Math.sin(Math.PI * t), dye, MAT.leather);
      });
      if (wrap) {
        // The buckle crosses the same diagonal as its strap. Mirror the
        // angle on the far leg before evaluating the rise around the calf.
        grid(light ? 3 : 5, light ? 3 : 4, (u, v) => {
          const a = -sign * 1.07 + .57 * (u - .5);
          const st = station + (.18 + .64 * v) * span + .041 * Math.cos(a + 1.33);
          const lip = v === 0 || v === 1 || u === 0 || u === 1;
          return limb('leg', sd, st, a, lip ? .042 : .041, lip ? brass : hide, MAT.metal);
        });
      }
    }
    if (!light)
      grid(6, 10, (u, t) =>
        limb('leg', sd, 1.19 + t * 0.61, (u - 0.5) * 0.91, 0.033 + 0.008 * Math.sin(Math.PI * u), u === 0.5 ? calf : blue, MAT.leather)
      );
  }
}
