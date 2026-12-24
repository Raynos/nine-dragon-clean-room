// Spray and small flames for what stands about in a fight: many soft pieces in one draw that look at the lens, drawn out along their way. (The great fire of a torch or a tin is fire.ts's.)
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { attribute, cameraPosition, length, normalize, positionGeometry, smoothstep, vec3 } from '../look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const { cross, varying } = TSL as unknown as Record<string, N>;

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; span: number; size: number; grows: number }
/** many small soft pieces that look at the lens, drawn out along their way: spray, or flames */
export class Bits {
  readonly mesh: THREE.Mesh; private readonly all: Bit[] = []; private readonly g = new THREE.InstancedBufferGeometry(); private readonly at: THREE.InstancedBufferAttribute; private readonly way: THREE.InstancedBufferAttribute; private seed = 11;
  constructor(private readonly most: number, private readonly sort: 'water' | 'fire') {
    const { g } = this; g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
    const row = (name: string): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }; this.at = row('aAt'); this.way = row('aWay');
    const A: N = attribute('aAt', 'vec4'), W: N = attribute('aWay', 'vec4'), eye: N = normalize(cameraPosition.sub(A.xyz)), side: N = normalize(cross(W.xyz.add(0.0017), eye)), up: N = cross(eye, side), p: N = positionGeometry, life: N = varying(W.w), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    m.positionNode = A.xyz.add(side.mul(p.x).mul(A.w)).add(up.mul(p.y).mul(A.w.add(length(W.xyz).mul(sort === 'water' ? 0.045 : 0.09)))); const soft: N = smoothstep(1, 0.1, length(p.xy).mul(2)), left: N = life.oneMinus();
    if (sort === 'water') { (m as N).color = new THREE.Color(0.66, 0.78, 0.86); m.opacityNode = soft.mul(left).mul(0.62); }
    else { m.blending = THREE.AdditiveBlending; m.colorNode = vec3(3.2, 1.05, 0.2).mul(left.mul(0.7).add(0.3)); m.opacityNode = soft.mul(soft).mul(left); }
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.name = sort === 'water' ? 'spray' : 'small fire';
  }
  dice(a: number, b: number): number { this.seed = (this.seed * 16807) % 2147483647; return a + (b - a) * (this.seed / 2147483647); }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, span: number, size: number, grows = 1): void { if (this.all.length >= this.most) this.all.shift(); this.all.push({ x, y, z, vx, vy, vz, t: 0, span, size, grows }); }
  draw(dt: number, floor: number): void {
    const { all, at, way } = this, falls = this.sort === 'water' ? 9.8 : -1.6; let n = 0;
    for (let i = all.length - 1; i >= 0; i--) { const b = all[i]!; b.t += dt; if (b.t > b.span) { all.splice(i, 1); continue; } b.vy -= falls * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < floor + 0.03) { b.y = floor + 0.03; b.vy *= -0.18; b.vx *= 0.7; b.vz *= 0.7; } }
    for (const b of all) { const k = b.t / b.span; at.setXYZW(n, b.x, b.y, b.z, b.size * (1 + (b.grows - 1) * k)); way.setXYZW(n, b.vx, b.vy, b.vz, k); n++; } this.g.instanceCount = n; this.mesh.visible = n > 0; at.needsUpdate = way.needsUpdate = true;
  }
  end(): void { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
