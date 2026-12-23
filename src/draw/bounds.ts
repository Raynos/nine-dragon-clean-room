// How far a geometry reaches, box and ball, read straight from its numbers. three asks the attribute for every corner by a call, which takes about three times as long, and it does
// so in the first picture for whatever has no ball yet. A worker that has the numbers anyway can reckon it for the page (src/look/far/cells.ts).
import * as THREE from 'three/webgpu';

/** the box's lowest and highest corner, and how far the farthest corner lies from its middle */
export type Bounds = readonly [number, number, number, number, number, number, number];
export function boundsOf(p: ArrayLike<number>): Bounds {
  let a = Infinity, b = Infinity, c = Infinity, d = -Infinity, e = -Infinity, f = -Infinity, far = 0;
  for (let i = 0; i + 2 < p.length; i += 3) { const x = p[i]!, y = p[i + 1]!, z = p[i + 2]!; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z; }
  const mx = (a + d) / 2, my = (b + e) / 2, mz = (c + f) / 2;
  for (let i = 0; i + 2 < p.length; i += 3) { const x = p[i]! - mx, y = p[i + 1]! - my, z = p[i + 2]! - mz, q = x * x + y * y + z * z; if (q > far) far = q; }
  return [a, b, c, d, e, f, Math.sqrt(far)];
}
/** gives it both; an empty one gets what three gives it: an empty box, and a ball that nothing sees */
export function bounded<T extends THREE.BufferGeometry>(g: T, [a, b, c, d, e, f, r]: Bounds = boundsOf(g.attributes.position!.array)): T {
  g.boundingBox = new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)); g.boundingSphere = a > d ? new THREE.Sphere(new THREE.Vector3(), 0) : new THREE.Sphere(new THREE.Vector3((a + d) / 2, (b + e) / 2, (c + f) / 2), r); return g;
}
