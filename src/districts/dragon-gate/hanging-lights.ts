import * as THREE from 'three/webgpu';
import { abs, attribute, cameraPosition, dot, mix, normalGeometry, normalize, positionGeometry, texture, transformNormalToView, vec3 } from 'three/tsl';
import type { Vec } from '../../core/hook';
import { globe, ribs } from './paper-ribs';
import { Garlands, type Passing, type Rattle } from './garlands';

const X = 1, Y = 243, Z = 114;
const UP = new THREE.Vector3(0, 1, 0);
const NAMES = ['iCore', 'iSide', 'iUp', 'iFront', 'iWest', 'iEast', 'iSilk', 'iHook'];
const STRIDE = NAMES.length * 4;

function through(paper: THREE.Texture) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.name = 'Dragon Gate, paper and brass';
  const ink = attribute('aInk', 'vec4'), v = attribute('aTie', 'vec4');
  const at = attribute('iCore', 'vec4'), x = attribute('iSide', 'vec4'), y = attribute('iUp', 'vec4'), z = attribute('iFront', 'vec4');
  const west = attribute('iWest', 'vec4'), east = attribute('iEast', 'vec4');
  const tip = attribute('iSilk', 'vec4'), hook = attribute('iHook', 'vec4');
  const p = positionGeometry, n = normalGeometry;
  const line = west.xyz.mul(v.x).add(east.xyz.mul(v.y)).add(tip.xyz.mul(v.z)).add(hook.xyz.mul(v.w));
  const world = at.xyz.add(x.xyz.mul(p.x)).add(y.xyz.mul(p.y)).add(z.xyz.mul(p.z)).add(line);
  const normal = normalize(x.xyz.mul(n.x).add(y.xyz.mul(n.y)).add(z.xyz.mul(n.z)));
  m.positionNode = world;
  m.normalNode = transformNormalToView(normal);
  const ray = normalize(cameraPosition.sub(vec3(X, Y, Z)).sub(world));
  const centre = abs(dot(normal, ray));
  const dye = mix(vec3(.98, .056, .026), vec3(.99, .57, .17), x.w);
  const light = centre.mul(.73).add(.34).mul(at.w);
  const silk = dye.mul(light.add(.095)).add(vec3(.024, .016, .014));
  const hard = vec3(.22).add(centre.mul(.31)).add(at.w.mul(.094));
  const shade = mix(hard, silk, ink.w).mul(ink.z).toVarying();
  m.colorNode = texture(paper, ink.xy).rgb.mul(shade);
  return m;
}

/** A single batch for all three garlands. Only the frames, ties and
 * weights move between ticks. No uploads for a covered or distant well. */
export class HangingLights {
  readonly flow = new Garlands();
  readonly lit = this.flow.all.filter(p => p.on && !(p.index % 2));
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicNodeMaterial>;
  private readonly map: THREE.Texture;
  private readonly frames: THREE.InstancedInterleavedBuffer;
  private readonly axis = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly swing = new THREE.Quaternion();
  private readonly basis = new THREE.Matrix4();

  constructor(phone: boolean) {
    const g = globe(phone);
    this.map = ribs(phone);
    const stream = this.frames = new THREE.InstancedInterleavedBuffer(new Float32Array(STRIDE * this.flow.all.length), STRIDE);
    stream.setUsage(THREE.DynamicDrawUsage);
    for (const [i, name] of NAMES.entries()) g.setAttribute(name, new THREE.InterleavedBufferAttribute(stream, 4, i * 4));
    g.instanceCount = this.flow.all.length;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 15.6);
    this.mesh = new THREE.Mesh(g, through(this.map));
    this.mesh.position.set(X, Y, Z);
    this.mesh.name = 'Dragon Gate, three garlands';
    this.write();
  }

  private write(): void {
    const t = this.flow.time, a = this.frames.array;
    let k = 0;
    for (const { body: p, hook, west, east, size, phase, yellow, on, tip, index } of this.flow.all) {
      this.axis.set(hook.x - p.x, hook.y - p.y, hook.z - p.z).normalize();
      this.turn.setFromAxisAngle(UP, phase + .136 * Math.sin(t * 1.43 + phase));
      const m = this.basis.makeRotationFromQuaternion(this.swing.setFromUnitVectors(UP, this.axis).multiply(this.turn)).elements;
      const f = !index ? 1 : .5, l = index === 8 ? 1 : .5;
      a[k++] = p.x-X; a[k++] = p.y-Y; a[k++] = p.z-Z; a[k++] = on ? 1.85 + .064 * Math.cos(t * 9.23 + phase) : 0;
      a[k++] = m[0]*size; a[k++] = m[1]*size; a[k++] = m[2]*size; a[k++] = yellow ? 1 : 0;
      a[k++] = m[4]*size; a[k++] = m[5]*size; a[k++] = m[6]*size; a[k++] = 0;
      a[k++] = m[8]*size; a[k++] = m[9]*size; a[k++] = m[10]*size; a[k++] = 0;
      a[k++] = hook.x-p.x+f*(west.x-hook.x); a[k++] = hook.y-p.y+f*(west.y-hook.y); a[k++] = hook.z-p.z+f*(west.z-hook.z); a[k++] = 0;
      a[k++] = hook.x-p.x+l*(east.x-hook.x); a[k++] = hook.y-p.y+l*(east.y-hook.y); a[k++] = hook.z-p.z+l*(east.z-hook.z); a[k++] = 0;
      a[k++] = tip.x-p.x; a[k++] = tip.y-p.y; a[k++] = tip.z-p.z; a[k++] = 0;
      a[k++] = hook.x-p.x; a[k++] = hook.y-p.y; a[k++] = hook.z-p.z; a[k++] = 0;
    }
    this.frames.needsUpdate = true;
  }

  draw(dt: number, eye: Vec, covered = false, h?: Passing, hear?: Rattle): void {
    if (covered || dt <= 0 || Math.hypot(eye.x - X, eye.y - Y, eye.z - Z) > 49) return;
    this.flow.step(dt, h, hear);
    this.write();
  }
  dispose(): void {
    this.map.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
