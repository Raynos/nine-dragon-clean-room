// The people too far off to be anybody: behind a window, along a bridge, on a balcony. Forty triangles each, all of them in one
// draw. Each is written once, where they are and what they do; the shader moves them by the clock, so they cost the
// processor nothing. They throw no shadow and nobody can meet one.
import * as THREE from 'three/webgpu';
import { abs, attribute, cos, float, fract, mix, normalize, sin, smoothstep, transformNormalToView, uniform, vec3 } from 'three/tsl';
import type { RGB } from '../town/clothes';
import { steady } from '../look/before';

/** `facing`: forward is (sin, cos). `span`: m they walk that way and back again; 0, they stand. `phase`: 0 to 1, where in that they are at noon */
export interface Shape { x: number; y: number; z: number; facing: number; span: number; pace: number; phase: number; size: number; coat: RGB; legs: RGB; /** how much of the day reaches them: 1 outside, less behind a window */ light: number }

/** m a stride takes one of them */
const STRIDE = 1.35;
interface Part { sides: number; turn: number; at: [number, number, number, number][]; /** which way it swings, and about what height */ swing: number; pivot: number; dye: number }
// (rings of x, y, width, depth from the bottom up; a ring without width is a point. An arm has two sides: it is flat, and seen from both)
const PARTS: readonly Part[] = [
  { sides: 4, turn: 0.5, dye: 0, swing: 0, pivot: 0, at: [[0, 0.74, 0.17, 0.13], [0, 1.43, 0.22, 0.12]] },                                    // 8: the coat
  { sides: 4, turn: 0.5, dye: 2, swing: 0, pivot: 0, at: [[0, 1.42, 0, 0], [0, 1.52, 0.085, 0.095], [0, 1.68, 0.1, 0.115], [0, 1.76, 0, 0]] },  // 16: the head
  { sides: 3, turn: 0, dye: 1, swing: 1, pivot: 0.85, at: [[0.09, 0.02, 0.05, 0.08], [0.09, 0.85, 0.09, 0.1]] },                              // 6 each: the legs
  { sides: 3, turn: 0, dye: 1, swing: -1, pivot: 0.85, at: [[-0.09, 0.02, 0.05, 0.08], [-0.09, 0.85, 0.09, 0.1]] },
  { sides: 1, turn: 0, dye: 0, swing: -0.8, pivot: 1.4, at: [[0.24, 0.8, 0, 0.045], [0.2, 1.42, 0, 0.06]] },                                  // 2 each: the arms
  { sides: 1, turn: 0, dye: 0, swing: 0.8, pivot: 1.4, at: [[-0.24, 0.8, 0, 0.045], [-0.2, 1.42, 0, 0.06]] },
];
/** x, y, z; and swing, pivot, dye */
export function shapeGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], how: number[] = [];
  for (const { sides, turn, at, swing, pivot, dye } of PARTS) for (let r = 0; r + 1 < at.length; r++) for (let k = 0; k < sides; k++) {
    const point = ([x, y, w, d]: readonly number[], n: number): number[] => { const a = ((n + turn) / sides) * Math.PI * 2; return [x + Math.sin(a) * w, y, Math.cos(a) * d]; };
    const from = (ring: readonly number[], n: number): number[] => (sides === 1 ? [ring[0], ring[1], n ? ring[3] : -ring[3]] : point(ring, k + n));
    const [a, b, c, d] = [from(at[r], 0), from(at[r], 1), from(at[r + 1], 1), from(at[r + 1], 0)], none = (ring: readonly number[]): boolean => !ring[3];
    for (const t of [...(none(at[r]) ? [] : [[a, b, c]]), ...(none(at[r + 1]) ? [] : [[a, c, d]])]) for (const v of t) { pos.push(...v); how.push(swing, pivot, dye); }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aHow', new THREE.Float32BufferAttribute(how, 3));
  g.computeVertexNormals();
  return g;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export class Shapes {
  readonly mesh: THREE.Mesh;
  private readonly time = uniform(0);
  constructor(all: readonly Shape[]) {
    const g = shapeGeometry() as THREE.InstancedBufferGeometry, one = (name: string, size: number, f: (s: Shape) => number[]): void => { g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(f)), size)); };
    one('iAt', 4, (s) => [s.x, s.y, s.z, s.facing]); one('iWalk', 4, (s) => [s.span, s.pace, s.phase, s.size]); one('iCoat', 4, (s) => [...s.coat, s.light]); one('iLegs', 3, (s) => s.legs);
    g.instanceCount = all.length;
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, side: THREE.DoubleSide }); m.name = 'crowd, shapes';
    const at: any = attribute('iAt', 'vec4'), walk: any = attribute('iWalk', 'vec4'), how: any = attribute('aHow', 'vec3'), p: any = attribute('position', 'vec3'), n: any = attribute('normal', 'vec3'), t: any = this.time;
    const walks: any = smoothstep(0, 0.1, walk.x), span = walk.x.max(0.1);
    // there and back: 0 to 1 is there, 1 to 2 is back; near either end they turn round
    const u = fract(t.mul(walk.y).div(span.mul(2)).add(walk.z)).mul(2), along = float(1).sub(abs(float(1).sub(u))).mul(span), back = smoothstep(float(1).sub(float(0.3).div(span)), float(1).add(float(0.3).div(span)), u);
    const stride = along.div(STRIDE).mul(Math.PI * 2), idle = sin(t.mul(0.7).add(walk.z.mul(40))), swing = mix(how.x.mul(smoothstep(1.2, 1.3, how.y)).mul(idle).mul(0.12), sin(stride).mul(how.x).mul(0.55), walks);
    const s0: any = sin(swing), c0: any = cos(swing), y: any = p.y.sub(how.y), limb: any = vec3(p.x, how.y.add(y.mul(c0)).sub(p.z.mul(s0)), p.z.mul(c0).add(y.mul(s0)));
    const a = at.w.add(back.mul(walks).mul(Math.PI)).add(idle.mul(float(1).sub(walks)).mul(0.25)), s = sin(a), c = cos(a);
    const turn = (v: any): any => (vec3 as any)(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))), way: any = vec3(sin(at.w), 0, cos(at.w));
    const up: any = (vec3 as any)(0, abs(sin(stride)).mul(0.03).mul(walks), 0);
    m.positionNode = turn(limb.mul(walk.w)).add(up).add(way.mul((along as any).mul(walks))).add(at.xyz);
    m.normalNode = transformNormalToView(normalize(turn(vec3(n.x, n.y.mul(c0).sub(n.z.mul(s0)), n.z.mul(c0).add(n.y.mul(s0)))))).toVarying();
    const coat: any = attribute('iCoat', 'vec4'), skin = vec3(0.42, 0.26, 0.18), dyed = mix(mix(coat.xyz, attribute('iLegs', 'vec3') as any, smoothstep(0.4, 0.6, how.z)), skin, smoothstep(1.4, 1.6, how.z));
    m.colorNode = mix(dyed, vec3(0.02, 0.016, 0.015), smoothstep(1.4, 1.6, how.z).mul(smoothstep(1.6, 1.64, p.y))).mul(coat.w).toVarying();
    this.mesh = new THREE.Mesh(g, steady(m));
    this.mesh.name = 'shapes'; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = all.length > 0;
  }
  get count(): number { return (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount; }
  frame(seconds: number): void { this.time.value = seconds; }
}
