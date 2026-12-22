// Madam Rain in the water: the same body, in a light coat of its own, seen in the mirror and nowhere else. The hall is too dark to light her, and
// the water throws back little of what one looks down on, so this coat shines by itself: pale all over, and red on the side the noodle sign is on.
import * as THREE from 'three/webgpu';
import { Fn, abs, cameraPosition, clamp, dot, float, max, mix, normalize, positionWorld, normalWorldGeometry, uniform, vec3 } from '../../look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** how bright she is in the water: with the lamps on, and when they are out */
export const SHINES = { lit: 8, dark: 0.7 } as const;
export class Reflection {
  /** how bright */ readonly much = uniform(SHINES.lit); private readonly coat: THREE.Material; private readonly own: { m: THREE.Mesh; coat: THREE.Mesh }[] = [];
  constructor(body: THREE.Object3D, sign: { x: number; y: number; z: number }) {
    const mat = new THREE.MeshBasicNodeMaterial(); mat.name = 'her reflection'; mat.fog = false; mat.side = THREE.DoubleSide; const much = this.much as N;
    (mat as N).colorNode = Fn(() => {
      const n: N = normalize(normalWorldGeometry), v: N = normalize((cameraPosition as N).sub(positionWorld)), to: N = normalize(vec3(sign.x, sign.y, sign.z).sub(positionWorld)), edge: N = float(1).sub(clamp(abs(dot(n, v)), 0, 1)), red: N = max(dot(n, to), 0).mul(mix(float(0.35), float(1.4), edge));
      return vec3(0.62, 0.74, 0.8).mul(mix(float(0.42), float(1), edge)).add(vec3(1.5, 0.16, 0.07).mul(red)).mul(much);
    })(); this.coat = mat;
    const all: THREE.Mesh[] = []; body.traverse((o) => { if ((o as THREE.Mesh).isMesh) all.push(o as THREE.Mesh); });
    for (const m of all) {
      const skin = m as THREE.SkinnedMesh; let coat: THREE.Mesh; if (skin.isSkinnedMesh) { const c = new THREE.SkinnedMesh(m.geometry, mat); c.bindMode = skin.bindMode; c.bind(skin.skeleton, skin.bindMatrix); coat = c as unknown as THREE.Mesh; } else coat = new THREE.Mesh(m.geometry, mat);
      coat.frustumCulled = false; coat.castShadow = false; m.add(coat); this.own.push({ m, coat });
    }
  }
  /** `here`: she herself is seen, as everybody is. Else only this is, and only in the mirror */
  shows(here: boolean, only: (o: THREE.Object3D) => void): void { for (const { m, coat } of this.own) { coat.visible = !here; if (here) { m.layers.set(0); m.castShadow = true; } else { m.layers.disableAll(); m.castShadow = false; only(coat); } } }
  stop(): void { for (const { m, coat } of this.own) m.remove(coat); this.coat.dispose(); }
}
