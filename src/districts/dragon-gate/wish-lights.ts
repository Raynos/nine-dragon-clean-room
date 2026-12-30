import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { abs, attribute, cameraPosition, dot, mix, normalGeometry, normalize, positionGeometry, texture, transformNormalToView, vec2, vec3 } from '../../look/tsl';
import { type Wake, Wishes } from './wish-flight';
import { sleeve, wishInk } from './wish-paper';

const CENTRE = new THREE.Vector3(1, 250, 114);
const STRIDE = 16;
function paper(map: THREE.Texture): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.name = 'Dragon Gate, wishes';
  const at = attribute('iAt', 'vec4'), ink = attribute('aInk', 'vec3');
  const right = attribute('iRight', 'vec4'), up = attribute('iTall', 'vec4'), front = attribute('iFront', 'vec4');
  const p = positionGeometry;
  m.positionNode = at.xyz.add(right.xyz.mul(p.x)).add(up.xyz.mul(p.y)).add(front.xyz.mul(p.z));
  const n = normalGeometry;
  const normal = normalize(right.xyz.mul(n.x).add(up.xyz.mul(n.y)).add(front.xyz.mul(n.z)));
  m.normalNode = transformNormalToView(normal);
  const ray = normalize(cameraPosition.sub(vec3(1, 250, 114)).sub(m.positionNode));
  const through = abs(dot(normal, ray)).mul(.74).add(.26);
  const dye = mix(vec3(1, .86, .71), vec3(1, .21, .16), right.w);
  const lit = dye.mul(ink.z).mul(through).mul(at.w).mul(up.w).mul(1.83);
  const shade = lit.add(vec3(.085, .066, .054)).toVarying();
  const sheet = texture(map, vec2(ink.x.add(front.w), ink.y));
  m.colorNode = sheet.rgb.mul(shade);
  return m;
}

export class WishLights {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicNodeMaterial>;
  readonly points = Array.from({ length: 3 }, () => ({ x: 0, y: 0, z: 0, power: 0 }));
  private readonly flow = new Wishes();
  private readonly map: THREE.Texture;
  private readonly stream: THREE.InstancedInterleavedBuffer;
  private readonly basis = new THREE.Matrix4();
  private readonly angles = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(phone: boolean) {
    const g = sleeve(phone), n = this.flow.all.length;
    this.map = wishInk(phone);
    const stream = this.stream = new THREE.InstancedInterleavedBuffer(new Float32Array(n * STRIDE), STRIDE, 1);
    stream.setUsage(THREE.DynamicDrawUsage);
    for (const [i, name] of ['iAt', 'iRight', 'iTall', 'iFront'].entries()) {
      g.setAttribute(name, new THREE.InterleavedBufferAttribute(stream, 4, 4 * i));
    }
    g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -9, 0), 13.7);
    this.mesh = new THREE.Mesh(g, paper(this.map));
    this.mesh.position.copy(CENTRE);
    this.mesh.name = 'Dragon Gate, wishes';
    this.write();
  }

  release(): boolean {
    if (!this.flow.release()) return false;
    this.mesh.geometry.boundingSphere!.center.y = 6;
    this.mesh.geometry.boundingSphere!.radius = 23;
    return true;
  }

  private write(): void {
    const t = this.flow.age, a = this.stream.array;
    const banks = this.points;
    for (const bank of banks) bank.x = bank.y = bank.z = bank.power = 0;
    for (let i = 0; i < this.flow.all.length; i++) {
      const w = this.flow.all[i]!;
      const m = this.basis.makeRotationFromEuler(this.angles.set(w.lean, w.spin, w.tilt)).elements;
      const h = w.size * (.38 + w.open * .62), d = w.size * (.72 + w.open * .28);
      const flicker = 1 + .084 * Math.sin(t * 8.2 + w.phase) + .051 * Math.cos(t * 15.32 + 4.4 * w.phase);
      let k = i * STRIDE;
      a[k++] = w.x - CENTRE.x; a[k++] = w.y - CENTRE.y; a[k++] = w.z - CENTRE.z; a[k++] = w.heat;
      a[k++] = m[0] * d; a[k++] = m[1] * d; a[k++] = m[2] * d; a[k++] = .49 + .49 * Math.sin(w.phase);
      a[k++] = m[4] * h; a[k++] = m[5] * h; a[k++] = m[6] * h; a[k++] = flicker;
      a[k++] = m[8] * d; a[k++] = m[9] * d; a[k++] = m[10] * d; a[k] = (i % 8) / 8;
      const bank = banks[w.bank]!;
      bank.x += w.x * w.heat; bank.y += w.y * w.heat; bank.z += w.z * w.heat;
      bank.power += w.heat;
    }
    // A moving cluster of many small lanterns per bank can share a lamp.
    // Its centroid follows the charge along the balcony, then the ascent.
    for (const p of banks) if (p.power > 0) {
      p.x /= p.power; p.y /= p.power; p.z /= p.power;
      p.power *= banks.length / this.flow.all.length;
    }
    this.stream.needsUpdate = true;
  }

  advance(dt: number, visitor?: Vec, wake?: Wake, covered = false): void {
    if (covered || !this.flow.running || !(dt > 0)) return;
    this.flow.move(dt, visitor, wake);
    this.write();
    if (!this.flow.running) {
      this.mesh.geometry.boundingSphere!.center.y = -9;
      this.mesh.geometry.boundingSphere!.radius = 13.7;
    }
  }
  dispose(): void {
    this.map.dispose();
    this.mesh.material.dispose();
    this.mesh.geometry.dispose();
  }
}
