// Somebody or something has left for good. Taken out of the scene alone, it stays: three has a list of all it has ever drawn, and from there it holds the thing, its shapes
// and everything that hangs on it. Whoever sat at a table was made anew at each of his visits, and each time the old ones stayed: 600 things and 300 MB more for every round
// through six districts, until the page was gone (23 December 2026).
//
//   scene.remove(body.group); ends(body.group);
//
// Nothing breaks if it is shown again after all, or if another wears the same shape: three then sends it once more. For what is only away for a while it is too much.
import type * as THREE from 'three/webgpu';

export function ends(top: THREE.Object3D): void {
  top.traverse((o) => {
    const { geometry, skeleton } = o as THREE.SkinnedMesh; if (!geometry) return;
    /* (a shape whose corners the page has given up (uploaded.ts) could not be sent again) */ if (geometry.attributes.position?.array.length) geometry.dispose();
    skeleton?.dispose(); (o as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' });
  });
}
