// The cold edge that somebody has against the dark (row K28): a thin light from the sky on whatever of a body turns away from the
// lens, and a soft one from the side where the nearest lamp hangs. Both are in the bodies' own shading, so the rock behind them stays as dark as it is. One number for all of them.
//
// Cost: a few instructions in each body's own shader, no draw and no lamp more.
import * as THREE from 'three/webgpu';
import { diffuseColor, dot, float, mix, normalView, normalWorld, output, positionView, positionViewDirection, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

/** a plain colour as three numbers: the types of `color` don't let one multiply it by a vector */
const tone = (hex: number) => { const c = new THREE.Color(hex); return vec3(c.r, c.g, c.b); };

/** what one body gets beyond the others: so many times the light from behind; and a soft light from the front and a little below, as if from signs down there (0 is none) */
export interface More { behind?: number; front?: number }

export class EdgeLight {
  /** how bright it is: 0 is none */
  readonly level = uniform(0);
  /** what is left of the edge within 2 m of the lens, where it would run along every fold as a white line; from 8 m on all of it */
  readonly close = uniform(1);
  /** the soft light: how much of it, and which way the lamp is */
  readonly soft = uniform(0); readonly to = uniform(new THREE.Vector3(0, 1, 0));
  /** a narrow light from behind, on hair, shoulders and blade: how strong (0 is none), its colour, and the way to it */
  readonly rim = uniform(0); readonly rimHue = uniform(new THREE.Vector3(1, 0.45, 0.2)); readonly rimWay = uniform(new THREE.Vector3(0, 1, 0));
  /** the light from the front for whoever has it (`More.front`): how much of it now, its colour, and the way to it */
  readonly low = uniform(0); readonly lowHue = uniform(new THREE.Vector3(1, 0.62, 0.5)); readonly lowWay = uniform(new THREE.Vector3(0, 0, 1));
  private readonly done = new WeakMap<THREE.Material, { value: THREE.Vector2 }>();
  /** the soft light's colour (linear). A strong one has to be paler than a weak one, or it turns skin yellow */
  readonly softHue = uniform(new THREE.Vector3());
  constructor(readonly hue = 0x9dbcff, readonly warm = 0xffb062) { const c = new THREE.Color(warm); this.softHue.value.set(c.r, c.g, c.b); }
  /** On everything of this body; again when it has got something new in its hand. With `more` for somebody dark before a dark city; asked again with other numbers, these count */
  on(body: THREE.Object3D, more?: More): void {
    body.traverse((o) => { const { material } = o as THREE.Mesh; if (!(o as THREE.Mesh).isMesh || !material) return; for (const m of Array.isArray(material) ? material : [material]) this.give(m as THREE.NodeMaterial, more); });
  }
  private give(m: THREE.NodeMaterial, extra?: More): void {
    const had = this.done.get(m); if (had) { if (extra) had.value.set(extra.behind ?? 1, extra.front ?? 0); return; }
    if (!(m as { isNodeMaterial?: boolean }).isNodeMaterial || !('roughness' in m) || m.transparent) return;
    const own = uniform(new THREE.Vector2(extra?.behind ?? 1, extra?.front ?? 0)); this.done.set(m, own);
    const away = dot(normalView, positionViewDirection).saturate().oneMinus(), up = normalWorld.y.mul(0.5).add(0.5).mul(0.55).add(0.45), edge = smoothstep(0.42, 0.95, away).mul(up).mul(this.level).mul(mix(this.close, float(1), smoothstep(2, 8, positionView.z.negate()))), was = (m.outputNode ?? output) as typeof output;
    const faces = dot(normalWorld, this.to).mul(0.5).add(0.5).saturate(), soft = this.softHue.mul(diffuseColor.rgb.add(0.04)).mul(faces.mul(faces)).mul(this.soft);
    // (only what turns to it and away from the lens, so that no fold in the middle of a coat is drawn round; on black hair and steel it shines by itself)
    const back = smoothstep(0.42, 0.82, away).mul(smoothstep(0.02, 0.6, dot(normalWorld, this.rimWay))).mul(this.rim).mul(smoothstep(0.7, 2.2, positionView.z.negate())), more = own.x.sub(1).clamp(0, 1), before = dot(normalWorld, this.lowWay).mul(0.6).add(0.4).saturate(), front = this.lowHue.mul(diffuseColor.rgb.add(0.02)).mul(before.mul(before)).mul(this.low).mul(own.y),
      // (with more of it dark hair gains most and a white hem least)
      hot = this.rimHue.mul(mix(diffuseColor.rgb.mul(1.8).add(0.22), diffuseColor.rgb.mul(0.9).add(0.5), more)).mul(back).mul(own.x);
    m.outputNode = vec4(was.rgb.add(tone(this.hue).mul(edge).add(soft).add(hot).add(front)), was.a); m.needsUpdate = true;
  }
}
