// The watcher drone's body on the page: the machine itself (clips/watcher.ts), the beam from its eye, and the round of light on the ground that must not stay on him.
// For `game.wears(foe, eyeBody(foe))`: without it the page gives every foe a man's body, and a man hung in the air there.
import * as THREE from 'three/webgpu';
import { float, mix, uniform, uv, vec3 } from 'three/tsl';
import type { Vec } from '../core/hook';
import { watcherDrone } from './clips/watcher';
import type { Foe } from './foe';

/** how wide the light is on the ground (m), as the rules have it (kinds/watcher.ts, plain/crowd.ts) */
const ROUND = 1.5;
interface Lamp { spot?: Vec | null; hot?: number }

export function eyeBody(foe: Foe): { group: THREE.Group; draw(dt: number, him: Vec): void } {
  const drone = watcherDrone(), group = new THREE.Group(), hot = uniform(0), hue = mix(vec3(1, 0.93, 0.7), vec3(1, 0.16, 0.08), hot);
  const beam = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), disc = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  // (thin at the eye and thinner still at the ground, or it hides him who stands in it)
  beam.colorNode = hue; beam.opacityNode = uv().y.mul(0.2).add(0.05);
  const r = uv().sub(0.5).length().mul(2); disc.colorNode = hue; disc.opacityNode = float(0.2).add(r.smoothstep(0.82, 0.95).mul(0.6)).mul(r.smoothstep(0.96, 1).oneMinus()); disc.polygonOffset = true; disc.polygonOffsetFactor = -4;
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 1, 1, 28, 1, true).translate(0, -0.5, 0), beam), spot = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), disc);
  cone.frustumCulled = spot.frustumCulled = false; group.add(drone.group, cone, spot); const from = new THREE.Vector3(), way = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
  return {
    group,
    draw(dt, him) {
      const look = foe.mind?.look as Lamp | undefined, at = foe.alive ? look?.spot ?? null : null, sure = look?.hot ?? 0; hot.value += (sure - hot.value) * Math.min(1, dt * 12);
      drone.draw(dt, { at: foe.pos, facing: foe.facing, hot: hot.value, eyes: at ?? { x: him.x, y: him.y + 1.2, z: him.z }, lie: foe.alive && foe.st !== 'fallen' && foe.st !== 'broken' ? 0 : 1, ahead: foe.vel.x * Math.sin(foe.facing) + foe.vel.z * Math.cos(foe.facing), aside: foe.vel.x * Math.cos(foe.facing) - foe.vel.z * Math.sin(foe.facing) });
      cone.visible = spot.visible = !!at; if (!at) return;
      group.updateMatrixWorld(true); drone.lens.getWorldPosition(from); way.set(at.x - from.x, at.y - from.y, at.z - from.z); const long = Math.max(0.1, way.length());
      cone.position.copy(from); cone.quaternion.setFromUnitVectors(DOWN, way.divideScalar(long)); cone.scale.set(ROUND, long, ROUND); spot.position.set(at.x, at.y + 0.04, at.z); spot.scale.setScalar(ROUND);
    },
  };
}
