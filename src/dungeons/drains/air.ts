// What moves in the main drain besides its water: cold light that falls through two grates with dust in it, drops from the pipes, and the lamp that one man of
// each gang has at his belt. That lamp is what he sees of them first, and whoever carried it leaves it lying where he falls.
import { abs, cameraPosition, float, mx_noise_float, normalize, normalView, positionLocal, positionView, positionWorld, smoothstep, time, uv, varying, vec3 } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Foe } from '../../foes/foe';
import { Doorway } from '../../one/m3/where';
import { DRIPS, GRATES } from './look';
import { CHANNEL, DEEP, HIGH } from './where';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** one lamp for each of these gangs */
export function air(game: Game, dens: readonly string[], door: Doorway = new Doorway()): Extra {
  const g = new THREE.Group(), tall = HIGH - DEEP;
  const shine = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), seen: N = normalize(normalView as N).dot(normalize(positionView as N)).abs(), down: N = varying((positionLocal as N).y.div(-tall));
  shine.colorNode = vec3(0.5, 0.68, 1).mul(mx_noise_float((positionWorld as N).mul(vec3(2.2, 0.9, 2.2)).add(vec3(time.mul(0.06), time.mul(-0.1), 0))).mul(0.45).add(0.75)); shine.opacityNode = seen.mul(seen).mul(float(1).sub(down.mul(0.72))).mul(0.17).mul(smoothstep(0.8, 3, (positionWorld as N).sub(cameraPosition).length()));
  const shafts = GRATES.map(([x, z]) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.15, tall, 28, 1, true).translate(0, -tall / 2, 0), shine); o.position.set(x, HIGH - 0.05, z); o.renderOrder = 3; g.add(o); return o; });
  const drop = new THREE.MeshStandardNodeMaterial({ color: 0x9fb0b4, roughness: 0.15 }), drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.016, 1), drop, DRIPS.length); drops.frustumCulled = false;
  const ripple = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), far: N = (uv() as N).sub(0.5).length(); ripple.colorNode = vec3(0.1, 0.11, 0.11); ripple.opacityNode = smoothstep(0.09, 0, abs(far.sub(0.4)));
  const rings = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ripple, DRIPS.length); rings.frustumCulled = false; rings.renderOrder = 2; g.add(drops, rings);
  const glass = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color().setRGB(3.4, 1.9, 0.75) }), iron = new THREE.MeshStandardNodeMaterial({ color: 0x2a231d, roughness: 0.6, metalness: 0.5 });
  const lamps = dens.map((den) => { const o = new THREE.Group(), pane = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.13, 12), glass), cap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.06, 12).translate(0, 0.095, 0), iron), foot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12).translate(0, -0.08, 0), iron), ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 6, 14).translate(0, 0.16, 0), iron), light = new THREE.PointLight(new THREE.Color().setRGB(1, 0.6, 0.28), 0, 9, 1.7); /* (before him, or his own coat is white with it) */ /* (not in the lamp itself: a light that goes away with it makes three.js write every shader again, and meanwhile nothing lit is drawn) */ o.add(pane, cap, foot, ring); o.visible = false; g.add(o, light); return { den, o, light, has: null as Foe | null, lies: 0 }; });
  game.scene.add(g); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(); let t = 0;
  return {
    draw(dt) {
      t += dt; DRIPS.forEach(([x, y, z], i) => {
        const every = 1.3 + ((i * 0.618) % 1) * 1.4, age = (t + i * 0.7) % every, floor = Math.abs(x) < CHANNEL ? DEEP + 0.05 : 0.012, falls = Math.sqrt((2 * (y - floor)) / 9.8), wet = (age - falls) / 0.45;
        at.set(x, age < falls ? y - 4.9 * age * age : -9, z); size.set(1, 1 + 2.4 * Math.min(1, age), 1); drops.setMatrixAt(i, m.compose(at, q, size)); at.set(x, wet > 0 && wet < 1 ? floor : -9, z); size.setScalar(0.04 + 0.34 * Math.max(0, wet)); rings.setMatrixAt(i, m.compose(at, q, size));
      }); drops.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
      for (const l of lamps) {
        if (!l.has || !game.fight.foes.includes(l.has)) l.has = game.fight.foes.find((f) => f.den === l.den && f.alive) ?? null; const f = l.has; l.o.visible = !!f; l.light.intensity = f ? 2.8 + 0.25 * Math.sin(t * 11) : 0; if (!f) { l.lies = 0; continue; }
        l.lies = f.alive ? 0 : Math.min(1, l.lies + dt * 2.6); const at = door.from(f.pos), facing = f.facing - door.out, s = Math.sin(facing), c = Math.cos(facing), k = l.lies * l.lies; l.o.position.set(at.x + c * 0.27 + s * 0.1, at.y + 0.88 * (1 - k) + 0.09 * k, at.z - s * 0.27 + c * 0.1); l.light.position.set(l.o.position.x + c * 0.3 + s * 0.8, l.o.position.y + 0.05, l.o.position.z - s * 0.3 + c * 0.8); l.o.rotation.set(0.05 * Math.sin(t * 2.3) + k * 1.5, facing, 0.06 * Math.sin(t * 1.9));
      }
    },
    stop() { game.scene.remove(g); for (const o of [drops, rings, ...shafts]) o.geometry.dispose(); for (const l of lamps) l.o.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); }); for (const x of [shine, drop, ripple, glass, iron]) x.dispose(); },
  };
}
