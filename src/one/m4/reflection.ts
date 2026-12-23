// Madam Rain in the water: the same body, clothes, face and knives, upside down under the place where she stands, and nothing of her above it.
// She isn't left to the water's own mirror: that one drags and blurs what it holds, and of a dark woman it left a flame. Each point of her is drawn where
// the eye finds it in the surface, so she is as tall as she is, sharp, and whoever stands before her hides her. Only her outline trembles, more the
// farther from her feet. As in the approved picture: a dark figure whose edges catch the sign, teal on one side of her and pink on the other.
import * as THREE from 'three/webgpu';
import { attribute, cross, dFdx, dFdy, modelWorldMatrix, modelWorldMatrixInverse, positionLocal, varyingProperty } from 'three/tsl';
import { Fn, abs, cameraPosition, clamp, dot, float, mix, normalize, normalWorldGeometry, pow, sin, smoothstep, uniform, vec3, vec4 } from '../../look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** how bright she is in the water: with the lamps on, and when they are out */
export const SHINES = { lit: 1, dark: 0.3 } as const;
/** the water she lies in (m), and how much higher than it she is drawn: what is nearer to the eye a little higher, so that her arm lies before her coat */
const ABOVE = 0.02, OVER = 0.03, DEEP = 0.05, /** looked down on, a reflection is shorter than who stands beside it: so much longer she is as tall as he sees her */ LONGER = 1.3;
export class Reflection {
  /** how bright */ readonly much = uniform(SHINES.lit); /** seconds, and how much the water moves where she is, 0 to 1 */ readonly time = uniform(0); readonly stir = uniform(0); /** where she stands */ readonly stands = uniform(new THREE.Vector3()); private readonly own: { m: THREE.Mesh; coat: THREE.Mesh }[] = [];
  constructor(body: THREE.Object3D, private readonly wears: (m: THREE.Material) => void, /** how high the hall's floor lies */ floor = 0) {
    const LEVEL = floor + ABOVE, eye: N = cameraPosition, dress = (of: THREE.Material | THREE.Material[], g: THREE.BufferGeometry): THREE.Material => {
      const its = (Array.isArray(of) ? of[0] : of) as N, m = new THREE.MeshBasicNodeMaterial(), hair = !!(g.attributes.strip || g.attributes.kind); m.name = 'her reflection'; m.fog = false; m.side = THREE.DoubleSide; m.transparent = true;
      // (her skirts are cloth, and hang where their own material puts them)
      const here: N = (modelWorldMatrix as N).mul(vec4(its.positionNode ?? positionLocal, 1)).xyz, /* (written before her place is moved into the surface: read afterwards, it would be that one) */ at: N = varyingProperty('vec3', 'herPlace');
      (m as N).positionNode = Fn(() => {
        const p: N = here.toVar(); at.assign(p); const right: N = normalize(vec3(eye.z.sub(p.z), 0, p.x.sub(eye.x))), high: N = p.y.sub(LEVEL).max(0), t: N = this.time;
        const wave: N = sin(p.y.mul(17).add(t.mul(3.1))).mul(0.006).add(sin(p.y.mul(7.3).sub(t.mul(2.2))).mul(0.011)).mul(high).mul((this.stir as N).mul(1.6).add(0.7));
        const down: N = vec3(p.x, float(LEVEL).sub(p.y.sub(LEVEL).mul(LONGER)), p.z).add(right.mul(wave)), way: N = down.sub(eye), long: N = way.length(), top: N = float(LEVEL + OVER).add(float(DEEP).mul(clamp(float(0.5).sub(long.sub((this.stands as N).sub(eye).length()).div(5)), 0, 1)));
        return (modelWorldMatrixInverse as N).mul(vec4(eye.add(way.mul(eye.y.sub(top).div(eye.y.sub(down.y).max(0.01)))), 1)).xyz;
      })();
      (m as N).colorNode = Fn(() => {
        // (seen from the eye's own mirror place: that is how the water sees her)
        const under: N = vec3(eye.x, float(2 * LEVEL).sub(eye.y), eye.z), v: N = normalize(under.sub(at)), /* (her skirts have no normals of their own here: the slope of what is drawn) */ n0: N = its.positionNode ? normalize(cross(dFdx(at) as N, dFdy(at) as N) as N) : normalize(normalWorldGeometry), n: N = n0.mul(dot(n0, v).sign()), edge: N = float(1).sub(clamp(dot(n, v), 0, 1));
        const beside: N = dot(n, normalize(vec3(v.z, 0, v.x.negate()))), sign: N = mix(vec3(0.03, 0.85, 0.76), vec3(1.25, 0.12, 0.36), smoothstep(-0.3, 0.3, beside));
        // (what she has on is pale: here it is nearly black and only its edges are light, and her face and hands are the brightest of her)
        const lit: N = clamp(dot(n, normalize(v.add(vec3(0, -0.5, 0)))), 0, 1).mul(0.8).add(0.2), kind: N = its.positionNode ? float(0) : g.attributes.mat ? attribute('mat', 'float') : null, skin: N = kind ? smoothstep(4.5, 4.9, kind).mul(smoothstep(5.5, 5.1, kind)).add(smoothstep(9.5, 9.9, kind).mul(smoothstep(10.9, 10.5, kind))) : float(hair ? 0 : 1);
        const own: N = its.positionNode ? vec3(0.42, 0.52, 0.58) : g.attributes.color ? (attribute('color', 'vec4') as N).rgb : hair ? vec3(0.5, 0.5, 0.52) : vec3(0.56, 0.36, 0.27);
        return own.mul(mix(float(0.075), float(0.42), skin)).mul(lit).add(sign.mul(pow(edge, 2.6)).mul(mix(float(0.5), float(0.16), skin))).add(sign.mul(own).mul(abs(beside)).mul(0.07)).mul(this.much);
      })();
      // (her feet meet the water where she stands: there she goes over into it)
      (m as N).opacityNode = smoothstep(floor, floor + 0.16, at.y).mul(0.94);
      if (its.maskNode) (m as N).maskNode = its.maskNode; if (its.alphaTest) m.alphaTest = its.alphaTest; this.wears(m); return m;
    };
    const all: THREE.Mesh[] = []; body.traverse((o) => { if ((o as THREE.Mesh).isMesh) all.push(o as THREE.Mesh); });
    for (const m of all) {
      const skin = m as THREE.SkinnedMesh, mat = dress(m.material, m.geometry); let coat: THREE.Mesh; if (skin.isSkinnedMesh) { const c = new THREE.SkinnedMesh(m.geometry, mat); c.bindMode = skin.bindMode; c.bind(skin.skeleton, skin.bindMatrix); coat = c as unknown as THREE.Mesh; } else coat = new THREE.Mesh(m.geometry, mat); coat.userData = m.userData; // (whose cloth it is)
      coat.frustumCulled = false; coat.castShadow = false; coat.renderOrder = 3; m.add(coat); this.own.push({ m, coat });
    }
  }
  /** `here`: she herself is seen, as everybody is. Else only this is */
  shows(here: boolean): void { for (const { m, coat } of this.own) { coat.visible = !here; coat.layers.set(0); if (here) { m.layers.set(0); m.castShadow = true; } else { m.layers.disableAll(); m.castShadow = false; } } }
  stop(): void { for (const { m, coat } of this.own) { m.layers.set(0); m.castShadow = true; m.remove(coat); (coat.material as THREE.Material).dispose(); } }
}
