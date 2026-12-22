// Draws what stands block by block, what falls, and the dust. Plain grey, as the ground pages are: the look comes later.
// Cost: a draw for each building that was hit, one for all loose blocks and rubble together, one for the dust, and the first two once more for the shadow.
import * as THREE from 'three/webgpu';
import { color, float, fract, instanceIndex, instancedDynamicBufferAttribute, max, mix, sin, smoothstep, uv } from 'three/tsl';
import type { Collapse, Loose, Stood } from './collapse';
import { surface, type Mound, type Step } from './mound';
import { shards, type Shard } from './shards';

const PUFFS = 240, TICK = 1 / 60, at = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(), M = new THREE.Matrix4(), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
interface Shown { body: Loose; /** what is drawn for it */ parts: readonly Shard[]; slots: number[]; was: THREE.Vector3; wasQ: THREE.Quaternion; now: THREE.Vector3; nowQ: THREE.Quaternion; done: boolean }

export class Show {
  readonly group = new THREE.Group(); private readonly stands = new Map<string, THREE.InstancedMesh>(); private readonly box = new THREE.BoxGeometry(2, 2, 2); private readonly grey = plain();
  private readonly bits: THREE.InstancedMesh; private readonly free: number[] = []; /** what is drawn, and where */ readonly bodies = new Map<number, Shown>(); private since = 0;
  private readonly dust: THREE.Sprite; private readonly puff = { at: new Float32Array(PUFFS * 4), look: new Float32Array(PUFFS * 4), go: new Float32Array(PUFFS * 4), n: 0 }; private readonly sent: THREE.InstancedBufferAttribute[];
  /** `room`: how many loose blocks and pieces of rubble there may be to draw */
  constructor(private readonly collapse: Collapse, private readonly room = 6000) {
    this.bits = new THREE.InstancedMesh(this.box, this.grey, room); this.bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = room; i--;) { this.bits.setMatrixAt(i, NONE); this.free.push(i); } this.bits.count = 1;
    const a = new THREE.InstancedBufferAttribute(this.puff.at, 4), b = new THREE.InstancedBufferAttribute(this.puff.look, 4), pos = instancedDynamicBufferAttribute(a, 'vec4') as unknown as { xyz: never; w: never }, look = instancedDynamicBufferAttribute(b, 'vec4') as unknown as { x: ReturnType<typeof float> }; this.sent = [a, b];
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }), round = uv().sub(.5).length().mul(2); m.positionNode = pos.xyz; m.scaleNode = pos.w; m.colorNode = color(0xb3aa9b); m.opacityNode = smoothstep(1, .1, round).mul(look.x); this.dust = new THREE.Sprite(m); this.dust.count = PUFFS;
    for (const o of [this.bits, this.dust]) o.frustumCulled = false; this.bits.castShadow = this.bits.receiveShadow = true; this.group.add(this.bits, this.dust);
    collapse.onMound = (of, grown, m, way) => this.mound(of, grown, m, way);
    collapse.onBody = (l, here) => here ? this.come(l) : this.go(l);
    collapse.onMove = (l) => { const b = this.bodies.get(l.id); if (b) b.done = false; };
    collapse.onClear = (l) => this.cover(l);
    collapse.onGone = (of, ids, blown) => { const mesh = this.stands.get(of); if (!mesh) return; for (const i of ids) { mesh.setMatrixAt(i, NONE); if (blown) { const b = this.what.get(of)!.blocks[i]; this.cloud(b.x, b.y, b.z, Math.max(b.hx, b.hz) * 3, 2, .9); } } mesh.instanceMatrix.needsUpdate = true; };
  }
  private readonly mounds = new Map<string, THREE.Group>();
  /** The heap that stays, and the way over it: it comes up out of the ground while the dust stands, `grown` from 0 to 1 */
  private mound(of: string, grown: number, m: Mound, way: readonly Step[]): void {
    let g = this.mounds.get(of); if (!g) { g = new THREE.Group(); const { verts, idx } = surface(m), a = new THREE.BufferGeometry(); for (let i = 1; i < verts.length; i += 3) verts[i] -= m.base; a.setAttribute('position', new THREE.BufferAttribute(verts, 3)); a.setIndex(new THREE.BufferAttribute(idx, 1)); a.computeVertexNormals(); const heap = new THREE.Mesh(a, this.grey), steps = new THREE.InstancedMesh(this.box, this.grey, Math.max(1, way.length)); steps.count = way.length;
      way.forEach((b, i) => steps.setMatrixAt(i, M.compose(at.set(b.x, b.y - m.base, b.z), q.copy(b.q as THREE.Quaternion), s.set(b.hx, b.hy, b.hz)))); for (const o of [heap, steps]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); } this.mounds.set(of, g); this.group.add(g); }
    g.scale.y = Math.max(.001, grown); g.position.y = m.base; if (grown < 1 && Math.floor(grown * 60) % 3 === 0) { const b = way[Math.floor(grown * way.length * .999)] ?? m; this.cloud(b.x, m.base + grown * 6, b.z, 9, 1, .6); }
  }
  private readonly what = new Map<string, Stood>();
  /** this building is drawn here from now on */
  open(of: string, what: Stood): void {
    this.what.set(of, what); const m = new THREE.InstancedMesh(this.box, this.grey, what.blocks.length); what.blocks.forEach((b, i) => m.setMatrixAt(i, what.solid[i] ? M.compose(at.set(b.x, b.y, b.z), q.copy(b.q as THREE.Quaternion), s.set(b.hx, b.hy, b.hz)) : NONE)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.stands.set(of, m); this.group.add(m);
  }
  /** dust runs out of what gives way next */
  warn(of: string, ids: readonly number[]): void { const w = this.what.get(of); if (!w) return; const step = Math.max(1, Math.floor(ids.length / 24)); for (let k = 0; k < ids.length; k += step) { const b = w.blocks[ids[k]]; this.cloud(b.x + b.hx * (k % 2 ? 1 : -1), b.y - b.hy, b.z + b.hz * (k % 4 < 2 ? 1 : -1), 2.2, -1.5, .6); } }
  /** after each tick */
  tick(): void {
    this.since = 0; for (const b of this.bodies.values()) { if (b.done) continue; const t = b.body.body.translation(), a = b.body.body.rotation(); b.was.copy(b.now); b.wasQ.copy(b.nowQ); b.now.set(t.x, t.y, t.z); b.nowQ.set(a.x, a.y, a.z, a.w); }
  }
  frame(dt: number): void {
    this.since += dt; const k = Math.min(1, this.since / TICK); let moved = false;
    for (const b of this.bodies.values()) { if (b.done) { if (!b.body.still) b.done = false; else continue; } moved = true; if (b.body.still && b.was.distanceToSquared(b.now) < 1e-6) b.done = true; at.lerpVectors(b.was, b.now, k); q.slerpQuaternions(b.wasQ, b.nowQ, k); b.parts.forEach((v, i) => { if (b.slots[i] === undefined) return; p.set(v.x, v.y, v.z).applyQuaternion(q).add(at); r.copy(v.q as THREE.Quaternion).premultiply(q); this.bits.setMatrixAt(b.slots[i], M.compose(p, r, s.set(v.hx, v.hy, v.hz))); }); }
    if (moved || this.dirty) { this.bits.instanceMatrix.needsUpdate = true; this.dirty = false; }
    const { at: a, look, go } = this.puff; let any = false; for (let i = 0; i < PUFFS; i++) { const o = 4 * i; if (look[o] <= 0) continue; any = true; go[o + 3] -= dt; const slow = Math.exp(-1.6 * dt); for (let c = 0; c < 3; c++) { a[o + c] += go[o + c] * dt; go[o + c] *= slow; } a[o + 3] += dt * 1.6; look[o] = Math.max(0, look[o] - dt * look[o + 1]); if (go[o + 3] <= 0) look[o] = 0; } this.dust.visible = any; if (any) for (const v of this.sent) v.needsUpdate = true;
  }
  private dirty = false;
  private come(l: Loose): void {
    const t = l.body.translation(), a = l.body.rotation(), now = new THREE.Vector3(t.x, t.y, t.z), nowQ = new THREE.Quaternion(a.x, a.y, a.z, a.w), slots: number[] = [], parts = l.stage === 'heap' ? l.parts.flatMap((v) => shards(v, l.id)) : l.parts; for (let i = 0; i < parts.length && this.free.length; i++) slots.push(this.free.pop()!); this.bits.count = Math.max(this.bits.count, ...slots.map((v) => v + 1));
    this.bodies.set(l.id, { body: l, parts, slots, now, nowQ, was: now.clone(), wasQ: nowQ.clone(), done: false }); if (l.landed && l.stage === 'heap') { const h = l.parts[0]; this.cloud(t.x, t.y, t.z, Math.min(14, 4 + Math.max(h.hx, h.hz) * 2), 1.2, .8); }
  }
  private go(l: Loose): void { const b = this.bodies.get(l.id); if (!b) return; this.bodies.delete(l.id); for (const i of b.slots) { this.bits.setMatrixAt(i, NONE); this.free.push(i); } this.dirty = true; }
  /** dust along the whole of a piece, thick from the first picture on, so that nobody sees it slide away */
  private cover(l: Loose): void {
    const t = l.body.translation(), a = l.body.rotation(); r.set(a.x, a.y, a.z, a.w); const big = [...l.parts].sort((x, y) => y.hx * y.hy * y.hz - x.hx * x.hy * x.hz).slice(0, 3);
    for (const v of big) { const h = [v.hx, v.hy, v.hz], long = h.indexOf(Math.max(...h)), wide = [...h].sort((x, y) => y - x)[1], n = Math.min(4, Math.max(1, Math.round(h[long] / Math.max(1, wide)))); for (let i = 0; i < n; i++) { p.set(0, 0, 0).setComponent(long, h[long] * ((2 * i + 1) / n - 1)).applyQuaternion(v.q as THREE.Quaternion); p.x += v.x; p.y += v.y; p.z += v.z; p.applyQuaternion(r); this.cloud(t.x + p.x, t.y + p.y, t.z + p.z, 2 * Math.max(wide, h[long] / n) + 1.5, .6, .95); } }
  }
  /** a puff of dust, the oldest one makes way */
  private cloud(x: number, y: number, z: number, wide: number, up: number, thick: number): void { const { at: a, look, go } = this.puff, n = this.puff.n = (this.puff.n + 1) % PUFFS, o = 4 * n, w = n * 2.399; a.set([x, y, z, wide], o); go.set([Math.sin(w) * wide * .5, up, Math.cos(w) * wide * .5, 9], o); look.set([thick, thick / 9, 0, 0], o); }
}

/** grey, no two blocks quite the same, with an edge drawn round each face */
function plain(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: .9, metalness: 0 }), e = uv().sub(.5).abs().mul(2), edge = smoothstep(.95, .99, max(e.x, e.y)), own = fract(sin(float(instanceIndex).mul(12.9898)).mul(43758.5));
  m.colorNode = mix(mix(color(0x958d81), color(0xa8a093), own), color(0x5c574f), edge.mul(.7)); return m;
}
