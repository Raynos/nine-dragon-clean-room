// Torn cloth in the tunnels' mouths and on the grating (row K14). Where air comes out of a hole the cloth stands out from it and
// beats; before a dead end the same cloth hangs. `Air` (air.ts) says which, so a rag cannot tell another story than the flame.
import * as THREE from 'three/webgpu';
import { float, normalWorld, positionWorld, uniform, vec3 } from 'three/tsl';
import type { Vec } from '../core/hook';
import type { Air } from './air';

/** `at`: its top, in the middle. `across`: it is hung along x or along z; or it is tied to a bar, and its broad side stands upright */
export interface Hung { at: Vec; across: 'x' | 'y' | 'z'; long: number; wide: number }
const ROWS = 9;

export class Rags {
  readonly group = new THREE.Group();
  private readonly lamp = uniform(new THREE.Vector3()); private readonly light = uniform(new THREE.Color());
  private t = 0; private readonly all: { hung: Hung; pos: THREE.BufferAttribute; geo: THREE.BufferGeometry; lean: { x: number; z: number }; own: number }[] = [];
  constructor(private readonly air: Air, hung: readonly Hung[]) {
    // thin cloth lets the lamp through: it is as light from behind as from before
    const cloth = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), to = this.lamp.sub(positionWorld), far = to.length(), fold = normalWorld.dot(to.normalize()).abs().mul(0.6).add(0.4);
    cloth.colorNode = vec3(0.62, 0.55, 0.44).mul(this.light).mul(fold).mul(float(1).div(far.mul(far).mul(0.09).add(1))).add(vec3(0.004, 0.005, 0.006));
    hung.forEach((h, n) => {
      const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(ROWS * 3 * 3), 3), index: number[] = [];
      for (let r = 1; r < ROWS; r++) for (const c of [0, 1]) { const a = (r - 1) * 3 + c, b = a + 3; index.push(a, b, a + 1, a + 1, b, b + 1); }
      pos.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', pos); geo.setIndex(index);
      const mesh = new THREE.Mesh(geo, cloth); mesh.frustumCulled = false; this.group.add(mesh); this.all.push({ hung: h, pos, geo, lean: { x: 0, z: 0 }, own: n * 1.7 });
    });
  }
  /** how far each one is blown out, 0 to 1 */
  get blown(): number[] { return this.all.map(({ lean }) => Math.hypot(lean.x, lean.z)); }
  /** `lamp`: where the light is, how much of it, and how blue */
  draw(dt: number, lamp: THREE.Vector3, light: number, blue: number): void {
    this.t += dt; this.lamp.value.copy(lamp); this.light.value.setRGB((1 - 0.88 * blue) * light, (0.72 - 0.4 * blue) * light, (0.42 + 0.5 * blue) * light);
    for (const { hung, pos, geo, lean, own } of this.all) {
      const { at, across, long, wide } = hung, here = this.air.at({ x: at.x, y: at.y - long / 2, z: at.z }), near = 1 - Math.exp(-6 * dt);
      lean.x += (here.x - lean.x) * near; lean.z += (here.z - lean.z) * near;
      const strong = Math.min(1, Math.hypot(lean.x, lean.z)), dx = strong > 0.01 ? lean.x / strong : 0, dz = strong > 0.01 ? lean.z / strong : 0, step = long / (ROWS - 1);
      let out = 0, y = at.y;
      for (let r = 0; r < ROWS; r++) {
        const k = r / (ROWS - 1), beat = strong * k * (0.2 * Math.sin(this.t * 13 - k * 5 + own) + 0.12 * Math.sin(this.t * 21 - k * 7 + own * 2));
        // (the angle off the upright grows quickly from the knot on; and it is torn: narrower and crooked at its end)
        if (r) { const turn = 1.35 * strong * Math.min(1, 0.45 + k) + beat; out += Math.sin(turn) * step; y -= Math.cos(turn) * step; }
        for (let c = 0; c < 3; c++) {
          const side = (c - 1) * 0.5 * wide * (1 - 0.35 * k) + 0.05 * k * Math.sin(own + r * 2.1), torn = r === ROWS - 1 ? [0.09, -0.05, 0.13][c] * long : 0;
          pos.setXYZ(r * 3 + c, at.x + dx * out + (across === 'x' ? side : 0), y + torn + (across === 'y' ? side : 0), at.z + dz * out + (across === 'z' ? side : 0));
        }
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    }
  }
}
