// People a few dozen pixels tall and less: across a drop, on the ring over there, at the far end of a street. They are the same people as near by, in the same clothes and at the same
// spot of their way (view.ts hands them over here once they are small enough), but fifty-two triangles each, and all of them one draw however many there are. Unlike the shapes of
// a test street (shapes.ts), which walk by themselves for ever, each stands where the street has them this moment: so whoever comes nearer goes on from there as a figure, and then as a body.
import * as THREE from 'three/webgpu';
import { abs, attribute, cos, float, min, mix, normalize, sin, smoothstep, transformNormalToView, uniform, vec3, vec4 } from 'three/tsl';
import type { Dye, RGB } from '../town/clothes';
import { steady } from '../look/before';
import { shapeGeometry } from './shapes';

const STRIDE = 20;
/** m of ground in one round of their legs */
export const STEP = 1.35;
/** whoever stands moves their arms a little: so many rounds a second */ const IDLE = 0.11;
/** the height of the hip over the floor, and of what somebody sits on under it (m) */
const HIP = 0.85, UNDER = 0.1;
/** an umbrella over the head: how wide, from where to where (m) */
const BROLLY = { r: 0.52, low: 1.86, high: 2.12, sides: 6, aside: 0.1 } as const;

/** the forty triangles of a shape, and an umbrella; `aHow` as there: how much it swings, about what height, whose colour (0 coat, 1 legs, 2 head, 3 umbrella) */
export function speckGeometry(): THREE.InstancedBufferGeometry {
  const from = shapeGeometry(), pos = [...from.attributes.position.array], how = [...from.attributes.aHow.array], { r, low, high, sides, aside } = BROLLY;
  for (let k = 0; k < sides; k++) {
    const [a, b] = [k, k + 1].map((n) => { const t = (n / sides) * Math.PI * 2; return [Math.sin(t) * r + aside, low, Math.cos(t) * r] as const; });
    // (from above, and from below)
    for (const v of [a!, b!, [aside, high, 0], b!, a!, [aside, high - 0.02, 0]] as const) { pos.push(...v); how.push(0, 0, 3); }
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aHow', new THREE.Float32BufferAttribute(how, 3)); g.computeVertexNormals(); return g;
}
export interface Speck { x: number; y: number; z: number; facing: number; /** m/s */ pace: number; /** 0 to 1: how far into a step they begin */ beat: number; tall: number; /** the height of what they sit on (m); left out: they stand */ seat?: number | null; /** their hands are at something before them */ busy?: boolean; dye: Dye; /** an umbrella of that colour */ brolly?: RGB | null }

/* eslint-disable @typescript-eslint/no-explicit-any */
export class Specks {
  readonly mesh: THREE.Mesh; private readonly data: Float32Array; private readonly buf: THREE.InstancedInterleavedBuffer; private readonly geo = speckGeometry(); private n = 0;
  constructor(private readonly most: number) {
    this.data = new Float32Array(most * STRIDE); this.buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1); /* (not marked DynamicDrawUsage: three then sends all of it, empty seats too, again in each pass; `end` says what changed) */ const { geo, buf } = this;
    for (const [name, size, at] of [['iAt', 4, 0], ['iHow', 4, 4], ['iCoat', 4, 8], ['iLegs', 4, 12], ['iOwn', 4, 16]] as const) geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, size, at));
    geo.instanceCount = 0; const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, side: THREE.DoubleSide }); m.name = 'crowd, specks';
    // (between two times that they are given everybody goes on as they were going, or those who walk would jerk along)
    const v = (name: string): any => attribute(name, 'vec4'), put = v('iAt'), given = v('iHow'), { since } = this, on: any = (given.y as any).mul(since), walk: any = min(given.y.mul(4), 1);
    const at: any = vec4(put.x.add(sin(put.w).mul(on)), put.y, put.z.add(cos(put.w).mul(on)), put.w), way: any = vec4(given.x.add(mix(since.mul(IDLE), on.div(given.z.mul(STEP)), walk).mul(Math.PI * 2)), walk, given.z, given.w), coat = v('iCoat'), legs = v('iLegs'), own = v('iOwn'), how: any = attribute('aHow', 'vec3'), p: any = attribute('position', 'vec3'), n: any = attribute('normal', 'vec3');
    // way: how far through a round of their legs (rad), do they walk (in `iHow`: how fast, m/s), how tall, do they sit
    const arm: any = smoothstep(1.2, 1.3, how.y), leg: any = smoothstep(0.1, 0.2, abs(how.x)).mul(float(1).sub(arm)), sits: any = way.w;
    const swing: any = sin(way.x).mul(how.x).mul(0.55).mul(way.y).add(arm.mul(sin(way.x.mul(0.3)).mul(how.x).mul(0.1).sub(coat.w))).sub(leg.mul(sits).mul(1.35)), s0: any = sin(swing), c0: any = cos(swing);
    // (a leg that sits is bent at the knee: seen from afar, half as long)
    const y: any = p.y.sub(how.y).mul(mix(float(1), float(0.55), leg.mul(sits))), limb: any = vec3(p.x, how.y.add(y.mul(c0)).sub(p.z.mul(s0)), p.z.mul(c0).add(y.mul(s0)));
    const brolly: any = smoothstep(2.4, 2.6, how.z), shown: any = mix(limb, mix(vec3(0, 1.5, 0), p, legs.w), brolly), s = sin(at.w), c = cos(at.w), turn = (q: any): any => (vec3 as any)(q.x.mul(c).add(q.z.mul(s)), q.y, q.z.mul(c).sub(q.x.mul(s)));
    m.positionNode = turn(shown.mul(way.z)).add((vec3 as any)(0, abs(sin(way.x)).mul(0.03).mul(way.y), 0)).add(at.xyz); m.normalNode = transformNormalToView(normalize(turn(vec3(n.x, n.y.mul(c0).sub(n.z.mul(s0)), n.z.mul(c0).add(n.y.mul(s0)))))).toVarying();
    const skin = vec3(0.42, 0.26, 0.18), dyed = mix(mix(coat.xyz, legs.xyz, smoothstep(0.4, 0.6, how.z)), skin, smoothstep(1.4, 1.6, how.z)), hair = mix(dyed, vec3(0.02, 0.016, 0.015), smoothstep(1.4, 1.6, how.z).mul(smoothstep(1.6, 1.64, p.y)));
    m.colorNode = mix(hair, own.xyz, brolly).toVarying();
    this.mesh = new THREE.Mesh(geo, steady(m)); this.mesh.name = 'specks'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.receiveShadow = true;
  }
  get count(): number { return this.n; }
  /** the first so many stay as they are until they are given again; and from which one on they are new in this picture */ private kept = 0; private fresh = 0;
  /** s: when they were given last, and how long ago that is. All of them stand in the list as they were then */ private when = 0; private readonly since = uniform(0);
  begin(seconds: number): void { this.n = this.kept = this.fresh = 0; this.when = seconds; this.since.value = 0; }
  /** all who were added since `begin` stay in the pictures that begin with `again` */ keeps(): void { this.kept = this.n; }
  again(seconds: number): void { this.n = this.fresh = this.kept; this.since.value = seconds - this.when; }
  add({ x, y, z, facing, pace, beat, tall, seat, busy, dye, brolly }: Speck, seconds: number): void {
    if (this.n >= this.most) return; const d = this.data, o = this.n++ * STRIDE, walks = pace > 0.25, sits = seat !== undefined && seat !== null, back = walks ? pace * (seconds - this.when) : 0;
    d[o] = x - Math.sin(facing) * back; d[o + 1] = sits ? y + (seat - (HIP - UNDER)) * tall : y; d[o + 2] = z - Math.cos(facing) * back; d[o + 3] = facing;
    // (kept small: the graphics chip counts a sine of a large number badly)
    d[o + 4] = (((walks ? (this.when * pace) / (STEP * tall) : this.when * IDLE) + beat) % 10) * Math.PI * 2; d[o + 5] = walks ? pace : 0; d[o + 6] = tall; d[o + 7] = sits ? 1 : 0;
    d.set(dye.coat, o + 8); d[o + 11] = busy ? 1 : 0; d.set(dye.legs, o + 12); d[o + 15] = brolly ? 1 : 0; if (brolly) d.set(brolly, o + 16);
  }
  end(): void {
    const { buf, n } = this; let { fresh } = this; this.geo.instanceCount = n; this.mesh.visible = n > 0; if (fresh === n) return;
    // (three takes the ranges away once it has sent them. Any that are left were never sent, since nothing was drawn: then all of it goes)
    if (buf.updateRanges.length) { buf.clearUpdateRanges(); fresh = 0; } buf.addUpdateRange(fresh * STRIDE, (n - fresh) * STRIDE); buf.needsUpdate = true;
  }
  stop(): void { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
