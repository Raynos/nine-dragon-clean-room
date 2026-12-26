// The people far off. Each is one of the street's real bodies made again with a tenth of the triangles (tailor.ts): the same
// limbs, coat and hat, a simple head, and the hero kit's own walk, run and work, worked out once into a small picture of bone
// positions. One draw a look, however many wear it; a figure costs its place, its moment in the walk and three colours.
import * as THREE from 'three/webgpu';
import { givesWay } from './clearing';
import { attribute, cameraPosition, cameraWorldMatrix, cos, float, int, ivec2, mix, normalize, sin, smoothstep, textureLoad, uniform, transformNormalToView, vec3, vec4 } from 'three/tsl';
import type { Dye } from './clothes';
import { rides, type Job } from './jobs';
import { CLIPS, FRAMES, START, type Clip, type Figure } from './clips';
import { steady } from '../look/before';

const MOST = 48, STRIDE = 18;
/** A body near by takes its shadow from a figure. So that it is not dark under its own, that figure lies so far inside its skin,
 * and is moved so far along the light (m): on the ground its shadow stays where it was */
const INSET = 0.02, BEHIND = 0.14;
let worn: THREE.Material | null = null;
/** Somebody who has a body near by is drawn as a figure in a mirror: for a lens that lies under this height (m). Far below everything, there is no mirror */
export const mirrored = uniform(-1e6);

/** Everybody far off who looks like this. */
export class Figures {
  readonly mesh: THREE.Mesh;
  private readonly data: Float32Array;
  private readonly buf: THREE.InstancedInterleavedBuffer;
  private readonly geo = new THREE.InstancedBufferGeometry();
  private n = 0;
  /** every pose of them, as a picture the graphics card reads */ private readonly pic: THREE.DataTexture;

  /** they go with their place */ stop(): void { this.geo.dispose(); this.pic.dispose(); (this.mesh.material as THREE.Material).dispose(); }
  /** `most`: how many there may be. `casts`: they throw shadows, and so may somebody who has a body of their own */
  constructor(private readonly f: Figure, private readonly most = MOST, casts = false) {
    this.data = new Float32Array(most * STRIDE); this.buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1);
    const { geo, buf } = this, pic = this.pic = new THREE.DataTexture(f.pic, f.wide, FRAMES, THREE.RGBAFormat, THREE.FloatType);
    pic.minFilter = pic.magFilter = THREE.NearestFilter; pic.needsUpdate = true;
    for (const [k, a] of Object.entries(f.parts)) geo.setAttribute(k, new THREE.BufferAttribute(a, 3));
    geo.setIndex(new THREE.BufferAttribute(f.index, 1));
    buf.setUsage(THREE.DynamicDrawUsage);
    for (const [name, size, at] of [['iAt', 4, 0], ['iHow', 4, 4], ['iCoat', 3, 8], ['iTrim', 3, 11], ['iLegs', 3, 14]] as const) geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, size, at));
    geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(geo, (worn ??= material(pic)));
    this.mesh.userData.pic = pic;
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'figures'; this.mesh.castShadow = casts;
  }
  get tall(): number { return this.f.tall; }
  /** the middle of the left hand at rest, and its bone: the farthest any point reaches to that side */
  private rest: readonly [number, number, number, number] | null = null;
  /** where the left hand is, in their own space (m), at that moment of a clip: for what hangs from it */
  hand(clip: Clip, phase: number, scale: number, to: THREE.Vector3): THREE.Vector3 {
    const { position: p, aBone } = this.f.parts, { pic, wide } = this.f;
    if (!this.rest) {
      let end = 0; for (let v = 0; v < p.length; v += 3) if (p[v] > p[end]) end = v;
      const mid = [0, 0, 0]; let n = 0; for (let v = 0; v < p.length; v += 3) if (p[v] > p[end] - 0.09) { n++; for (let k = 0; k < 3; k++) mid[k] += p[v + k]; }
      this.rest = [mid[0] / n, mid[1] / n, mid[2] / n, aBone[end]];
    }
    const [x, y, z, bone] = this.rest, row = START[clip] + Math.floor((phase - Math.floor(phase)) * CLIPS[clip].n), at = (k: number): number => { const o = (row * wide + bone * 3 + k) * 4; return (pic[o] * x + pic[o + 1] * y + pic[o + 2] * z + pic[o + 3]) * scale; };
    return to.set(at(0), at(1), at(2));
  }

  private top: readonly [number, number, number] | null = null;
  /** where the point of a hat would be, in their own space (m), at that moment of a clip */
  crown(clip: Clip, phase: number, scale: number, to: THREE.Vector3): THREE.Vector3 {
    const { position: p, aBone } = this.f.parts, { pic, wide, tall } = this.f;
    if (!this.top) { let end = 1; for (let v = 1; v < p.length; v += 3) if (p[v] > p[end]) end = v; this.top = [tall + 0.09, 0.01, aBone[end - 1]]; }
    const [y, z, bone] = this.top, row = START[clip] + Math.floor((phase - Math.floor(phase)) * CLIPS[clip].n), at = (k: number): number => { const o = (row * wide + bone * 3 + k) * 4; return (pic[o + 1] * y + pic[o + 2] * z + pic[o + 3]) * scale; };
    return to.set(at(0), at(1), at(2));
  }

  begin(): void { this.n = 0; }
  /** `phase`: rounds of the clip since it began. `shadow`: only that is drawn of them */
  add(x: number, y: number, z: number, facing: number, scale: number, clip: Clip, phase: number, dye: Dye, shadow = false): void {
    if (this.n >= this.most) return;
    const o = this.n++ * STRIDE, d = this.data, { n } = CLIPS[clip];
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = facing; d[o + 4] = START[clip] + Math.floor((phase - Math.floor(phase)) * n); d[o + 5] = scale; d[o + 6] = shadow ? 1 : 0;
    d.set(dye.coat, o + 8); d.set(dye.trim, o + 11); d.set(dye.legs, o + 14);
  }
  end(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * STRIDE); this.buf.needsUpdate = true; } }
  /** m in one round of a clip that goes somewhere */
  stride(c: Clip): number { return this.f.step[c] ?? 1; }
}

