// The Sunny City in plain shades by day: every District built by hand, the light gathered in it, one sun that stands
// still, and the rest of the city as blocks round it. What the game is played in until the look has its materials on.
import * as THREE from 'three/webgpu';
import { color, lights, mix, positionWorldDirection, smoothstep } from 'three/tsl';
import type { Vec } from '../core/hook';
import { Grey } from '../places/grey';
import { daylight, SUN } from '../places/light';
import { Massing } from '../places/massing';
import type { Tier } from '../render/tier';
import type { View } from '../render/view';
import type { HandCity } from './city';

/** the shadow picture covers this far each way (m), and is taken again when the hero has gone this far from its middle */
const REACH = 70, AGAIN = 22;

export class PlainDay {
  private readonly sun = new THREE.DirectionalLight(0xffeccc, 4.6);
  readonly counts = { meshes: 0, triangles: 0, ms: 0 };

  constructor(view: View, tier: Tier, city: HandCity) {
    const t0 = performance.now(), { sun } = this, { shadow } = sun, only = lights([sun]);
    for (const b of city.builds.values()) {
      const g = new Grey(b.parts, daylight(b.parts));
      // (its own share of the sky is in its shade already: of the lights it takes the sun alone, the fill is for people)
      g.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshLambertNodeMaterial | undefined; if (m?.isMeshLambertNodeMaterial) m.lightsNode = only; });
      view.scene.add(g.group);
      this.counts.meshes += g.counts.meshes; this.counts.triangles += g.counts.triangles;
    }
    view.scene.add(new Massing({ built: city.places.map((p) => p.id) }).group);
    (view.scene as any).background = null;
    (view.scene as any).backgroundNode = mix(color(0xcfe0ea), color(0x5f9fd8), smoothstep(-0.05, 0.75, positionWorldDirection.y));
    view.scene.fog = new THREE.Fog(0xc4d6e2, 150, 1400);
    view.camera.far = 1500;
    view.camera.updateProjectionMatrix();
    view.sun.visible = false;
    view.fill.color.set(0xd5e6f4); view.fill.groundColor.set(0xb9a284); view.fill.intensity = 2.4;
    sun.castShadow = true;
    shadow.mapSize.setScalar(tier.shadowMap * 2);
    shadow.normalBias = 0.12; shadow.bias = -0.0004;
    Object.assign(shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 270 });
    shadow.autoUpdate = false;
    sun.target.position.set(Infinity, 0, 0);
    view.scene.add(sun, sun.target);
    // (the hero and the people cast no shadow of this sun: it is drawn once and kept. They have their own under them)
    this.counts.ms = performance.now() - t0;
  }
  /** once a frame, with where the hero is */
  follow(p: Vec): void {
    const { sun } = this, t = sun.target.position;
    if (Math.hypot(t.x - p.x, t.z - p.z) < AGAIN && Math.abs(t.y - p.y) < AGAIN) return;
    t.set(p.x, p.y + 10, p.z);
    sun.position.copy(t).addScaledVector(new THREE.Vector3(...SUN), 130);
    sun.target.updateMatrixWorld();
    sun.shadow.needsUpdate = true;
  }
}
