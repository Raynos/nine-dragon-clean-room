import * as THREE from 'three/webgpu';
import { cameraProjectionMatrix } from 'three/tsl';
import { Fn, cameraViewMatrix, normalize, positionGeometry, vec4 } from '../../src/look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** Let opaque roofs reject the sky before its shader runs. The bank and
 * ferries still paint over it. Both are at the far plane and leave depth
 * untouched for water, transparent surfaces and the post passes. */
export function dome(sky: (direction: N) => N, reversed: boolean): THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicNodeMaterial> {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  m.name = 'harbour, sky';
  m.allowOverride = false;
  const look = cameraViewMatrix.mul(vec4(positionGeometry, 0));
  const clip = (cameraProjectionMatrix as N).mul(vec4(look.xyz, 1)).toVar('domeClip');
  m.vertexNode = vec4(clip.xy, reversed ? 0 : clip.w, clip.w);
  m.colorNode = Fn(() => sky(normalize(positionGeometry)))();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m);
  mesh.name = m.name;
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  return mesh;
}
