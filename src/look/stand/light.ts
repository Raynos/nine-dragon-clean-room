// The light of the test ground: the nearest 128 lamps as real lights, a cold slit of sky, two lamps that cast shade, a
// small picture of the lamps for wet things to mirror, mist lit by the signs, and rain.
import * as THREE from 'three/webgpu';
import { ClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import { Fn, abs, atan, attribute, cameraPosition, clamp, exp, float, fract, instanceIndex, hash, length, max, mix, positionGeometry, reflector, screenUV, smoothstep, sqrt, uniform, vec2, vec3, vec4, dot, normalize } from '../tsl';
import { getViewPosition, rtt, uniformArray } from 'three/tsl';
import type { Lamp } from '../parts/shape';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const NEAREST = 128;

export class Lamps {
  readonly pool: THREE.PointLight[] = [];
  private readonly at = new THREE.Vector3();
  constructor(renderer: THREE.WebGPURenderer, private readonly scene: THREE.Scene, private all: Lamp[], readonly most = NEAREST) {
    (renderer as N).lighting = new ClusteredLighting(NEAREST + 8, 32, 24, 48);
    for (let i = 0; i < most; i++) { const l = new THREE.PointLight(0xffffff, 0, 1, 2); this.pool.push(l); scene.add(l); }
  }
  set(all: Lamp[]): void { this.all = all; this.at.setScalar(1e9); }
  /** Hand the pool to the lamps nearest the eye, the strong ones counting as nearer. The last few fade, so none pops. */
  follow(eye: THREE.Vector3, power = 1): void {
    if (eye.distanceToSquared(this.at) < .2) return;
    this.at.copy(eye);
    const near = this.all.map((l) => ({ l, d: Math.hypot(l.at[0] - eye.x, l.at[1] - eye.y, l.at[2] - eye.z) / Math.sqrt(l.reach / 6) })).sort((a, b) => a.d - b.d), edge = near[Math.min(near.length, this.most) - 1]?.d ?? 1;
    this.pool.forEach((p, i) => { const q = near[i]; if (!q) { p.intensity = 0; p.position.set(0, -1e5, 0); return; } /* at the origin the idle ones would fill the light grid */ p.position.set(...q.l.at as [number, number, number]); p.color.setRGB(...q.l.colour as [number, number, number]); p.distance = q.l.reach; p.intensity = q.l.power * power * (near.length > this.most ? Math.min(1, (edge - q.d) / 4) : 1); });
  }
  get scenePool(): THREE.Scene { return this.scene; }
}

/** What a wet wall or rail mirrors: cards of the lamps' colours round a dark blue sky, blurred by the engine. */
export function surroundings(renderer: THREE.WebGPURenderer, lamps: readonly Lamp[], eye: THREE.Vector3, sky = new THREE.Color(.09, .15, .26)): THREE.Texture {
  const s = new THREE.Scene(), gen = new THREE.PMREMGenerator(renderer), card = new THREE.PlaneGeometry(1, 1);
  s.add(new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), Object.assign(new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide }), { colorNode: (() => { const y: N = normalize(positionGeometry).y; return mix(vec3(.006, .007, .01), vec3(sky.r, sky.g, sky.b), smoothstep(.55, 1, y)); })() })));
  for (const l of [...lamps].sort((a, b) => dist(a, eye) - dist(b, eye)).slice(0, 60)) {
    const m = new THREE.Mesh(card, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setRGB(...l.colour as [number, number, number]).multiplyScalar(Math.min(7, l.power / 9)); m.position.set(...l.at as [number, number, number]).sub(eye); if (m.position.length() < 1.6) m.position.setLength(1.6); m.scale.setScalar(l.kind === 'sign' ? 1.1 : .5); m.lookAt(0, 0, 0); s.add(m);
  }
  const t = gen.fromScene(s, .012, .1, 200).texture; card.dispose(); return t;
}
const dist = (l: Lamp, e: THREE.Vector3): number => Math.hypot(l.at[0] - e.x, l.at[1] - e.y, l.at[2] - e.z);

