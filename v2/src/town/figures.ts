// The people far off. Each is one of the street's real bodies made again with a tenth of the triangles (tailor.ts): the same
// limbs, coat and hat, a simple head, and the hero kit's own walk, run and work, worked out once into a small picture of bone
// positions. One draw a look, however many wear it; a figure costs its place, its moment in the walk and three colours.
import * as THREE from 'three/webgpu';
import { givesWay } from './clearing';
import { attribute, cos, float, int, ivec2, mix, normalize, sin, textureLoad, transformNormalToView, vec3, vec4 } from 'three/tsl';
import type { Dye } from './clothes';
import { rides, type Job } from './jobs';
import { CLIPS, FRAMES, START, type Clip, type Figure } from './clips';

const MOST = 48, STRIDE = 18;
let worn: THREE.Material | null = null;

/** Everybody far off who looks like this. */
export class Figures {
  readonly mesh: THREE.Mesh;
  private readonly data = new Float32Array(MOST * STRIDE);
  private readonly buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1);
  private readonly geo = new THREE.InstancedBufferGeometry();
  private n = 0;

  constructor(private readonly f: Figure) {
    const { geo, buf } = this, pic = new THREE.DataTexture(f.pic, f.wide, FRAMES, THREE.RGBAFormat, THREE.FloatType);
    pic.minFilter = pic.magFilter = THREE.NearestFilter; pic.needsUpdate = true;
    for (const [k, a] of Object.entries(f.parts)) geo.setAttribute(k, new THREE.BufferAttribute(a, 3));
    geo.setIndex(new THREE.BufferAttribute(f.index, 1));
    buf.setUsage(THREE.DynamicDrawUsage);
    for (const [name, size, at] of [['iAt', 4, 0], ['iHow', 4, 4], ['iCoat', 3, 8], ['iTrim', 3, 11], ['iLegs', 3, 14]] as const) geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, size, at));
    geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(geo, (worn ??= material(pic)));
    this.mesh.userData.pic = pic;
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'figures';
  }
  get tall(): number { return this.f.tall; }

  begin(): void { this.n = 0; }
  /** `phase`: rounds of the clip since it began */
  add(x: number, y: number, z: number, facing: number, scale: number, clip: Clip, phase: number, dye: Dye): void {
    if (this.n >= MOST) return;
    const o = this.n++ * STRIDE, d = this.data, { n } = CLIPS[clip];
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = facing; d[o + 4] = START[clip] + Math.floor((phase - Math.floor(phase)) * n); d[o + 5] = scale;
    d.set(dye.coat, o + 8); d.set(dye.trim, o + 11); d.set(dye.legs, o + 14);
  }
  end(): void { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * STRIDE); this.buf.needsUpdate = true; } }
  /** m in one round of a clip that goes somewhere */
  stride(c: Clip): number { return this.f.step[c] ?? 1; }
}

/** one shader for all of them: whose frames are read is asked for anew for every mesh drawn */
function material(first: THREE.DataTexture): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 });
  const at: any = attribute('iAt', 'vec4'), how: any = attribute('iHow', 'vec4'), bone: any = attribute('aBone', 'vec3'), dye: any = attribute('aDye', 'vec3'), row = int(how.x.add(0.5));
  const cell = (b: any, k: number): any => (textureLoad(first, ivec2(int(b.add(0.5)).mul(3).add(k), row)) as any).onObjectUpdate(({ object }: { object: THREE.Object3D }) => object.userData.pic ?? first);
  const r = (k: number): any => mix(cell(bone.y, k), cell(bone.x, k), bone.z), r0 = r(0), r1 = r(1), r2 = r(2), p = vec4(attribute('position', 'vec3'), 1), n: any = attribute('normal', 'vec3');
  const s = sin(at.w), c = cos(at.w), turn = (v: any): any => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s)));
  m.positionNode = turn(vec3(r0.dot(p), r1.dot(p), r2.dot(p)).mul(how.y)).add(at.xyz);
  m.normalNode = transformNormalToView(normalize(turn(vec3(r0.xyz.dot(n), r1.xyz.dot(n), r2.xyz.dot(n))))).toVarying();
  const own = float(1).sub(dye.x).sub(dye.y).sub(dye.z).max(0);
  m.colorNode = (attribute('color', 'vec3') as any).mul(own).add((attribute('iCoat', 'vec3') as any).mul(dye.x)).add((attribute('iTrim', 'vec3') as any).mul(dye.y)).add((attribute('iLegs', 'vec3') as any).mul(dye.z)).toVarying();
  return givesWay(m, 'figure');
}

/** what somebody does, as a clip */
export const clipOf = (o: { pace: number; job?: Job | null; nod?: boolean }): Clip => rides(o.job) ? o.job! : o.pace > 2.6 ? (o.job === 'parcel' ? 'parcel' : 'run') : o.pace > 0.25 ? (o.job === 'carry' ? 'carry' : 'walk') : o.nod ? 'nod' : o.job && o.job !== 'carry' && o.job !== 'parcel' ? o.job : 'idle';
