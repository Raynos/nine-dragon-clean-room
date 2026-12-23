// The basket of basket.ts and its line: a hemp rope on small iron wheels, each on an arm from a post at the street's edge, and the dinner that travels on it.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { RivalLook } from '../../life/chase';
import { openWell } from '../../look/catalogue/well';
import { Green } from '../../look/green/green';
import { LINE } from './basket';
import { AT } from './where';

const UP = new THREE.Vector3(0, 1, 0);
export async function basketLook(way: readonly Vec[]): Promise<RivalLook> {
  const group = new THREE.Group(), gone: { dispose(): void }[] = [], own = await openWell(), g = new Green(); group.name = 'the basket and its line'; g.at([0, 0, 0], 0, () => own.put(g, 'well-basket', { dirt: 0.6 }));
  const hemp = new THREE.MeshStandardNodeMaterial({ color: 0x9a7b4e, roughness: 0.95 }), iron = new THREE.MeshStandardNodeMaterial({ color: 0x34383a, roughness: 0.5, metalness: 0.7 }); gone.push(hemp, iron);
  // (two lines, as on every rope of the street: one goes and one comes)
  const legs: [Vec, Vec][] = way.slice(1).map((b, i) => [way[i]!, b]), rope = new THREE.CylinderGeometry(0.013, 0.013, 1, 5), lines = new THREE.InstancedMesh(rope, hemp, legs.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(); gone.push(rope);
  legs.forEach(([a, b], i) => { v.set(b.x - a.x, b.y - a.y, b.z - a.z); const long = v.length(); q.setFromUnitVectors(UP, v.normalize()); lines.setMatrixAt(i, m.compose(new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), q, new THREE.Vector3(1, long, 1))); });
  // the posts stand where the line turns, begins and ends, and along the deck; none in the middle of the street
  const street = AT.y, foot = way.filter((p, i) => Math.abs(p.y - street - LINE.low) < 0.01 && (i % 3 === 0 || i === way.length - 1)), seen: Vec[] = []; for (const p of foot) if (seen.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 4)) seen.push(p);
  const pole = new THREE.CylinderGeometry(0.032, 0.042, LINE.low + 0.2, 8), wheel = new THREE.TorusGeometry(0.085, 0.022, 6, 18), poles = new THREE.InstancedMesh(pole, iron, seen.length), wheels = new THREE.InstancedMesh(wheel, iron, seen.length); gone.push(pole, wheel);
  seen.forEach((p, i) => { const a = Math.atan2(AT.x - p.x, AT.z - p.z), x = p.x + Math.sin(a) * 0.16, z = p.z + Math.cos(a) * 0.16; poles.setMatrixAt(i, m.makeTranslation(x, street + (LINE.low + 0.2) / 2, z)); q.setFromAxisAngle(UP, a); wheels.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(1, 1, 1))); });
  for (const x of [lines, poles, wheels]) { x.castShadow = true; x.frustumCulled = false; group.add(x); }
  const hangs = new THREE.Group(); hangs.add(own.mesh(g)); group.add(hangs); let t = 0, lean = 0;
  return {
    group,
    // it swings back when it sets off, and never hangs quite still
    put(at, facing, speed, dt) { t += dt; lean += (Math.min(0.5, speed * 0.07) - lean) * Math.min(1, dt * 3); hangs.position.set(at.x, at.y - 0.02, at.z); hangs.rotation.set(lean + Math.sin(t * 2.3) * 0.05, facing, Math.cos(t * 1.7) * 0.05, 'YXZ'); },
    stop() { group.removeFromParent(); for (const x of gone) x.dispose(); },
  };
}
