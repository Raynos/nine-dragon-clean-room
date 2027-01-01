/*
 * Optional generic Three.js static GLB optimization; no game-specific code.
 * Invoke after importing one of the provided standalone architecture GLBs.
 * Opaque repeated rigid meshes are converted to InstancedMesh; original
 * transparent panes stay separate for ordinary renderer sorting. A matrix
 * with shear/non-positive determinant is never instanced. No source placement,
 * collision, LOD or gameplay is changed by this utility.
 */
import { InstancedMesh, Matrix4, Vector3 } from 'three';

function rigidPositive(matrix) {
  if (!matrix.elements.every(Number.isFinite) || matrix.determinant() <= 0) return false;
  const x = new Vector3().setFromMatrixColumn(matrix, 0);
  const y = new Vector3().setFromMatrixColumn(matrix, 1);
  const z = new Vector3().setFromMatrixColumn(matrix, 2);
  if (Math.min(x.lengthSq(), y.lengthSq(), z.lengthSq()) < 1e-12) return false;
  x.normalize(); y.normalize(); z.normalize();
  return Math.max(Math.abs(x.dot(y)), Math.abs(x.dot(z)), Math.abs(y.dot(z))) <= 1e-5;
}

export function batchOpaqueStaticInstances(root) {
  root.updateMatrixWorld(true);
  const inverseRoot = new Matrix4().copy(root.matrixWorld).invert();
  const batches = new Map();
  const diagnostics = { sourceMeshes: 0, eligibleOpaque: 0, transparentSkipped: 0, shearOrDynamicSkipped: 0, removedMeshObjects: 0, newInstancedMeshes: 0 };
  root.traverse((ob) => {
    if (!ob.isMesh) return;
    diagnostics.sourceMeshes++;
    if (Array.isArray(ob.material) || !ob.material || ob.material.transparent || ob.material.opacity < 1 || ob.material.alphaTest > 0) {
      diagnostics.transparentSkipped++;
      return;
    }
    if (ob === root || ob.isSkinnedMesh || ob.isInstancedMesh || ob.children.length || ob.morphTargetInfluences?.length || !ob.visible) {
      diagnostics.shearOrDynamicSkipped++;
      return;
    }
    const matrix = new Matrix4().multiplyMatrices(inverseRoot, ob.matrixWorld);
    if (!rigidPositive(matrix)) {
      diagnostics.shearOrDynamicSkipped++;
      return;
    }
    diagnostics.eligibleOpaque++;
    const key = [ob.geometry.uuid, ob.material.uuid, ob.castShadow, ob.receiveShadow,
      ob.renderOrder, ob.layers.mask, ob.frustumCulled].join('|');
    let batch = batches.get(key);
    if (!batch) batches.set(key, (batch = []));
    batch.push({ob,matrix});
  });
  for (const batch of batches.values()) {
    if (batch.length < 2) continue;
    const first = batch[0].ob;
    const ob = new InstancedMesh(first.geometry, first.material, batch.length);
    ob.name = `static-batch-${first.geometry.name || diagnostics.newInstancedMeshes}`;
    ob.castShadow = first.castShadow; ob.receiveShadow = first.receiveShadow;
    ob.renderOrder = first.renderOrder; ob.layers.mask = first.layers.mask;
    ob.frustumCulled = first.frustumCulled;
    batch.forEach(({matrix}, i) => ob.setMatrixAt(i, matrix));
    ob.instanceMatrix.needsUpdate = true;
    ob.computeBoundingBox(); ob.computeBoundingSphere();
    for (const {ob:source} of batch) source.removeFromParent();
    root.add(ob);
    diagnostics.removedMeshObjects += batch.length;
    diagnostics.newInstancedMeshes++;
  }
  root.updateMatrixWorld(true);
  return { ...diagnostics, estimatedOpaqueDrawObjectsSaved: diagnostics.removedMeshObjects - diagnostics.newInstancedMeshes };
}
