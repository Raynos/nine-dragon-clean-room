// The same daylight field, practical lights and grade for the S1 proof and play.
// +x bears 65° and +z bears 155° on the site plan. The city's 225° sun is at
// a local bearing of 250°, or [-.470, .866, .171] in these coordinates.
import * as THREE from 'three/webgpu';
import type { Look, LookOpts } from './index';
import { DAY } from './day';

export function streetField(y: number): LookOpts {
  return {
    fieldMin: new THREE.Vector3(-120, y - 4, -44),
    fieldMax: new THREE.Vector3(-36, y + 32, -14),
    fieldCell: 1.5, byOpenness: true, mirrorLayer: 3, groundY: y + 0.03,
    // The lamp field carries distant lights. Keep two of the ten live lights
    // on the actor, including in the main pass after the mirror is drawn.
    tweak: { lights: 10, clustered: false },
  };
}

export function lightStreet(look: Look, sun: number): void {
  const { day, lamps } = look;
  day.setSun(250, DAY.sun.height);
  day.gold(0.2);
  day.haze.value = 0.006;
  lamps.opening.gain.value = 0;
  lamps.gain.value = look.tier.name === 'phone' ? 0.77 : 0.71;
  lamps.daylight = { dir: day.sunDir.value.clone(), color: [...DAY.ground], k: sun, left: 0.36 };
}

/** The visibility of the sky at the eye changes the adaptation, never the sun. */
export function adaptStreet(look: Look, sun: THREE.DirectionalLight, from: THREE.Vector3, ease: number, adaptation: number): number {
  const eye = look.camera.position, k = look.day.k.value;
  const open = THREE.MathUtils.smoothstep(look.lamps.skyAtPoint(eye.x, eye.y, eye.z), 0.025, 0.55);
  const a = THREE.MathUtils.lerp(adaptation, open, ease);
  sun.target.position.copy(eye);
  sun.position.copy(eye).add(from);
  sun.target.updateMatrixWorld();
  if (look.post) {
    look.post.exposure.value += (1 - a) * k * (look.tier.name === 'phone' ? 0.22 : 0.27);
    look.post.depth.value *= 0.5;
    look.post.bloomNode.threshold.value = 1.1 + 0.32 * k;
    look.post.bloomNode.strength.value = 0.38;
  }
  return a;
}
