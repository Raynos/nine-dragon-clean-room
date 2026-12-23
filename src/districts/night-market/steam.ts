// Steam over the pots of the market: the noodle cart, the dumplings, the steamer shelf, the roast shop and the shop beside it. One picture that turns to the
// lens for each, all in one draw: warm where the stove lights it from below, cold above. (Temple Street's smoke is made the same way.)
import * as THREE from 'three/webgpu';
import { float, instanceIndex, mix, mx_noise_float, smoothstep, uniform, uv, vec2, vec3 } from 'three/tsl';
import type { V3 } from '../../look/parts/shape';

/** where it rises, in the hall's own metres, and how much of it, 0 to 1 */
export const POTS: readonly { at: V3; much: number }[] = [
  { at: [9.35, 1.15, 6.3], much: 1 }, { at: [11.93, 1.2, 6.3], much: .9 }, { at: [10.63, 1.35, -4.35], much: .75 }, { at: [-4.15, 1.35, 4.6], much: .8 }, { at: [-4.15, 1.35, -4.5], much: .65 },
];
const WIDE = .8, HIGH = 1.7;

export class Steam {
  readonly mesh: THREE.InstancedMesh; private readonly t = uniform(0); private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly up = new THREE.Vector3(0, 1, 0); private readonly at = new THREE.Vector3(); private readonly size = new THREE.Vector3();
  constructor(private readonly zero: { x: number; y: number; z: number }) {
    const by = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), { x, y } = uv(), seed = float(instanceIndex).mul(7.3);
    // it leans and widens as it rises; two sizes of cloud go up through it, the small ones faster
    const lean = mx_noise_float(vec2(y.mul(1.3).sub(this.t.mul(.35)), seed)).mul(y).mul(.3), off = x.sub(.5).sub(lean).abs(), wide = mix(float(.13), float(.4), y);
    const big = mx_noise_float(vec3(x.mul(2.2).add(seed), y.mul(2.6).sub(this.t.mul(.55)), this.t.mul(.12))), small = mx_noise_float(vec3(x.mul(6).add(seed), y.mul(6.5).sub(this.t.mul(1)), this.t.mul(.2)));
    const body = smoothstep(wide, wide.mul(.15), off), cloud = smoothstep(float(-.35), float(.6), big.mul(.7).add(small.mul(.4)));
    by.colorNode = mix(vec3(1, .75, .5), vec3(.4, .47, .59), smoothstep(.1, .8, y)).mul(.85); by.opacityNode = body.mul(cloud).mul(smoothstep(0, .08, y)).mul(float(1).sub(y).pow(1.2)).mul(.85);
    const g = new THREE.PlaneGeometry(WIDE, HIGH); g.translate(0, HIGH / 2, 0); this.mesh = new THREE.InstancedMesh(g, by, POTS.length); this.mesh.name = 'steam'; this.mesh.frustumCulled = false;
  }
  /** each turns its broad side to the lens, which is told in the world's metres */
  draw(dt: number, eye: THREE.Vector3): void {
    this.t.value += Math.min(dt, .1);
    for (const [i, { at: [x, y, z], much }] of POTS.entries()) this.mesh.setMatrixAt(i, this.m.compose(this.at.set(x, y, z), this.q.setFromAxisAngle(this.up, Math.atan2(eye.x - this.zero.x - x, eye.z - this.zero.z - z)), this.size.setScalar(.7 + .4 * much)));
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
