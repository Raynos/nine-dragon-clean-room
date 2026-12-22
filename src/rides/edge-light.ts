// The cold edge that somebody has against the dark (row K28): a thin light from the sky on whatever of a body turns away from the
// lens, and a soft one from the side where the nearest lamp hangs. Both are in the bodies' own shading, so the rock behind them stays as dark as it is. One number for all of them.
//
// Cost: a few instructions in each body's own shader, no draw and no lamp more.
import * as THREE from 'three/webgpu';
import { diffuseColor, dot, float, mix, normalView, normalWorld, output, positionView, positionViewDirection, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

/** a plain colour as three numbers: the types of `color` don't let one multiply it by a vector */
const tone = (hex: number) => { const c = new THREE.Color(hex); return vec3(c.r, c.g, c.b); };

export class EdgeLight {
  /** how bright it is: 0 is none */
  readonly level = uniform(0);
  /** what is left of the edge within 2 m of the lens, where it would run along every fold as a white line; from 8 m on all of it */
  readonly close = uniform(1);
  /** the soft light: how much of it, and which way the lamp is */
  readonly soft = uniform(0); readonly to = uniform(new THREE.Vector3(0, 1, 0));
  private readonly done = new WeakSet<THREE.Material>();
  constructor(readonly hue = 0x9dbcff, readonly warm = 0xffb062) {}
  /** on everything of this body; again when it has got something new in its hand */
  on(body: THREE.Object3D): void {
    body.traverse((o) => { const { material } = o as THREE.Mesh; if (!(o as THREE.Mesh).isMesh || !material) return; for (const m of Array.isArray(material) ? material : [material]) this.give(m as THREE.NodeMaterial); });
  }
  private give(m: THREE.NodeMaterial): void {
    if (this.done.has(m) || !(m as { isNodeMaterial?: boolean }).isNodeMaterial || !('roughness' in m) || m.transparent) return;
    this.done.add(m);
    const away = dot(normalView, positionViewDirection).saturate().oneMinus(), up = normalWorld.y.mul(0.5).add(0.5).mul(0.55).add(0.45), edge = smoothstep(0.42, 0.95, away).mul(up).mul(this.level).mul(mix(this.close, float(1), smoothstep(2, 8, positionView.z.negate()))), was = (m.outputNode ?? output) as typeof output;
    const faces = dot(normalWorld, this.to).mul(0.5).add(0.5).saturate(), soft = tone(this.warm).mul(diffuseColor.rgb.add(0.04)).mul(faces.mul(faces)).mul(this.soft);
    m.outputNode = vec4(was.rgb.add(tone(this.hue).mul(edge).add(soft)), was.a); m.needsUpdate = true;
  }
}
