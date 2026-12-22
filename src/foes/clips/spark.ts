// The current that runs over the upper half of a guard's stick: thin crooked arcs, each there for a moment and then somewhere
// else. One shape and one material for everybody. Cost: one small draw a stick, no shadow, no light of its own.
import * as THREE from 'three/webgpu';
import { attribute, float, floor, fract, mix, modelWorldMatrix, positionLocal, sin, smoothstep, step, time, vec3, vec4 } from 'three/tsl';

const ARCS = 6, JOINTS = 9, RATE = 22;
let shape: THREE.BufferGeometry | null = null, glow: THREE.MeshBasicNodeMaterial | null = null;
/** two crossed ribbons an arc, 0 to 1 along the stick and 1 out from it; `arc`: which one, how far along, and which side of the ribbon */
function made(): THREE.BufferGeometry {
  const pos: number[] = [], arc: number[] = [], index: number[] = [];
  for (let n = 0; n < ARCS; n++) for (const cross of [0, 1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= JOINTS; j++) for (const side of [-1, 1]) {
      pos.push(cross ? side : 0, j / JOINTS, cross ? 0 : side); arc.push(n, j / JOINTS, side);
      if (j < JOINTS && side < 0) { const a = base + j * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('arc', new THREE.Float32BufferAttribute(arc, 3)); g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 3);
  return g;
}
function lit(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  // (nobody's stick sparks in step with the next man's: where it is in the world goes into the dice)
  const a = attribute<'vec3'>('arc', 'vec3'), at = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz, own = floor(at.x.mul(0.7).add(at.z.mul(1.3))).mul(3.1);
  const beat = floor(time.mul(RATE).add(a.x.mul(0.37))), dice = (k: number) => fract(sin(beat.mul(12.9898).add(a.x.mul(78.233)).add(own).add(k * 37.7)).mul(43758.5453));
  const bend = (k: number) => fract(sin(floor(a.y.mul(JOINTS).add(0.5)).mul(91.7).add(beat.mul(7.13)).add(a.x.mul(31.1)).add(k * 17.3)).mul(15731.743)).sub(0.5);
  // from somewhere along the stick to somewhere further up, out from it in the middle and back on to it at both ends
  const from = dice(1).mul(0.6), up = from.add(a.y.mul(mix(float(0.25), float(0.55), dice(2)))).min(1.04), bow = sin(a.y.mul(Math.PI)), round = dice(3).mul(Math.PI * 2), out = bow.mul(mix(float(0.7), float(2), dice(4))).add(0.55);
  m.positionNode = vec3(sin(round).mul(out).add(bend(1).mul(bow).mul(1.7)).add(positionLocal.x.mul(0.085)), up, sin(round.add(Math.PI / 2)).mul(out).add(bend(2).mul(bow).mul(1.7)).add(positionLocal.z.mul(0.085)));
  const on = step(0.45, dice(5)), core = smoothstep(1, 0.1, a.z.abs());
  m.colorNode = mix(vec3(0.42, 0.24, 1.5), vec3(1.5, 1.35, 2.6), core.mul(dice(6))).mul(3.2); m.opacityNode = on.mul(core).mul(mix(float(0.35), float(1), dice(7)));
  return m;
}
/** along the stick from `from` to `to` (m over the hand), so thick a cloud of it round the stick */
export function arcs(from: number, to: number, wide: number): THREE.Mesh {
  const mesh = new THREE.Mesh(shape ??= made(), glow ??= lit());
  mesh.position.y = from; mesh.scale.set(wide, to - from, wide); mesh.renderOrder = 3;
  return mesh;
}
