// The pale light of the open sky over a deep street, on people: from above and from the far end, so that whoever stands in
// the middle has an edge of light and does not go black. Cloth is so dark that a scene's few lamps leave nothing of it.
import * as THREE from 'three/webgpu';
import { float, mix, normalView, normalWorld, positionViewDirection, positionWorld, sin, smoothstep, uniform, vec3 } from 'three/tsl';

/** the sky's colour, and how much of it reaches them; from where; and how much runs along the edges */
export const SKY = { colour: uniform(new THREE.Color(0.62, 0.84, 1)), much: uniform(0), from: uniform(new THREE.Vector3(0.15, 0.72, -0.68)), edge: uniform(0.9), around: uniform(0.35) };

/** The lit shops on both sides of a street that runs along z: how far the fronts are from its middle (m), how bright they are, their two colours */
export const SHOPS = { half: uniform(6.4), much: uniform(0), warm: uniform(new THREE.Color(1, 0.56, 0.24)), neon: uniform(new THREE.Color(1, 0.3, 0.62)) };

/* eslint-disable @typescript-eslint/no-explicit-any */
export function skyLight(m: THREE.Material): void {
  const n = m as any, base: any = n.colorNode, own = base.xyz ?? base, facing: any = (normalWorld as any).dot(SKY.from).max(0), edge: any = (normalView as any).dot(positionViewDirection).abs().oneMinus().pow(3), up: any = (normalWorld as any).y.mul(0.5).add(0.5);
  const light: any = facing.add(edge.mul(up).mul(SKY.edge)).add((SKY.around as any).mul(up.mul(0.7).add(0.3))), sky: any = (vec3 as any)(SKY.colour).mul(light).mul(SKY.much);
  // (an edge of wet cloth shines by itself, however dark it is dyed)
  let glow: any = own.mul(sky).add(sky.mul(edge).mul(0.035));
  // the row of fronts on either side: broad on what faces them, bright along shoulder, sleeve and hair. Here a kitchen, there a pink tube
  // ... and from the fronts he does not see, behind the lens, a little on everything
  glow = glow.add(own.mul(vec3(SHOPS.warm as any)).mul(SHOPS.much).mul((normalWorld as any).z.mul(0.5).add(0.5).mul(0.2).add(0.05)));
  const p: any = positionWorld, brim: any = (normalView as any).dot(positionViewDirection).abs().oneMinus().pow(2), low: any = float(1).sub(smoothstep(1.9, 3.4, p.y));
  for (const side of [-1, 1]) {
    const to: any = (normalWorld as any).x.mul(side).add((normalWorld as any).y.mul(0.12)), far: any = (SHOPS.half as any).sub(p.x.mul(side)).max(0.4), near: any = float(1).div(far.mul(far).mul(0.09).add(1));
    const hue: any = mix(vec3(SHOPS.warm as any), vec3(SHOPS.neon as any), smoothstep(0.35, 0.95, sin(p.z.mul(0.61).add(side * 1.9)))), patch: any = sin(p.z.mul(1.43).add(side)).mul(0.3).add(0.7);
    const broad: any = to.add(0.15).max(0).mul(0.75), line: any = smoothstep(0.1, 0.8, to).mul(brim);
    glow = glow.add(hue.mul(SHOPS.much).mul(near).mul(patch).mul(low).mul(own.mul(broad.add(line.mul(2.5))).add(line.mul(0.075))));
  }
  n.emissiveNode = n.emissiveNode ? n.emissiveNode.add(glow) : glow;
}
