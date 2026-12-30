import * as THREE from 'three/webgpu';

// A jump between stalls this far apart starts another draw. Keep short
// runs together, and cap long runs that still wander down an aisle.
const GAP = 12, FEWEST = 2500, MOST = 22_000;

export interface Stretch {
  start: number;
  count: number;
  low: [number, number, number];
  high: [number, number, number];
}

/** Stalls are built in rows. Follow their index order so the same parts
 * can still fall and fold when the player breaks the stall. */
export function rows(g: THREE.BufferGeometry): Stretch[] {
  const p = g.attributes.position, a = g.index!.array;
  const runs: Stretch[] = [];
  let from = 0, x0 = Infinity, y0 = 0, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  function finish(to: number): void {
    if (to <= from) return;
    // Cloth flaps beyond the edge of the stall. A whole roof can swing
    // down to the local floor, but stays over the same footprint.
    runs.push({ start: from, count: to - from, low: [x0 - .3, y0 - .3, z0 - .3], high: [x1 + .3, y1 + .3, z1 + .3] });
    from = to;
    x0 = z0 = Infinity; y0 = 0;
    x1 = y1 = z1 = -Infinity;
  }
  for (let i = 0; i < a.length; i += 3) {
    const v = a[i]!, x = p.getX(v), z = p.getZ(v);
    if (i - from >= 3 * FEWEST && (x < x0 - GAP || x > x1 + GAP || z < z0 - GAP || z > z1 + GAP || i - from >= 3 * MOST)) finish(i);
    for (let j = i; j < i + 3; j++) {
      const k = a[j]!, u = p.getX(k), h = p.getY(k), w = p.getZ(k);
      x0 = Math.min(x0, u); x1 = Math.max(x1, u);
      y0 = Math.min(y0, h); y1 = Math.max(y1, h);
      z0 = Math.min(z0, w); z1 = Math.max(z1, w);
    }
  }
  finish(a.length);
  return runs;
}

export function along(g: THREE.BufferGeometry, runs?: readonly Stretch[]): THREE.BufferGeometry[] {
  if (!runs?.length) return [g];
  return runs.map(q => {
    const view = new THREE.BufferGeometry().setIndex(g.index);
    for (const [name, a] of Object.entries(g.attributes)) view.setAttribute(name, a);
    view.setDrawRange(q.start, q.count);
    view.boundingBox = new THREE.Box3(new THREE.Vector3(...q.low), new THREE.Vector3(...q.high));
    view.boundingSphere = view.boundingBox.getBoundingSphere(new THREE.Sphere());
    return view;
  });
}
