// Madam Rain in the water: the same body, in a light coat of its own, seen in the mirror and nowhere else. The hall is too dark to light her, and
// the water throws back little of what one looks down on, so this coat shines by itself, at its hems and folds: teal on one side of her, and on the other the pink of a sign.
import * as THREE from 'three/webgpu';
import { Fn, abs, cameraPosition, clamp, dot, float, mix, normalize, positionWorld, normalWorldGeometry, pow, sin, smoothstep, uniform, vec3 } from '../../look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** how bright she is in the water: with the lamps on, and when they are out */
export const SHINES = { lit: 3.4, dark: 0.9 } as const;
export class Reflection {
  /** how bright */ readonly much = uniform(SHINES.lit); private readonly own: { m: THREE.Mesh; coat: THREE.Mesh }[] = [];
  constructor(body: THREE.Object3D) {
    const much = this.much as N, colour = Fn(() => {
      const n: N = normalize(normalWorldGeometry), v: N = normalize((cameraPosition as N).sub(positionWorld)), edge: N = float(1).sub(clamp(abs(dot(n, v)), 0, 1)), y: N = positionWorld.y;
      // (as in picture 11: a dark woman in a clear coat, whose folds and hems catch the light, teal on the one side of her and the sign's pink on the other. A body all of one light is a flame in moving water)
      const beside: N = dot(n, normalize(vec3(v.z, 0, v.x.negate()))), sign: N = mix(vec3(0.05, 0.95, 0.85), vec3(1.5, 0.16, 0.42), smoothstep(-0.35, 0.35, beside));
      const coat: N = smoothstep(0.4, 0.5, y).mul(smoothstep(1.5, 1.44, y)), hat: N = smoothstep(1.6, 1.64, y), face: N = smoothstep(1.4, 1.46, y).mul(smoothstep(1.66, 1.6, y)), fold: N = pow(abs(sin(n.x.mul(9).add(n.z.mul(7)).add(y.mul(2.2)))), 6);
      const rim: N = pow(edge, 3.4).mul(2.6).add(fold.mul(0.22)).mul(coat.add(hat.mul(1.2)).add(0.12));
      return sign.mul(rim).add(vec3(0.06, 0.085, 0.1).mul(coat.add(hat))).add(vec3(1.1, 0.72, 0.54).mul(face).mul(float(1).sub(edge.mul(0.6)))).mul(much);
    })();
    // (her skirts are cloth, and hang where their own material puts them)
    const dress = (of: THREE.Material | THREE.Material[]): THREE.Material => { const m = new THREE.MeshBasicNodeMaterial(), place = (of as N).positionNode; m.name = 'her reflection'; m.fog = false; m.side = THREE.DoubleSide; (m as N).colorNode = colour; if (place) (m as N).positionNode = place; return m; };
    const all: THREE.Mesh[] = []; body.traverse((o) => { if ((o as THREE.Mesh).isMesh) all.push(o as THREE.Mesh); });
    for (const m of all) {
      const skin = m as THREE.SkinnedMesh, mat = dress(m.material); let coat: THREE.Mesh; if (skin.isSkinnedMesh) { const c = new THREE.SkinnedMesh(m.geometry, mat); c.bindMode = skin.bindMode; c.bind(skin.skeleton, skin.bindMatrix); coat = c as unknown as THREE.Mesh; } else coat = new THREE.Mesh(m.geometry, mat);
      coat.frustumCulled = false; coat.castShadow = false; m.add(coat); this.own.push({ m, coat });
    }
  }
  /** `here`: she herself is seen, as everybody is. Else only this is, and only in the mirror */
  shows(here: boolean, only: (o: THREE.Object3D) => void): void { for (const { m, coat } of this.own) { coat.visible = !here; if (here) { m.layers.set(0); m.castShadow = true; } else { m.layers.disableAll(); m.castShadow = false; only(coat); } } }
  stop(): void { for (const { m, coat } of this.own) { m.layers.set(0); m.castShadow = true; m.remove(coat); (coat.material as THREE.Material).dispose(); } }
}
