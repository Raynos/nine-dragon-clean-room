// Before every picture three.js works out anew where everything in the scene stands, what is hidden as well: in the city's streets that is half of its three thousand things.
// Here whatever is seen is worked out for every picture, as it was. A hidden group has its turn once in `TURNS` pictures (somebody may ask where a hidden thing stands), and at
// once when it is new. What is shown again is worked out in the same picture, before it is drawn. `meets` is told of each thing on the way, so nobody else has to walk it all again.
// Whatever is seen is worked out anew in every picture, whether it moved or not. For some hours of 24 December 2026 what stood as it had stood was left alone. Between two pictures an arm is turned with
// all that hangs on it, turned back, and only its hand is asked for: then the thumb hung in the air, and nothing at the arm showed it. To compare enough to be sure costs as much as to work it all out.
import * as THREE from 'three/webgpu';

export const TURNS = 8;
const usual = THREE.Object3D.prototype.updateMatrixWorld;

export function walksSeen(scene: THREE.Scene, meets: (o: THREE.Object3D) => void = () => undefined): void {
  const met = new WeakSet<THREE.Object3D>(); let picture = 0, nth = 0;
  const others = (o: THREE.Object3D, force: boolean): void => { o.updateMatrixWorld(force); o.traverse(meets); };
  const walk = (o: THREE.Object3D, force: boolean): void => {
    /* (whose matrix is written by hand may have been written, or hung in here, since) */ if (o.matrixAutoUpdate) o.updateMatrix(); else force = true;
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