/** one shader for all of them: whose frames are read is asked for anew for every mesh drawn. `press`: nothing but where a point falls on the ground (crowd/sun-shade.ts) */
export function material(first: THREE.DataTexture, press?: (p: any) => any): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 }); m.name = 'crowd, figures';
  const at: any = attribute('iAt', 'vec4'), how: any = attribute('iHow', 'vec4'), bone: any = attribute('aBone', 'vec3'), dye: any = attribute('aDye', 'vec3'), row = int(how.x.add(0.5));
  const cell = (b: any, k: number): any => (textureLoad(first, ivec2(int(b.add(0.5)).mul(3).add(k), row)) as any).onObjectUpdate(({ object }: { object: THREE.Object3D }) => object.userData.pic ?? first);
  const r = (k: number): any => mix(cell(bone.y, k), cell(bone.x, k), bone.z), r0 = r(0), r1 = r(1), r2 = r(2), p = vec4(attribute('position', 'vec3'), 1), n: any = attribute('normal', 'vec3');
  const s = sin(at.w), c = cos(at.w), turn = (v: any): any => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s)));
  const set = (q: any, size: any): any => turn(vec3(r0.dot(q), r1.dot(q), r2.dot(q)).mul(size)).add(at.xyz);
  if (press) { const flat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false }); flat.positionNode = press(set(p, how.y)); return flat; }
  m.positionNode = set(p, how.y.mul(float(1).sub(how.z.mul(smoothstep(-0.01, 0.01, (cameraPosition as any).y.sub(mirrored))))));
  // (the camera of the shadow's own picture looks along the light)
  m.castShadowPositionNode = set(vec4(p.xyz.sub(n.mul(INSET)), 1), how.y).sub((cameraWorldMatrix as any).mul(vec4(0, 0, 1, 0)).xyz.mul(how.z.mul(BEHIND)));
  m.normalNode = transformNormalToView(normalize(turn(vec3(r0.xyz.dot(n), r1.xyz.dot(n), r2.xyz.dot(n))))).toVarying(); /* (the edge of light round them goes by this: without it, it went by the body before it was turned, and lay as a stripe down a back) */ (m as any).smoothNode = m.normalNode;
  const own = float(1).sub(dye.x).sub(dye.y).sub(dye.z).max(0);
  m.colorNode = (attribute('color', 'vec3') as any).mul(own).add((attribute('iCoat', 'vec3') as any).mul(dye.x)).add((attribute('iTrim', 'vec3') as any).mul(dye.y)).add((attribute('iLegs', 'vec3') as any).mul(dye.z)).toVarying();
  return givesWay(steady(m), 'figure');
}

/** what somebody does, as a clip */
export const clipOf = (o: { pace: number; job?: Job | null; nod?: boolean }): Clip => rides(o.job) ? o.job! : o.pace > 2.6 ? (o.job === 'parcel' ? 'parcel' : 'run') : o.pace > 0.25 ? (o.job === 'carry' ? 'carry' : 'walk') : o.nod ? 'nod' : o.job && o.job !== 'carry' && o.job !== 'parcel' ? o.job : 'idle';
