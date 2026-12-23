// The small stuff on the fallen theatre's heap (fallen.ts): broken bricks, crumbs, splinters and plaster, thickest where two of its faces meet, so that nobody
// sees how few there are. It goes into the street's own mesh and costs no draw of its own. What is left of the theatre's things is hung there by hand (shapes.ts).
import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ALONG } from '../../look/street/where';
import { ground } from './fallen';

const GREY: Paint = { scan: 'concrete-dark', tint: [1.2, 1.12, 1.04], grime: 0.7, wet: 0.5 }, PALE: Paint = { scan: 'concrete-stained', tint: [1.1, 1, 0.88], grime: 0.6, wet: 0.45 };
const BRICKS: readonly Paint[] = [[1.05, 0.5, 0.36], [0.85, 0.42, 0.32], [1.15, 0.66, 0.48]].map(([r, g, b]): Paint => ({ scan: 'concrete-stained', tint: [r!, g!, b!], grime: 0.6, wet: 0.5 }));
const PLASTER: readonly Paint[] = [{ scan: 'plaster-pink', tint: [1.1, 0.74, 0.62], grime: 0.6, wet: 0.4 }, { scan: 'plaster-teal', tint: [0.8, 1, 0.92], grime: 0.6, wet: 0.4 }];
const WOOD: Paint = { scan: 'wood-planks', tint: [0.85, 0.66, 0.5], grime: 0.6, wet: 0.35 }, RED: Paint = { scan: 'wood-planks', tint: [1.4, 0.12, 0.08], wet: 0.4, grime: 0.4 };
const UP = new Vector3(0, 1, 0), { u, out } = ALONG, [X0, Z0] = [160.05, 35.56];

/** the heap's own frame: x along the theatre's front, z out of the hill */
const own = (x: number, z: number): readonly [number, number] => [(x - X0) * u[0] + (z - Z0) * u[1] - 11, (x - X0) * out[0] + (z - Z0) * out[1] + 7.01];
/** one walks or stands there: the treads and the two places with boards. And behind z -7 nobody sees it */
const free = (x: number, z: number): boolean => { const [a, b] = own(x, z); return !(Math.abs(a - 13.5) < 1.05 && b > -0.8) && !(Math.abs(a - 9) < 1.7 && Math.abs(b - 9.8) < 1.3) && !(Math.abs(a - 3) < 2 && Math.abs(b + 2.5) < 1.5) && b > -5 && a > -18; };
export function strewn(s: Shape): void {
  const { verts, idx } = ground(), at = (i: number): Vector3 => new Vector3(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]), seams = new Map<string, number[]>();
  const faces = Array.from({ length: idx.length / 3 }, (_, t) => { const [i, j, k] = [idx[t * 3]!, idx[t * 3 + 1]!, idx[t * 3 + 2]!], a = at(i), b = at(j), c = at(k), n = b.clone().sub(a).cross(c.clone().sub(a)), area = n.length() / 2; n.normalize(); for (const [p, q] of [[i, j], [j, k], [k, i]] as const) { const key = p < q ? `${p} ${q}` : `${q} ${p}`; seams.set(key, [...(seams.get(key) ?? []), t]); } return { a, b, c, n, area }; });
  const lies = (p: Vector3, n: Vector3, k: number, large: number): void => {
    if (!free(p.x, p.z) || p.y < ALONG.foot + 0.12) return;
    const r = (m: number): number => hash2(k, m, 23), what = r(1), size = large * (0.55 + 0.9 * r(2) ** 2), q = new Quaternion().setFromUnitVectors(UP, n).multiply(new Quaternion().setFromAxisAngle(UP, Math.PI * 2 * r(3))).multiply(new Quaternion().setFromEuler(new Euler((r(4) - 0.5) * 0.7, 0, (r(5) - 0.5) * 0.7)));
    const [w, h, d, paint]: readonly [number, number, number, Paint] = what < 0.4 ? [0.085 * size, 0.05 * size, 0.065 * size, r(6) < 0.6 ? GREY : PALE] : what < 0.74 ? [(r(7) < 0.4 ? 0.055 : 0.11) * Math.min(1.1, size), 0.034, 0.052, BRICKS[Math.floor(r(8) * 3)]!] : what < 0.9 ? [0.16 + 0.34 * r(9), 0.012, 0.018 + 0.03 * r(10), r(11) < 0.25 ? RED : WOOD] : [0.12 * size, 0.014, 0.1 * size, PLASTER[r(12) < 0.6 ? 0 : 1]!];
    const c: V3 = [p.x + n.x * h * 0.55, p.y + n.y * h * 0.55, p.z + n.z * h * 0.55]; s.at(c, 0, () => s.box([-w, -h, -d], [w, h, d], paint, { skip: 'y', shift: k }), q);
  };
  let k = 0;
  for (const [key, [one, two]] of seams) {
    if (one === undefined || two === undefined) continue; const f = faces[one]!, g = faces[two]!, bend = f.n.angleTo(g.n); if (Math.min(f.n.y, g.n.y) < 0.42 || bend < 0.1) continue;
    const [i, j] = key.split(' ').map(Number) as [number, number], a = at(i), b = at(j), long = a.distanceTo(b), many = long * (0.8 + 1.4 * Math.min(1, bend));
    for (let m = 0; m < many; m++, k++) {
      const t = hash2(k, 31), on = hash2(k, 32) < 0.5 ? f : g, along = b.clone().sub(a).normalize(), into = on.n.clone().cross(along); if (into.dot(on.a.clone().add(on.b).add(on.c).divideScalar(3).sub(a)) < 0) into.negate();
      lies(a.clone().lerp(b, t).addScaledVector(into, 0.02 + 0.26 * hash2(k, 33) ** 2), on.n, k, 1.15);
    }
  }
  for (const f of faces) if (f.n.y > 0.42) for (let m = hash2(++k, 41); m < f.area * 0.42; m++, k++) { const p = Math.sqrt(hash2(k, 42)), q = hash2(k, 43); lies(f.a.clone().multiplyScalar(1 - p).addScaledVector(f.b, p * (1 - q)).addScaledVector(f.c, p * q), f.n, k, 0.85); }
}
