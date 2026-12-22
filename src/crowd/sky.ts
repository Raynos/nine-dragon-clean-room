// The pale light of the open sky over a deep street, on people: from above and from the far end, so that whoever stands in
// the middle has an edge of light and does not go black. Cloth is so dark that a scene's few lamps leave nothing of it.
import * as THREE from 'three/webgpu';
import { normalWorld, normalView, positionViewDirection, uniform, vec3 } from 'three/tsl';

/** the sky's colour, and how much of it reaches them; from where; and how much runs along the edges */
export const SKY = { colour: uniform(new THREE.Color(0.62, 0.84, 1)), much: uniform(0), from: uniform(new THREE.Vector3(0.15, 0.72, -0.68)), edge: uniform(0.9), around: uniform(0.35) };

/* eslint-disable @typescript-eslint/no-explicit-any */
export function skyLight(m: THREE.Material): void {
  const n = m as any, base: any = n.colorNode, own = base.xyz ?? base, facing: any = (normalWorld as any).dot(SKY.from).max(0), edge: any = (normalView as any).dot(positionViewDirection).abs().oneMinus().pow(3), up: any = (normalWorld as any).y.mul(0.5).add(0.5);
  const light: any = facing.add(edge.mul(up).mul(SKY.edge)).add((SKY.around as any).mul(up.mul(0.7).add(0.3))), sky: any = (vec3 as any)(SKY.colour).mul(light).mul(SKY.much);
  // (an edge of wet cloth shines by itself, however dark it is dyed)
  const glow = own.mul(sky).add(sky.mul(edge).mul(0.035));
  n.emissiveNode = n.emissiveNode ? n.emissiveNode.add(glow) : glow;
}
