// Nine moving paper lamps in one instanced draw. Everything is in the
// frame of the well. Only the pilot light competes for a lamp slot.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { attribute, clamp, float, instanceIndex, mix, positionGeometry, sin, texture, uniform, uv, vec3 } from '../../look/tsl';
import { Flight, SCHOOL } from './carp-flight';
import { paintedCarp } from './carp-ink';
import { paperBody } from './carp-paper';

const ORIGIN = new THREE.Vector3(1, 250, 114);
const STRIDE = 16;

function lantern(sheet: THREE.Texture, burn: ReturnType<typeof uniform>): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.name = 'Dragon Gate, paper carp';
  const from = attribute('iAt', 'vec4'), side = attribute('iSide', 'vec4');
  const up = attribute('iUp', 'vec4'), forward = attribute('iHead', 'vec4');
  const p = positionGeometry, press = attribute('aPress', 'vec3');
  const back = clamp(float(2.68).sub(p.z).mul(1 / 6.71), 0, 1.2);
  // A travelling wave with a stiff head, supple wrist and long, loose
  // tail. The tips move after the ribs, with the fins hinged at the gills.
  const phase = forward.w.sub(back.mul(5.22));
  const beat = sin(phase).mul(back.mul(back)).mul(.64);
  const cloth = sin(phase.sub(press.y.mul(1.44)).mul(2).add(p.y.mul(2.2))).mul(press.y);
  const bow = p.z.mul(p.z).mul(.81);
  const x = p.x.add(side.w.mul(bow)).add(beat).add(cloth.mul(.138));
  const y = p.y.add(up.w.mul(bow)).add(sin(phase).mul(press.z).mul(.235)).add(cloth.mul(.062));
  const z = p.z.mul(float(1).sub(side.w.mul(side.w).add(up.w.mul(up.w)).mul(bow).mul(.52)));
  const offset = side.xyz.mul(x).add(up.xyz.mul(y)).add(forward.xyz.mul(z));
  m.positionNode = from.xyz.add(offset.mul(from.w));
  // Heavy ink transmits little light, exposed paper glows from the pair of
  // lamps, and the ribs darken the sleeve even from across the square.
  const lamp = sin(p.z.mul(2.8).add(.45)).mul(.116).add(1)
    .mul(sin(forward.w.mul(3)).mul(.012).add(1)).mul(press.x).toVarying();
  const choice = sin(float(instanceIndex).mul(11.36)).toVarying();
  const stain = mix(vec3(.94, .83, .7), vec3(1.14, .58, .46), choice.mul(.5).add(.5));
  m.colorNode = texture(sheet, uv()).rgb.mul(lamp).mul(stain).mul(burn);
  return m;
}

export class Carp {
  private readonly rig = new Flight();
  private readonly buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(STRIDE * SCHOOL), STRIDE, 1);
  private readonly sheet: THREE.Texture;
  private readonly burn = uniform(1.61);
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicNodeMaterial>;
  readonly lamp = new THREE.Vector3();
  constructor(phone: boolean) {
    const geometry = paperBody(phone);
    const stream = this.buffer;
    stream.setUsage(THREE.DynamicDrawUsage);
    for (const [i, name] of ['iAt', 'iSide', 'iUp', 'iHead'].entries()) {
      geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(stream, 4, i * 4));
    }
    geometry.instanceCount = SCHOOL;
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 14.5);
    this.sheet = paintedCarp(phone);
    this.mesh = new THREE.Mesh(geometry, lantern(this.sheet, this.burn));
    this.mesh.name = 'Dragon Gate, paper carp';
    this.mesh.position.copy(ORIGIN);
    this.advance(0);
  }
  advance(dt: number, hero?: Vec): void {
    this.rig.move(dt, hero);
    const a = this.buffer.array;
    for (let i = 0; i < SCHOOL; i++) {
      const r = this.rig.rig(i);
      let k = i * STRIDE;
      a[k++] = r.at.x - ORIGIN.x; a[k++] = r.at.y - ORIGIN.y; a[k++] = r.at.z - ORIGIN.z; a[k++] = r.size;
      a[k++] = r.side.x; a[k++] = r.side.y; a[k++] = r.side.z; a[k++] = r.sway;
      a[k++] = r.up.x; a[k++] = r.up.y; a[k++] = r.up.z; a[k++] = r.bow;
      a[k++] = r.along.x; a[k++] = r.along.y; a[k++] = r.along.z; a[k] = r.beat;
    }
    this.buffer.needsUpdate = true;
    const front = this.rig.rig(0);
    this.lamp.copy(front.at).addScaledVector(front.along, .52);
  }
  dispose(): void {
    this.sheet.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