/** The slit of sky over the lane, with real shade, and two lamps of the lane that throw shade too. */
export function sky(scene: THREE.Scene, shade = true): { slit: THREE.DirectionalLight; fill: THREE.HemisphereLight; spots: THREE.SpotLight[] } {
  const slit = new THREE.DirectionalLight(0x9fc4ff, .55); slit.position.set(6, 40, -14); slit.target.position.set(0, 0, -26); slit.castShadow = shade;
  const c = slit.shadow.camera; c.left = -34; c.right = 34; c.top = 40; c.bottom = -40; c.near = 1; c.far = 90; slit.shadow.mapSize.set(2048, 2048); slit.shadow.normalBias = .05; slit.shadow.bias = -.0006;
  const fill = new THREE.HemisphereLight(0x5f8fd6, 0x15161f, .42), spots: THREE.SpotLight[] = [];
  for (const [x, y, z] of [[-2.4, 5.4, -5.5], [2.2, 5.6, -15]]) { const l = new THREE.SpotLight(0xffb070, 70, 15, 1.05, .7, 2); l.position.set(x, y, z); l.target.position.set(x * .2, 0, z - 1.2); l.castShadow = shade; l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = .03; l.shadow.bias = -.001; spots.push(l); scene.add(l, l.target); }
  scene.add(slit, slit.target, fill);
  return { slit, fill, spots };
}

/** The mirror of one level wet street, for `Extra.mirror` of the surfaces. */
export function streetMirror(scene: THREE.Scene, y: number, size = .5): { target: THREE.Object3D; read: (rough: N, slope: N) => N; node: N } {
  const node: N = reflector({ resolutionScale: size, generateMipmaps: true, bounces: false });
  node.target.rotateX(-Math.PI / 2); node.target.position.y = y; scene.add(node.target);
  const base: N = node.uvNode;
  return { target: node.target, node, read: (rough, slope) => {
    // rough stone drags the picture into streaks up and down; standing water keeps it sharp
    const lod: N = clamp(rough.sub(.05).mul(8.5), 0, 5), off: N = slope.mul(vec2(.035, .09)), at: N = base.add(off), long: N = rough.mul(.11);
    const sum: N = node.sample(at).level(lod).rgb.mul(.4).add(node.sample(at.add(vec2(0, long))).level(lod.add(.6)).rgb.mul(.3)).add(node.sample(at.sub(vec2(0, long))).level(lod.add(.6)).rgb.mul(.3));
    const v: N = normalize(cameraPosition.sub(attribute0())), f: N = float(1).sub(clamp(v.y, 0, 1)), f2: N = f.mul(f);
    return sum.clamp(0, 16).mul(f2.mul(f2).mul(f).mul(.98).add(.02)).mul(mix(float(1.7), float(.55), smoothstep(.08, .6, rough)));
  } };
}
import { positionWorld } from '../tsl';
const attribute0 = (): N => positionWorld;

export interface Mist { apply: (light: N, depth: N) => N; follow(camera: THREE.PerspectiveCamera, lamps: readonly Lamp[], power?: number): void; thick: N; /** pale light from above, as in a deep street under an open sky */ open(): void }
/**
 * Mist that the signs colour. How much of a lamp's light the air between eye and wall sends back has an exact answer
 * for a point lamp (an arc tangent), so nothing is marched and nothing bands: 20 lamps, at half size.
 */
