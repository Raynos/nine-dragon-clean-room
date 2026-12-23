// What gives light of its own and can go out: windows, lines under doors, a sign. All of it in one draw, at once or from the top down.
//
//   const lit = new Lit(), windows = lit.mesh(shape, [1.1, 0.7, 0.35], 'windows');   lit.power.value = 0   lit.down.value = 12  (dark over 12 m)
import * as THREE from 'three/webgpu';
import { Shape, type V3 } from '../../look/parts/shape';
import { mix, positionWorld, smoothstep, uniform, vec3 } from '../../look/tsl';

/** All that shines by itself, and goes out: `power` for all of it, and `down`, the height (m) down to which it is dark already. 1e4: nothing is */
export class Lit {
  readonly power = uniform(1); readonly down = uniform(1e4); private readonly all: THREE.Mesh[] = [];
  /** `lit`: the colour it burns with, times its strength */
  mesh(shape: Shape, lit: V3, name: string): THREE.Mesh {
    const material = new THREE.MeshBasicNodeMaterial(); material.colorNode = mix(vec3(...lit).mul(0.012), vec3(...lit), smoothstep(this.down.add(0.4), this.down.sub(0.4), positionWorld.y).mul(this.power)); material.name = name;
    const m = new THREE.Mesh(shape.build(), material); m.name = name; m.frustumCulled = false; this.all.push(m); return m;
  }
}
