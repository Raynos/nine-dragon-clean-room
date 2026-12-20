// Things carried in the hand that are not clothes.
import { Quaternion, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring } from './geo';
import { ss } from './rng';

/** The oil-paper umbrella the Courier glides under, in the grip socket's space: handle at the origin, shaft up +Y. */
export function umbrellaGeo(s = 1, phone = false): Geo {
  const g = new Geo(), sk = new Skin().one(0), q = new Quaternion();
  const R = 0.62 * s, top = 0.74 * s, ribs = 16, nu = ribs * (phone ? 2 : 3), nr = phone ? 4 : 6;
  const p = new Vector3();
  for (const side of [1, -1]) {
    const m0 = g.mark();
    g.grid(nu, nr, (i, j) => {
      const t = Math.max(0.02, i / nr), a = (j / nu) * Math.PI * 2;
      // paper sags a little between the ribs
      const sag = Math.pow(Math.abs(Math.sin(a * ribs * 0.5)), 1.5), r = t * R * (1 - 0.035 * sag * t);
      p.set(Math.sin(a) * r, top - 0.2 * s * Math.pow(t, 1.5) - 0.012 * s * sag * t - (side < 0 ? 0.004 * s : 0), Math.cos(a) * r);
      const paper = side > 0 ? [0.5, 0.045, 0.03] : [0.34, 0.04, 0.03], k = 1 - 0.35 * (1 - sag) * (side > 0 ? 0.5 : 1) - 0.25 * ss(0.92, 1, t);
      return g.vert(p, sk, a * r, t * R, MAT.cloth, [paper[0] * k, paper[1] * k, paper[2] * k, 1]);
    }, side < 0);
    g.smooth(m0);
  }
  const m1 = g.mark();
  const shaft: Ring[] = [[-0.12, 0.011], [-0.1, 0.014], [0.07, 0.013], [0.09, 0.008], [0.5, 0.0075], [0.76, 0.0075], [0.79, 0.012], [0.815, 0.003]]
    .map(([y, r]) => ({ c: new Vector3(0, y * s, 0), q, rx: r * s, rz: r * s, v: y }));
  g.tube(shaft, 8, { mat: MAT.leather, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: (_r, _i, _a, o) => { o[0] = 0.07; o[1] = 0.035; o[2] = 0.02; }, cap0: true, cap1: true });
  g.smooth(m1);
  return g;
}
