// Before every picture three.js works out anew where everything in the scene stands, what is hidden as well: in the city's streets that is half of its three thousand things.
// Here whatever is seen is worked out for every picture, as it was. A hidden group has its turn once in `TURNS` pictures (somebody may ask where a hidden thing stands), and at
// once when it is new. What is shown again is worked out in the same picture, before it is drawn. `meets` is told of each thing on the way, so nobody else has to walk it all again.
// And three takes everything for moved: in the Night Market 1,700 places were put together and 1,900 multiplied for every picture (24 December 2026), most of them of doors, awnings and
// men who stand still. What has the same place, turn and size as in the last picture, under the same parent, and whose matrix nobody has touched since, is left as it is.
import * as THREE from 'three/webgpu';

export const TURNS = 8;
const usual = THREE.Object3D.prototype.updateMatrixWorld;

interface Stood { /** place, turn, size, and what of its matrix would show that somebody else has worked it out meanwhile */ readonly of: Float64Array; parent: THREE.Object3D | null; /** the last picture that came by */ picture: number }
const STOOD = Symbol('stood');
/** Does it stand as it stood in the last picture? If not, how it stands now is kept */
function stands(o: THREE.Object3D & { [STOOD]?: Stood }, picture: number): boolean {
  const { position: p, quaternion: q, scale: s, parent } = o, e = o.matrix.elements, k = o[STOOD]; if (!k) { o[STOOD] = { of: new Float64Array(17).fill(NaN), parent: null, picture: -1 }; return false; }
  const a = k.of, same = k.picture === picture - 1 && k.parent === parent && a[0] === p.x && a[1] === p.y && a[2] === p.z && a[3] === q.x && a[4] === q.y && a[5] === q.z && a[6] === q.w && a[7] === s.x && a[8] === s.y && a[9] === s.z
    && a[10] === e[0] && a[11] === e[1] && a[12] === e[5] && a[13] === e[6] && a[14] === e[12] && a[15] === e[13] && a[16] === e[14];
  k.picture = picture; k.parent = parent; return same;
}
function keeps(o: THREE.Object3D & { [STOOD]?: Stood }): void {
  const { position: p, quaternion: q, scale: s } = o, e = o.matrix.elements, a = o[STOOD]!.of; a[0] = p.x; a[1] = p.y; a[2] = p.z; a[3] = q.x; a[4] = q.y; a[5] = q.z; a[6] = q.w; a[7] = s.x; a[8] = s.y; a[9] = s.z; a[10] = e[0]!; a[11] = e[1]!; a[12] = e[5]!; a[13] = e[6]!; a[14] = e[12]!; a[15] = e[13]!; a[16] = e[14]!;
}

export function walksSeen(scene: THREE.Scene, meets: (o: THREE.Object3D) => void = () => undefined): void {
  const met = new WeakSet<THREE.Object3D>(); let picture = 0, nth = 0;
  const others = (o: THREE.Object3D, force: boolean): void => { o.updateMatrixWorld(force); o.traverse(meets); };
  const walk = (o: THREE.Object3D, force: boolean): void => {
    /* (whose matrix is written by hand may have been written, or hung in here, since: it always counts as moved. A set of shared walls that came later stood 211 m off) */ if (!o.matrixAutoUpdate) force = true; else if (!stands(o, picture)) { o.updateMatrix(); keeps(o); }
    if (o.matrixWorldNeedsUpdate || force) {
      if (o.matrixWorldAutoUpdate) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); }
      o.matrixWorldNeedsUpdate = false; force = true;
    }
    meets(o); const all = o.children;
    for (let i = 0, n = all.length; i < n; i++) {
      const c = all[i];
      if (c.visible) { if (c.updateMatrixWorld === usual) walk(c, force); else others(c, force || !c.matrixAutoUpdate); /* (a skin, a lens: they have more to do) */ continue; }
      if (met.has(c) && (nth++ + picture) % TURNS) { /* (its turn or its show comes later, and then all of it has to follow what moved meanwhile) */ if (force) c.matrixWorldNeedsUpdate = true; continue; }
      met.add(c); others(c, force || !c.matrixAutoUpdate);
    }
  };
  scene.updateMatrixWorld = (force = false) => { picture++; nth = 0; walk(scene, force); };
}
