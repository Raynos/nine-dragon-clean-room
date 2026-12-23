// What gives light of its own and can go out: windows, lines under doors, a sign. All of it in one draw, at once or from the top down.
//
//   const lit = new Lit(), windows = lit.mesh(shape, [1.1, 0.7, 0.35], 'windows');   lit.power.value = 0   lit.down.value = 12  (dark over 12 m)
import * as THREE from 'three/webgpu';
import { Shape, type V3 } from '../../look/parts/shape';
import { float, mix, positionWorld, smoothstep, uniform, uv, vec3 } from '../../look/tsl';

/** All that shines by itself, and goes out: `power` for all of it, and `down`, the height (m) down to which it is dark already. 1e4: nothing is */
export class Lit {
  readonly power = uniform(1); readonly down = uniform(1e4); /** window by window: whatever has a smaller number than this is out (`numbered`) */ readonly gone = uniform(-1); private readonly all: THREE.Mesh[] = [];
  /** `lit`: the colour it burns with, times its strength. `numbered`: every quad's uv has its number (0 to 1) in both places, and by that it goes out */
  mesh(shape: Shape, lit: V3, name: string, numbered = false, /** and that, dot by dot: a lamp in the room, a curtain */ uneven?: THREE.Node): THREE.Mesh {
    const material = new THREE.MeshBasicNodeMaterial(), burns = uneven ? vec3(...lit).mul(uneven as never) : vec3(...lit); material.colorNode = mix(vec3(...lit).mul(0.012), burns, smoothstep(this.down.add(0.4), this.down.sub(0.4), positionWorld.y).mul(this.power).mul(numbered ? smoothstep(this.gone.sub(0.002), this.gone.add(0.002), uv().x) : float(1))); material.name = name;
    const m = new THREE.Mesh(shape.build(), material); m.name = name; m.frustumCulled = false; this.all.push(m); return m;
  }
}
