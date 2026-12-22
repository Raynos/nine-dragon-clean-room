// Hair strips. Each strip shows one column of the lock picture (locks.webp); the last column is a single plain hair.
// Light runs along a hair, not off a flat face: one clear streak near the root side and a wider, tinted one past it.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';
import type { Head } from './file';
import { Ground } from './sway';

const { attribute, clamp, diffuseColor, dot, float, floor, Fn, fract, max, mix, mx_noise_float, normalView, positionLocal, positionPrevious, positionViewDirection, pow, smoothstep, sqrt, step, tangentLocal, texture, textureLevel, transformNormalToView, varying, vec2, vec3, PI } = t;

class HairLight extends THREE.PhysicalLightingModel {
  /** `hair`: how much of the light this very hair throws back, so that a streak falls apart into threads */
  constructor(private readonly along: N, private readonly shift: N, private readonly wet: N, private readonly open: N, private readonly hair: N) { super(); }
  override direct(data: N): void {
    const { lightDirection: L, lightColor, reflectedLight } = data;
    const n = normalView, lit = clamp(dot(n, L).add(.35).div(1.35), 0, 1), half = L.add(positionViewDirection).normalize();
    reflectedLight.directDiffuse.addAssign(lightColor.mul(diffuseColor.rgb).mul(lit).div(PI));
    const streak = (by: number, tight: N): N => { const a = this.along.add(n.mul(this.shift.add(by))).normalize(), c = dot(a, half); return pow(sqrt(max(float(1).sub(c.mul(c)), 0)), tight).mul(smoothstep(-1, 0, c)); };
    const shine = streak(-.09, mix(60, 190, this.wet)).mul(mix(.02, .07, this.wet)), tinted = streak(.10, float(26)).mul(mix(.022, .06, this.wet));
    const through = pow(clamp(dot(L.negate(), positionViewDirection), 0, 1), 6).mul(1.1);
    reflectedLight.directSpecular.addAssign(lightColor.mul(this.hair).mul(vec3(shine).add(diffuseColor.rgb.mul(4).mul(tinted.add(through)))).mul(lit).mul(this.open));
  }
}

class HairMaterial extends THREE.MeshPhysicalNodeMaterial {
  lighting: THREE.LightingModel | null = null;
  override setupLightingModel(): THREE.PhysicalLightingModel { return this.lighting as unknown as THREE.PhysicalLightingModel; }
}

type V3 = [number, number, number];
export interface HairLook { root?: [number, number, number]; tip?: [number, number, number]; /** hair combed to one side: the middle of the skull and the place it is bound (mm) */ bound?: [V3, V3]; /** how dark the shell under the locks is, 1 as bright as they are */ under?: number }

/** `clean` uses the picture's own coverage; without it (a steady picture that gathers frames) strips are cut hard */
export function hairMaterial(head: Head, wet: N, look: HairLook = {}, over: Ground | null = null, clean = true): THREE.Material {
  const m = new HairMaterial({ side: THREE.DoubleSide, metalness: 0 }), strip = attribute('strip', 'vec4');
  const column = floor(strip.z.mul(7).add(.5)), one = smoothstep(6.4, 6.6, column);
  const lock = texture(head.locks, vec2(column.add(mix(strip.x.mul(.94).add(.03), .5, one)).div(8), strip.y.mul(.98).add(.01)));
  const shade = strip.w;
  let bright: N = lock.r, deep: N = lock.g, cover: N = float(1);
  let cover0: N = float(1);
  if (look.bound) { // the shell under the locks (the only plain piece with no shade of its own) shows hair combed the same way
    const mid = new THREE.Vector3(...look.bound[0]), to = new THREE.Vector3(...look.bound[1]).sub(mid).normalize(), a = new THREE.Vector3(0, 1, 0).cross(to).normalize(), b = to.clone().cross(a);
    const d = attribute('position', 'vec3').mul(1000).sub(vec3(...mid.toArray())), round = vec2(dot(d, vec3(...a.toArray())), dot(d, vec3(...b.toArray()))).normalize(), on = one.mul(step(shade, .003)), slow = dot(d, vec3(...to.toArray())).mul(.012);
    const fine = mx_noise_float(vec3(round.mul(150), slow)).mul(.6).add(mx_noise_float(vec3(round.mul(48), slow)).mul(.6)).add(.5).clamp(0, 1);
    bright = mix(bright, fine.mul(.85).add(.1), on); deep = mix(deep, smoothstep(.1, .6, fine).mul(.75).add(.1), on);
    // its edge along the brow is no edge: it thins out hair by hair
    const root = mx_noise_float(vec3(round.mul(210), slow.mul(.35))).mul(.5).add(.5);
    cover0 = mix(1, .28, on);
    cover = mix(1, smoothstep(-.12, .12, strip.y.mul(1.25).sub(root.mul(.95)).sub(.06)), on);
  }
  const colour = mix(vec3(...(look.root ?? [.0085, .0066, .0058])), vec3(...(look.tip ?? [.021, .0145, .011])), smoothstep(.1, 1, strip.y).mul(.6).add(shade.mul(.4)));
  const under = look.bound ? mix(1, look.under ?? .42, one.mul(step(shade, .003))) : float(1); // the shell lies in the shadow of the locks
  m.colorNode = colour.mul(under).mul(bright.mul(bright).mul(.85).add(.06)).mul(deep.mul(.75).add(.25));
  m.opacityNode = mix(lock.a, cover, one);
  m.alphaTestNode = float(clean ? .08 : .42);
  m.alphaToCoverage = clean;
  m.roughnessNode = mix(.62, .4, wet);
  m.specularIntensityNode = float(.25);
  m.aoNode = deep.mul(.5).add(.5);
  const along = transformNormalToView(varying(tangentLocal)).normalize();
  if (over) { // no point of it goes under the clothes it lies on
    const lifted = (p: N): N => vec3(p.x, max(p.y, textureLevel(over.picture(), p.xz.sub(vec2(over.x0, over.z0)).div(over.cell).add(.5).div(vec2(over.wide, over.deep)), 0).r.add(Ground.CLEAR)), p.z);
    m.positionNode = Fn((builder: N) => {
      // and where it was one frame ago, or a picture that gathers frames mixes it with the wrong place
      if (builder.needsPreviousData()) positionPrevious.assign(lifted(positionPrevious.toVar()));
      return lifted(positionLocal);
    })();
  }
  // no even sheen: each lock is as wet as it happens to be, and shines at its own height
  const damp = wet.mul(smoothstep(.35, .95, fract(shade.mul(7.13).add(column.mul(.37)))).mul(.85).add(.15)).mul(under);
  m.lighting = new HairLight(along, bright.sub(.5).mul(.30).add(shade.sub(.5).mul(.26)), damp, deep.mul(.7).add(.3).mul(look.bound ? cover0 : 1), pow(bright.clamp(0, 1), 2.6).mul(2.6).add(.05)) as unknown as THREE.LightingModel;
  return m;
}