export function mist(most = 20, scale = .5): Mist {
  const inv = uniform(new THREE.Matrix4()), world = uniform(new THREE.Matrix4()), eye = uniform(new THREE.Vector3()), thick = uniform(.019), above = uniform(new THREE.Color(.085, .165, .29)), below = uniform(new THREE.Color(.03, .05, .085));
  const at = Array.from({ length: most }, () => new THREE.Vector4()), tint = Array.from({ length: most }, () => new THREE.Vector4()), A: N = uniformArray(at), T: N = uniformArray(tint);
  return {
    thick,
    open() { thick.value = .0062; (above.value as THREE.Color).setRGB(.75, 1.08, 1.5); (below.value as THREE.Color).setRGB(.06, .09, .14); },
    apply: (light, depth) => {
      const air: N = Fn(() => {
        const d: N = depth.sample(screenUV).r, view: N = getViewPosition(screenUV as N, d, inv as N), far: N = min2(length(view), 240), way: N = normalize((world as N).mul(vec4(view, 0)).xyz);
        const veil: N = float(1).sub(exp(max(far.sub(5), 0).mul(thick).negate())), high: N = smoothstep(-.25, .3, way.y), sum: N = vec3(0).toVar();
        for (let i = 0; i < most; i++) {
          const l: N = A.element(i), c: N = T.element(i), to: N = l.xyz.sub(eye), b: N = dot(to, way), h: N = sqrt(max(dot(to, to).sub(b.mul(b)), .05));
          const arc: N = atan(far.sub(b).div(h)).add(atan(b.div(h))).div(h);
          sum.addAssign(c.rgb.mul(max(arc, 0)).mul(exp(b.clamp(0, 90).mul(thick).mul(-1.1))));
        }
        return vec4(mix(below, above, high).mul(veil).add(sum.mul(thick).mul(.026)), veil);
      })();
      const soft: N = rtt(air as N, null as never, null as never, { resolutionScale: scale, depthBuffer: false } as never);
      const here: N = soft.sample(screenUV);
      return light.mul(float(1).sub(here.a)).add(here.rgb);
    },
    follow(camera, lamps, power = 1) {
      (inv.value as THREE.Matrix4).copy(camera.projectionMatrixInverse); (world.value as THREE.Matrix4).copy(camera.matrixWorld); camera.getWorldPosition(eye.value as THREE.Vector3);
      const e = eye.value as THREE.Vector3, f = new THREE.Vector3(); camera.getWorldDirection(f);
      // the strongest in front of the eye
      const best = lamps.map((l) => { const x = l.at[0] - e.x, y = l.at[1] - e.y, z = l.at[2] - e.z, q = Math.hypot(x, y, z), ahead = (x * f.x + y * f.y + z * f.z) / Math.max(q, .1); return { l, w: ahead < -.2 ? 0 : l.power * (l.kind === 'sign' ? 2 : 1) / (q + 4) }; }).sort((a, b) => b.w - a.w);
      for (let i = 0; i < most; i++) { const q = best[i]; if (!q || !q.w) { tint[i].set(0, 0, 0, 0); continue; } const edge = best[most]?.w ?? 0, k = q.l.power * power * Math.min(1, (q.w - edge) / Math.max(edge * .3, 1e-3)); at[i].set(q.l.at[0], q.l.at[1], q.l.at[2], 0); tint[i].set(q.l.colour[0] * k, q.l.colour[1] * k, q.l.colour[2] * k, 0); }
    },
  };
}
const min2 = (a: N, b: number): N => a.min(b);

/** Rain round the eye: thin streaks in a box that wraps, drawn in one go. */
export function rain(count = 5000, size: readonly [number, number, number] = [22, 14, 22]): { mesh: THREE.Mesh; time: N } {
  const g = new THREE.InstancedBufferGeometry(), time = uniform(0), box: N = vec3(...size);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count;
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const id: N = float(instanceIndex), home: N = vec3(hash(id.mul(3).add(1)), hash(id.mul(3).add(2)), hash(id.mul(3).add(3))), fall: N = hash(id.add(77)).mul(3).add(8.5);
  const drop: N = home.mul(box).add(vec3(time.mul(.7), time.mul(fall).negate(), 0)), local: N = fract(drop.sub(cameraPosition).div(box)).sub(.5).mul(box), P: N = local.add(cameraPosition);
  const flat: N = normalize(vec3(local.z, 0, local.x.negate())), long: N = hash(id.add(9)).mul(.3).add(.28), far: N = length(local);
  mat.positionNode = P.add(flat.mul(positionGeometry.x).mul(far.mul(.0012).add(.0026))).add(vec3(.07, -1, 0).mul(positionGeometry.y.mul(long)));
  mat.colorNode = vec3(.55, .66, .8);
  const near: N = smoothstep(.5, 2, far).mul(smoothstep(11, 7, far)), y: N = positionGeometry.y;
  mat.opacityNode = near.mul(y.mul(float(1).sub(y)).mul(4)).mul(.42);
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.name = 'Rain'; void abs; void attribute;
  return { mesh, time };
}
