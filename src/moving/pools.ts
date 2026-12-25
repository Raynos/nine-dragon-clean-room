// The light that a barge's lamps throw on the walls it passes: soft cards before them, that multiply what is drawn there. So a wall keeps its own colour and stone, and only gets brighter, and what is black stays black. One draw.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { attribute, cameraPosition, length, positionGeometry, positionWorld, smoothstep, vec3 } from '../look/tsl';
import type { Mover } from './movers';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { varying } = TSL as unknown as Record<string, N>; /** at once */ const MOST = 16, /** m from the lens */ REACH = 130;
export class Pools {
  readonly mesh: THREE.Mesh; private readonly list = new Float32Array(MOST * 8); private readonly cards = new THREE.InstancedInterleavedBuffer(this.list, 8); private readonly geometry = new THREE.InstancedBufferGeometry(); private readonly barges: readonly Mover[];
  constructor(all: readonly Mover[]) {
    this.barges = all.filter((m) => m.name === 'barge'); const g = this.geometry; this.cards.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('starts', new THREE.InterleavedBufferAttribute(this.cards, 4, 0)); g.setAttribute('own', new THREE.InterleavedBufferAttribute(this.cards, 4, 4)); g.instanceCount = 0;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.name = 'light on the walls they pass'; const A: N = attribute('starts', 'vec4'), B: N = attribute('own', 'vec4'), q: N = positionGeometry;
    m.positionNode = A.xyz.add(vec3(B.y, 0, B.x.negate()).mul(q.x).mul(A.w.mul(1.35))).add(vec3(0, 1, 0).mul(q.y).mul(A.w)); const at: N = varying(q.xy), k: N = varying(B.z);
    // (none close to the lens, or he would fly through a bright sheet)
    m.colorNode = vec3(1, .8, .52).mul(smoothstep(1, .05, length(at)).pow(1.6)).mul(k).mul(smoothstep(3, 9, positionWorld.distance(cameraPosition)));
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'light on the walls'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false;
  }
  /** once a picture, after the solid things: `seen` says which of them are in it */
  draw(eye: THREE.Vector3, seen: (m: Mover) => boolean): void {
    let n = 0; for (const m of this.barges) { if (!seen(m)) continue; const p = m.was, d = Math.hypot(p[0]! - eye.x, p[1]! - eye.y, p[2]! - eye.z); if (d > REACH) continue; const cx = Math.cos(p[4]!), sx = Math.sin(p[4]!), size = p[3]!; for (const [e, far] of [[1, p[12]!], [-1, p[14]!]] as const) { if (!far || n >= MOST) continue; const x = cx * e, z = -sx * e, out = far - .45; this.list.set([p[0]! + x * out + sx * 1.5 * size, p[1]! + .6, p[2]! + z * out + cx * 1.5 * size, 2.2 + far * .55 + size, x, z, 9 * size / (1 + (far / 9) ** 2) * (1 - d / REACH), 0], n++ * 8); } }
    this.geometry.instanceCount = n; this.mesh.visible = n > 0; this.cards.needsUpdate = true;
  }
  dispose(): void { this.mesh.removeFromParent(); this.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
