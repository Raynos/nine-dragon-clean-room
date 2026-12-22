// Things carried in the hand that are not clothes.
import { Quaternion, Vector3 } from 'three/webgpu';
import { Geo, MAT, Skin, type Ring } from './geo';
import { ss } from './rng';

/** Kang's: a doorman's umbrella, black, steel-ribbed, big enough for a family. In the grip socket's space: handle at the origin, shaft up +Y. */
export function umbrellaGeo(s = 1, phone = false): Geo {
  const g = new Geo(), sk = new Skin().one(0), up = new Quaternion(), X = new Vector3(1, 0, 0), p = new Vector3();
  const R = 0.88 * s, top = 0.84 * s, ribs = 10, per = phone ? 2 : 4, nu = ribs * per, nr = phone ? 4 : 7, STEEL = [0.5, 0.52, 0.55, 1];
  // the cloth is drawn tight over the ribs: a dome, and between two of them its edge runs in towards the shaft
  const high = (t: number, sag: number): number => top - (0.27 * Math.pow(t, 1.9) - 0.03 * sag * t * t) * s;
  for (const side of [1, -1]) {
    const m0 = g.mark();
    g.grid(nu, nr, (i, j) => {
      const t = Math.max(0.02, i / nr), a = (j / nu) * Math.PI * 2, sag = Math.abs(Math.sin(a * ribs * 0.5)), r = t * R * (1 - 0.085 * sag * t);
      p.set(Math.sin(a) * r, high(t, sag) - (side < 0 ? 0.004 * s : 0), Math.cos(a) * r);
      const k = (side > 0 ? 1 : 0.7) * (1 - 0.3 * (1 - sag)) * (1 + 0.5 * ss(0.95, 1, t));
      // (a dull row of the table: cloth's nap and leather's shine both turn black grey under an open sky)
      return g.vert(p, sk, a * r, t * R, MAT.sole, [0.014 * k, 0.016 * k, 0.022 * k, 1]);
    }, side < 0);
    g.smooth(m0);
  }
  // the ribs under it, and from half-way along each a strut down to the runner on the shaft
  const bar = (from: Vector3, to: (t: number) => Vector3, steps: number, across: Vector3): void => { const m = g.mark(); g.grid(1, steps, (i, j) => g.vert(p.copy(i ? to(i / steps) : from).addScaledVector(across, (j - 0.5) * 0.011 * s), sk, j, i, MAT.metal, STEEL)); g.smooth(m); };
  for (let k = 0; k < ribs; k++) {
    const a = (k / ribs) * Math.PI * 2, out = new Vector3(Math.sin(a), 0, Math.cos(a)), across = new Vector3(out.z, 0, -out.x), on = (t: number): Vector3 => out.clone().multiplyScalar(t * R * 1.012).setY(high(t, 0) - 0.012 * s);
    bar(on(0.03), (t) => on(0.03 + 0.97 * t), phone ? 3 : 6, across); if (!phone) { const low = out.clone().multiplyScalar(0.018 * s).setY(0.5 * s), mid = on(0.52); bar(low, (t) => low.clone().lerp(mid, t), 1, across); }
  }
  const m1 = g.mark(), bend = 0.045 * s, turns = phone ? 4 : 7, crook: Ring[] = Array.from({ length: turns }, (_, i) => { const a = Math.PI * 1.1 * (1 - i / turns); return { c: new Vector3(0, -0.12 * s - bend * Math.sin(a), bend * (1 - Math.cos(a))), q: new Quaternion().setFromAxisAngle(X, -a), rx: 0.012 * s, rz: 0.012 * s, v: i * 0.02 }; });
  const shaft: Ring[] = [[-0.12, 0.012], [0.07, 0.013], [0.09, 0.008], [0.49, 0.0075], [0.495, 0.016], [0.53, 0.016], [0.535, 0.0075], [0.85, 0.0075], [0.86, 0.014], [0.93, 0.003]]
    .map(([y, r]) => ({ c: new Vector3(0, y * s, 0), q: up, rx: r * s, rz: r * s, v: y + 0.2 }));
  const wood = [0.16, 0.075, 0.035];
  g.tube([...crook, ...shaft], 8, { mat: MAT.leather, skin: (_r, _i, _a, _p, o) => o.add(0, 1), col: (_r, i, _a, o) => { const c = i > turns + 1 ? STEEL : wood; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }, cap0: true, cap1: true });
  g.smooth(m1);
  return g;
}
