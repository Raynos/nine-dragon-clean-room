// A building that comes down as somebody's home: collapse.ts says which piece is where, this draws it in its paint, with all that hangs on it (homes.ts),
// and the dust, sparks and belongings of the fall in the evening's light. What stands, falls and lies is the sum's and the bodies'; nothing here changes it.
// Cost: one draw for the house, its things and its rubble together, one for the dust, one for the sparks, one for the heap.
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { abs, attribute, cameraPosition, dot, exp, float, floor, fract, hash, max, min, mix, normalGeometry, positionGeometry, positionWorld, smoothstep, step, vec2, vec3 } from '../look/tsl';
import { cameraWorldMatrix, instancedDynamicBufferAttribute, mx_noise_float, normalWorld, uniform, uv, varying, vec4 } from 'three/tsl';
import { surface, top, type Mound, type Step } from './mound';
import { shards } from './shards';
import type { Collapse, Loose, Part, Stood } from './collapse';
import { falling, houseColour, type Air } from '../look/towers/paint';
import { GLOW, PANE, PLAIN, TIN, type Hung, type Skin } from './red-door/homes';

type N = any;
const TICK = 1 / 60, NONE = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), at = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), r = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
interface Rides { l: Loose; was: THREE.Vector3; wasQ: THREE.Quaternion; now: THREE.Vector3; nowQ: THREE.Quaternion; /** what is drawn for it: a slot, and where it is in the body's axes */ drawn: { slot: number; x: number; y: number; z: number; q: THREE.Quaternion; hx: number; hy: number; hz: number }[]; done: boolean }
interface Flies { slot: number; at: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; h: Hung; age: number }
export interface Look { air: Air; /** what the air does to a colour on the way to the eye */ far: (c: N) => N; /** how much dust and how many sparks: 1 on a laptop */ much: number; /** the street's height at a place */ ground: (x: number, z: number) => number; /** the street's lamps: their height, and the middle of their row */ lamps: { x: number; y: number; z: number } }
/** what the lamps of the street throw on whatever stands or rolls there */
export const streetLight = (w: N, l: Look['lamps']): N => exp(w.y.sub(l.y).max(0).mul(-0.24)).mul(exp(vec2(w.x.sub(l.x), w.z.sub(l.z)).length().mul(-0.035))).mul(smoothstep(l.y - 26, l.y - 2, w.y));

export class Dressed {
  readonly group = new THREE.Group(); readonly dust: Dust; private readonly high: Dust; readonly sparks: Sparks;
  private readonly mesh: THREE.InstancedMesh; private readonly size: THREE.InstancedBufferAttribute; private readonly dye: THREE.InstancedBufferAttribute; private readonly from: THREE.InstancedBufferAttribute;
  private readonly free: number[] = []; private readonly rides = new Map<number, Rides>(); private readonly flies = new Set<Flies>(); private readonly by: number[][] = []; private readonly loose = new Uint8Array(1); private since = 0; private lit = false; private readonly gone: Uint8Array;
  constructor(readonly of: string, private readonly what: Stood, private readonly skins: readonly Skin[], private readonly hung: readonly Hung[], private readonly look: Look, collapse: Pick<Collapse, 'onBody' | 'onMove' | 'onClear' | 'onGone' | 'onMound'>, room = 5000) {
    const nb = what.blocks.length, most = nb + hung.length + room; this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2).deleteAttribute('uv'), undefined, most); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.gone = new Uint8Array(nb); void this.loose;
    const list = (): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }; this.size = list(); this.dye = list(); this.from = list(); const g = this.mesh.geometry; g.setAttribute('iSize', this.size); g.setAttribute('iDye', this.dye); g.setAttribute('iFrom', this.from); this.mesh.material = skin(look);
    for (let i = most; i-- > nb + hung.length;) { this.mesh.setMatrixAt(i, NONE); this.free.push(i); } for (let i = 0; i < nb; i++) this.by.push([]); hung.forEach((h, k) => this.by[h.on]!.push(k));
    what.blocks.forEach((b, i) => { const k = skins[i]!; if (!what.solid[i]) { this.mesh.setMatrixAt(i, NONE); return; } this.mesh.setMatrixAt(i, M.compose(at.set(b.x, b.y, b.z), q.copy(b.q as THREE.Quaternion), s.set(b.hx, b.hy, b.hz))); this.dress(i, b.hx, b.hy, b.hz, k.kind, k.hue, k.seed, b.x + b.z, b.y); });
    hung.forEach((h, k) => { const b = what.blocks[h.on]!; q.copy(b.q as THREE.Quaternion); this.hang(nb + k, h, at.set(b.x, b.y, b.z), q); this.dress(nb + k, h.hx, h.hy, h.hz, h.kind, h.hue, h.seed, 0, 0); });
    this.dust = new Dust(look, Math.round(640 * look.much)); this.high = new Dust(look, Math.round(300 * look.much)); this.sparks = new Sparks(look, Math.round(420 * look.much)); this.group.add(this.mesh, this.high.sprite, this.dust.sprite, this.sparks.mesh);
    collapse.onBody = (l, here) => { if (l.of === of) { if (here) this.come(l); else this.go(l); } }; collapse.onMove = (l) => { const b = this.rides.get(l.id); if (b) b.done = false; }; collapse.onClear = (l) => { if (l.of === of) this.cover(l); };
    collapse.onGone = (o, ids, blown) => { if (o === of) this.leave(ids, blown); }; collapse.onMound = (o, grown, m, way) => { if (o === of) this.heap(grown, m, way); };
  }
  private dress(i: number, hx: number, hy: number, hz: number, kind: number, hue: readonly number[], seed: number, along: number, up: number): void { this.size.setXYZW(i, hx, hy, hz, kind); this.dye.setXYZW(i, hue[0]!, hue[1]!, hue[2]!, seed); this.from.setXYZW(i, along, up, 0, 1); }
  /** the place of a thing on its block, which is at `a`, turned `b` */
  private hang(slot: number, h: Hung, a: THREE.Vector3, b: THREE.Quaternion): void { p.set(h.x, h.y, h.z).applyQuaternion(b).add(a); r.copy(b); if (h.lean) r.multiply(LEAN.setFromAxisAngle(X, h.lean)); this.mesh.setMatrixAt(slot, M.compose(p, r, s.set(h.hx, h.hy, h.hz))); }
  /** its lamps go out */
  private out(slot: number): void { if (this.from.getW(slot) === 0) return; this.from.setW(slot, 0); this.lit = true; }
  private leave(ids: readonly number[], blown: boolean): void {
    const nb = this.what.blocks.length; for (const i of ids) { this.gone[i] = 1; const b = this.what.blocks[i]!; if (!blown) continue; this.mesh.setMatrixAt(i, NONE); const out = p.set(b.x, b.y, b.z).clone(); this.dust.puff(b.x, b.y, b.z, Math.max(b.hx, b.hz) * 2.6, 4, 2, 0.95, 7); if (i % 2) this.sparks.burst(b.x, b.y, b.z, 9, 9);
      for (const k of this.by[i]!) this.fly(nb + k, this.hung[k]!, out, q.copy(b.q as THREE.Quaternion), 5); }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** it comes loose and falls by itself */
  private fly(slot: number, h: Hung, a: THREE.Vector3, b: THREE.Quaternion, push: number, v?: { x: number; y: number; z: number }): void {
    this.out(slot); if (h.kind === GLOW || (h.hx * h.hy * h.hz > 1.5 && h.kind === PANE)) { this.mesh.setMatrixAt(slot, NONE); return; } const f: Flies = { slot, h, age: 0, at: new THREE.Vector3(h.x, h.y, h.z).applyQuaternion(b).add(a), q: b.clone(), v: new THREE.Vector3((v?.x ?? 0) * 0.8 + (Math.random() - 0.5) * push, (v?.y ?? 0) * 0.6 + Math.random() * push * 0.35, (v?.z ?? 0) * 0.8 + (Math.random() - 0.5) * push), w: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(h.light ? 4 : 7) };
    // (away from the house, for it is torn off its front)
    const m = this.middle ??= this.centre(), dx = f.at.x - m.x, dz = f.at.z - m.z, l = Math.hypot(dx, dz) || 1; f.v.x += dx / l * push * 0.5; f.v.z += dz / l * push * 0.5; this.flies.add(f);
  }
  private middle?: { x: number; z: number };
  private centre(): { x: number; z: number } { let x = 0, z = 0, n = 0; this.what.blocks.forEach((b, i) => { if (this.what.solid[i]) { x += b.x; z += b.z; n++; } }); return { x: x / n, z: z / n }; }
  private come(l: Loose): void {
    const t = l.body.translation(), a = l.body.rotation(), now = new THREE.Vector3(t.x, t.y, t.z), nowQ = new THREE.Quaternion(a.x, a.y, a.z, a.w), nb = this.what.blocks.length, b: Rides = { l, now, nowQ, was: now.clone(), wasQ: nowQ.clone(), drawn: [], done: false }, v = l.body.linvel(), whole = l.stage === 'lump';
    for (const o of l.parts) {
      const w = this.what.blocks[o.of]!, k = this.skins[o.of]!, same = whole && Math.abs(o.hx - w.hx) + Math.abs(o.hy - w.hy) + Math.abs(o.hz - w.hz) < 0.02, turn = new THREE.Quaternion(o.q.x, o.q.y, o.q.z, o.q.w);
      if (same) { b.drawn.push({ slot: o.of, x: o.x, y: o.y, z: o.z, q: turn, hx: o.hx, hy: o.hy, hz: o.hz }); for (const n of this.by[o.of]!) { const h = this.hung[n]!; if (this.torn.has(n)) continue; p.set(h.x, h.y, h.z).applyQuaternion(turn); b.drawn.push({ slot: nb + n, x: o.x + p.x, y: o.y + p.y, z: o.z + p.z, q: h.lean ? turn.clone().multiply(LEAN.setFromAxisAngle(X, h.lean)) : turn, hx: h.hx, hy: h.hy, hz: h.hz }); } continue; }
      // broken: its own slot is empty from now on, its things come loose, and what is left is rubble
      this.mesh.setMatrixAt(o.of, NONE); at.copy(p.set(o.x, o.y, o.z).applyQuaternion(nowQ)).add(now); const place = at.clone(), way = nowQ.clone().multiply(turn); for (const n of this.by[o.of]!) if (!this.torn.has(n)) { this.torn.add(n); if (this.flies.size < 260) this.fly(nb + n, this.hung[n]!, place, way, 5, v); else this.mesh.setMatrixAt(nb + n, NONE); }
      for (const c of l.stage === 'heap' ? shards(o, l.id) : [o]) { const slot = this.free.pop(); if (slot === undefined) break; this.mesh.count = this.mesh.instanceMatrix.count; const raw = Math.min(c.hx, c.hy, c.hz) > 0.3 || slot % 3 === 0; this.dress(slot, c.hx, c.hy, c.hz, PLAIN, raw ? [0.36, 0.33, 0.29] : k.hue, k.seed, o.of * 3.7, slot % 13); this.lit = true; b.drawn.push({ slot, x: c.x, y: c.y, z: c.z, q: new THREE.Quaternion(c.q.x, c.q.y, c.q.z, c.q.w), hx: c.hx, hy: c.hy, hz: c.hz }); }
    }
    this.rides.set(l.id, b); if (l.landed) { const h = l.parts[0]!; this.dust.puff(t.x, t.y, t.z, Math.min(9, 3 + Math.max(h.hx, h.hz) * 1.6), 5, 1.4, 0.8, 8); if (Math.random() < 0.3) this.sparks.burst(t.x, t.y, t.z, 5, 6); } else if (l.parts.length > 3) this.trail(l, now);
  }
  private readonly torn = new Set<number>();
  /** dust that runs out of a lump as it leaves */
  private trail(l: Loose, now: THREE.Vector3): void { for (let i = 0; i < Math.min(3, l.parts.length / 5); i++) { const o = l.parts[Math.floor(Math.random() * l.parts.length)]!; this.dust.puff(now.x + o.x, now.y + o.y, now.z + o.z, 2.6, 2.5, -2, 0.75, 6); } }
  private go(l: Loose): void { const b = this.rides.get(l.id); if (!b) return; this.rides.delete(l.id); const nb = this.what.blocks.length + this.hung.length; for (const d of b.drawn) { this.mesh.setMatrixAt(d.slot, NONE); if (d.slot >= nb) this.free.push(d.slot); } this.mesh.instanceMatrix.needsUpdate = true; }
  private cover(l: Loose): void { const t = l.body.translation(); q.copy(l.body.rotation() as THREE.Quaternion); for (const v of [...l.parts].sort((a: Part, b: Part) => b.hx * b.hy * b.hz - a.hx * a.hy * a.hz).slice(0, 3)) { p.set(v.x, v.y, v.z).applyQuaternion(q); this.dust.puff(t.x + p.x, t.y + p.y, t.z + p.z, 2 * Math.max(v.hx, v.hz) + 1.5, 1.5, 0.5, 0.95, 7); } }
  /** these are gone before anybody looks, with all that hung on them */
  without(ids: readonly number[]): void { const nb = this.what.blocks.length; for (const i of ids) { this.gone[i] = 1; this.mesh.setMatrixAt(i, NONE); for (const k of this.by[i]!) { this.torn.add(k); this.mesh.setMatrixAt(nb + k, NONE); } } this.mesh.instanceMatrix.needsUpdate = true; }
  /** these give way next: dust runs out of the cracks, and their lamps flicker out */
  warn(ids: readonly number[]): void { const nb = this.what.blocks.length, n = Math.max(1, Math.floor(ids.length / 40)); ids.forEach((i, k) => { for (const h of this.by[i]!) if (Math.random() < 0.6) this.out(nb + h); if (k % n) return; const b = this.what.blocks[i]!; this.dust.puff(b.x, b.y - b.hy, b.z, 1.6, 3, -2.5, 0.6, 5); if (k % (3 * n) === 0) this.sparks.burst(b.x, b.y, b.z, 3, 4); }); }
  /** dust as high as the house once was, from `low` to `high` (m), over its whole ground: nobody counts floors in it */
  veil(low: number, high: number, n: number, secs: number): void { const b = this.what.blocks; for (let k = 0; k < n; k++) { const o = b[Math.floor(Math.random() * b.length)]!, y = low + (high - low) * ((k + Math.random()) / n); if (Math.abs(o.x - this.look.lamps.x) + Math.abs(o.z - this.look.lamps.z) > 44) continue; this.high.puff(o.x, y, o.z, 5 + Math.random() * 3.5, 1.5, -1.4, 0.85, secs); } }
  private mound?: THREE.Group;
  /** the heap that stays, and the way over it: it comes up out of the ground while the dust stands */
  private heap(grown: number, m: Mound, way: readonly Step[]): void {
    let g = this.mound; if (!g) {
      g = this.mound = new THREE.Group(); const { verts, idx } = surface(m), a = new THREE.BufferGeometry(); for (let i = 1; i < verts.length; i += 3) verts[i]! -= m.base; a.setAttribute('position', new THREE.BufferAttribute(verts, 3)); a.setIndex(new THREE.BufferAttribute(idx, 1)); a.computeVertexNormals(); const mat = new THREE.MeshBasicNodeMaterial({ fog: false }), w: N = positionWorld, grain: N = (mx_noise_float(w.mul(0.7)) as N).mul(0.3).add((mx_noise_float(w.mul(2.6)) as N).mul(0.35)).add(0.85);
      mat.colorNode = this.look.far(mix(vec3(0.3, 0.27, 0.24), vec3(0.36, 0.17, 0.12), smoothstep(0.1, 0.35, mx_noise_float(w.mul(0.45)) as N)).mul(grain).mul(falling(this.look.air, normalWorld as N, w.y))); const skinOf = new THREE.Mesh(a, mat); skinOf.frustumCulled = false; g.add(skinOf); this.group.add(g);
      // broken slabs, bricks and iron all over it, and the slabs of the way
      const x0 = m.x, z0 = m.z; for (let k = 0; k < 900 && this.free.length; k++) { const x = x0 + (Math.random() - 0.5) * 34, z = z0 + (Math.random() - 0.5) * 34, y = top(m, x, z); if (y === null || y === undefined || y < m.base + 0.2 || way.some((b) => Math.hypot(b.x - x, b.z - z) < 1.6 + Math.max(b.hx, b.hz) * 0.5)) continue; const slot = this.free.pop()!, big = Math.random() ** 3, bar = Math.random() < 0.16, hx = bar ? 0.6 + Math.random() : 0.15 + big * 1.1, hy = bar ? 0.025 : 0.07 + 0.1 * Math.random(), hz = bar ? 0.025 : 0.12 + big * 0.7; q.setFromEuler(new THREE.Euler((Math.random() - 0.5) * 1.1, Math.random() * 6, (Math.random() - 0.5) * 1.1)); this.risen.push({ slot, x, y: y - m.base, z, q: q.clone(), hx, hy, hz }); this.dress(slot, hx, hy, hz, bar ? TIN : PLAIN, bar ? [0.2, 0.1, 0.06] : k % 3 === 0 ? [0.4, 0.17, 0.12] : k % 7 === 0 ? [0.4, 0.5, 0.42] : [0.4, 0.37, 0.33], Math.random(), k, 0); }
      for (const b of way) { const slot = this.free.pop(); if (slot === undefined) break; this.risen.push({ slot, x: b.x, y: b.y - m.base, z: b.z, q: new THREE.Quaternion(b.q.x, b.q.y, b.q.z, b.q.w), hx: b.hx, hy: b.hy, hz: b.hz }); this.dress(slot, b.hx, b.hy, b.hz, PLAIN, [0.44, 0.41, 0.36], Math.random(), slot, 0); } this.lit = true;
    }
    const k = Math.max(0.001, grown); g.scale.y = k; g.position.y = m.base; for (const o of this.risen) this.mesh.setMatrixAt(o.slot, M.compose(at.set(o.x, m.base + o.y * k, o.z), o.q, s.set(o.hx, o.hy, o.hz))); this.mesh.instanceMatrix.needsUpdate = true; if (grown < 1 && Math.floor(grown * 60) % 4 === 0) { const b = way[Math.floor(grown * way.length * 0.999)] ?? m; this.dust.puff(b.x, m.base + grown * 6, b.z, 8, 4, 0.8, 0.6, 9); }
  }
  private readonly risen: { slot: number; x: number; y: number; z: number; q: THREE.Quaternion; hx: number; hy: number; hz: number }[] = [];
  /** after each tick of the physics */
  tick(): void { this.since = 0; for (const b of this.rides.values()) { if (b.done) continue; const t = b.l.body.translation(), a = b.l.body.rotation(); b.was.copy(b.now); b.wasQ.copy(b.nowQ); b.now.set(t.x, t.y, t.z); b.nowQ.set(a.x, a.y, a.z, a.w); } }
  frame(dt: number): void {
    this.since += dt; const k = Math.min(1, this.since / TICK); let moved = false;
    for (const b of this.rides.values()) { if (b.done) { if (!b.l.still) b.done = false; else continue; } moved = true; if (b.l.still && b.was.distanceToSquared(b.now) < 1e-6) b.done = true; at.lerpVectors(b.was, b.now, k); q.slerpQuaternions(b.wasQ, b.nowQ, k); for (const d of b.drawn) { p.set(d.x, d.y, d.z).applyQuaternion(q).add(at); this.mesh.setMatrixAt(d.slot, M.compose(p, r.copy(q).multiply(d.q), s.set(d.hx, d.hy, d.hz))); }
      // what falls fast tears dust out behind it
      if (!b.l.still && Math.random() < dt * 3 * this.look.much && b.l.vy < -6 && b.l.parts.length > 2) this.dust.puff(at.x, at.y + 1.5, at.z, 3, 3, b.l.vy * 0.25, 0.5, 6); }
    for (const f of this.flies) { f.age += dt; moved = true; const drag = Math.exp(-(f.h.light ? 2.2 : 0.12) * dt); f.v.y -= 9.81 * dt; f.v.multiplyScalar(drag); if (f.h.light) { f.v.x += Math.sin(f.age * 5 + f.slot) * 5 * dt; f.v.z += Math.cos(f.age * 4 + f.slot) * 5 * dt; } f.at.addScaledVector(f.v, dt); q.setFromEuler(EULER.set(f.w.x * dt, f.w.y * dt, f.w.z * dt)); f.q.premultiply(q).normalize(); let y = this.look.ground(f.at.x, f.at.z) + 0.1; if (y > this.look.lamps.y + 4) { const m = this.middle!, dx = this.look.lamps.x - m.x, dz = this.look.lamps.z - m.z, l = Math.hypot(dx, dz); f.at.x += dx / l * 9 * dt; f.at.z += dz / l * 9 * dt; f.v.x *= 0.9; f.v.z *= 0.9; y = this.look.lamps.y - 3; } if (f.at.y < y || f.age > 14) { if (!f.h.light && f.at.y < y) { this.dust.puff(f.at.x, y + 0.4, f.at.z, 1.3, 2, 0.6, 0.5, 4); if (f.h.kind === TIN && Math.random() < 0.5) this.sparks.burst(f.at.x, y + 0.2, f.at.z, 4, 5); } this.flies.delete(f); f.at.y = y; if (f.age > 14) { this.mesh.setMatrixAt(f.slot, NONE); continue; } } this.mesh.setMatrixAt(f.slot, M.compose(f.at, f.q, s.set(f.h.hx, f.h.hy, f.h.hz))); }
    if (moved) this.mesh.instanceMatrix.needsUpdate = true; if (this.lit) { this.size.needsUpdate = this.dye.needsUpdate = this.from.needsUpdate = true; this.lit = false; } this.dust.frame(dt); this.high.frame(dt); this.sparks.frame(dt);
  }
  dispose(): void { this.group.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); this.dust.dispose(); this.high.dispose(); this.sparks.dispose(); this.mound?.children.forEach((o) => { (o as THREE.Mesh).geometry.dispose(); ((o as THREE.Mesh).material as THREE.Material).dispose(); }); }
}
const LEAN = new THREE.Quaternion(), EULER = new THREE.Euler();

/** the towers' own paint (look/towers/paint.ts) on the pieces of a real house, and its windows: a pane with a room behind it, which goes dark when the house loses its power */
function skin(look: Look): THREE.MeshBasicNodeMaterial {
  const { air, far } = look, m = new THREE.MeshBasicNodeMaterial({ fog: false }), S: N = attribute('iSize', 'vec4'), D: N = attribute('iDye', 'vec4'), F: N = attribute('iFrom', 'vec4'), own: N = (positionGeometry as N).mul(S.xyz), flat: N = varying(normalGeometry as N), v: N = varying(vec4(own, S.w)), w: N = varying(vec4(F.xy, F.w, D.w)), hue: N = varying(D.xyz), half: N = varying(S.xyz), out: N = normalWorld, kind: N = v.w, seed: N = w.w, on: N = w.z;
  const place: N = vec3(v.x.add(w.x), v.y.add(w.y), v.z), wall: N = houseColour(air, { p: place, flat, out, y: (positionWorld as N).y, top: half.y.sub(v.y).add(2), seed, kind: kind.min(10.4), tint: hue, broad: float(0) });
  // the pane: a frame, posts and a top light; curtains; behind them a lamp, a wall in somebody's colour and now and then somebody
  const across: N = mix(v.x, v.z, step(0.5, abs(flat.x))), wide: N = mix(half.x, half.z, step(0.5, abs(flat.x))), die = (k: number): N => hash(floor(seed.mul(9173)).add(k)), a: N = die(1), b: N = die(2), c: N = die(3), d: N = die(4), posts: N = max(1, floor(wide.mul(2).div(0.72).add(0.5))), cell: N = across.div(wide.mul(2)).add(0.5).mul(posts), post: N = smoothstep(0.045, 0.03, abs(fract(cell).sub(0.5)).sub(0.5).abs().mul(wide.mul(2).div(posts))), bar: N = max(post, max(smoothstep(0.035, 0.022, abs(v.y.sub(half.y.mul(0.42)))), smoothstep(0.07, 0.05, half.y.sub(abs(v.y)))));
  const lampAt: N = vec2(across.sub(a.sub(0.5).mul(wide)), v.y.sub(half.y.mul(0.55))), lamp: N = exp(dot(lampAt, lampAt).mul(-1.1)), drawn: N = step(b, 0.55), cloth: N = drawn.mul(step(abs(across).negate().add(wide), wide.mul(c.mul(0.5).add(0.12)))), fold: N = across.mul(34).add(a.mul(9)).sin().mul(0.13).add(1), warm: N = mix(vec3(1, 0.5, 0.2), vec3(1, 0.76, 0.5), c), cold: N = vec3(0.6, 0.85, 1), tone: N = mix(mix(warm, cold, step(0.86, a)), vec3(1, 0.24, 0.16), step(0.955, a)), someone: N = step(0.8, d).mul(smoothstep(0.02, -0.02, max(abs(across.sub(c.sub(0.5).mul(wide))).sub(0.22), v.y.add(half.y.mul(0.1))))).add(step(0.8, d).mul(smoothstep(0.15, 0.13, vec2(across.sub(c.sub(0.5).mul(wide)), v.y.sub(half.y.mul(-0.1).add(0.16))).length()))).min(1);
  const lights: N = step(die(5), (air.lit as N).mul(1.25)).max(step(0.96, seed)).mul(on), room: N = tone.mul(lamp.mul(1.6).add(0.4)).mul(mix(vec3(1), hue.mul(0.9).mul(fold), cloth)).mul(someone.mul(0.85).oneMinus()).mul(d.mul(1.4).add(0.9)), day: N = falling(air, out, (positionWorld as N).y), dull: N = mix((air.sky as N).mul(0.16).mul(v.y.mul(0.3).add(1)), hue.mul(day).mul(0.45).mul(fold), cloth), pane: N = mix(mix(dull, room, lights), vec3(0.2, 0.17, 0.14).mul(day), bar), isPane: N = step(abs(kind.sub(PANE)), 0.4);
  // the edges of a block are chipped and dark, so that a wall reads as pieces once it moves
  const glow: N = step(abs(kind.sub(GLOW)), 0.4), lamps: N = vec3(1, 0.52, 0.24).mul(streetLight(positionWorld as N, look.lamps)).mul(flat.z.abs().mul(0.7).add(0.3)).mul(1.5).mul(hue.add(0.08)); m.colorNode = far(mix(wall.add(lamps.mul(glow.oneMinus())).mul(mix(float(1), on.mul(0.95).add(0.05), glow)), pane, isPane)); return m;
}

/** Dust that has a body: each puff is a ball of cloud with an edge of its own, lit by the last sun from one side and by the sky from above, warm where lamps still burn behind it. It rolls out over the street, slows, sinks and thins */
export class Dust {
  readonly sprite: THREE.Sprite; private readonly at: Float32Array; private readonly looks: Float32Array; private readonly go: Float32Array; private n = 0; private readonly lists: THREE.InstancedBufferAttribute[]; readonly glow = uniform(1);
  constructor(private readonly look: Look, private readonly most: number) {
    this.at = new Float32Array(most * 4); this.looks = new Float32Array(most * 4); this.go = new Float32Array(most * 4); const A = new THREE.InstancedBufferAttribute(this.at, 4), B = new THREE.InstancedBufferAttribute(this.looks, 4); this.lists = [A, B]; for (const a of this.lists) a.setUsage(THREE.DynamicDrawUsage);
    const P: N = instancedDynamicBufferAttribute(A, 'vec4'), L: N = varying(instancedDynamicBufferAttribute(B, 'vec4') as N), m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, fog: false }), d: N = (uv() as N).sub(0.5).mul(2), r2: N = dot(d, d), z: N = max(float(1).sub(r2), 0).sqrt(), { air } = look;
    // (its lumps are of one cloud: the noise is read at the puff's own place, so they don't turn with it)
    const lump: N = (mx_noise_float(vec3(d.mul(1.5), L.z.mul(40).add(L.y.mul(0.25)))) as N).mul(0.55).add((mx_noise_float(vec3(d.mul(3.7), L.z.mul(70).add(L.y.mul(0.5)))) as N).mul(0.35)), lump2: N = mx_noise_float(vec3(d.mul(2.2).add(17), L.z.mul(40).add(L.y.mul(0.25)))) as N, body: N = smoothstep(0.12, 1.05, z.add(lump.mul(0.8)).sub(L.y.mul(0.03))).pow(1.35);
    const cam: N = cameraWorldMatrix, n: N = cam.mul(vec4(vec3(d.x, d.y, z).add(vec3(lump.mul(1.5), lump2.mul(1.4), 0)).normalize(), 0)).xyz, facing: N = dot(n, air.way), sunny: N = smoothstep(-7, 7, (positionWorld as N).y.sub(air.rim)), eye: N = (positionWorld as N).sub(cameraPosition).normalize(), through: N = dot(eye, air.way).max(0).pow(4).mul(0.7), own: N = L.z.mul(0.7).add(0.55), sun: N = (air.sun as N).mul(smoothstep(-0.15, 1, facing).mul(0.62).add(through)).mul(sunny).mul(own).mul(vec3(0.86, 0.96, 1.25)), sky: N = mix((air.ground as N).mul(0.8), (air.sky as N).mul(1.25), n.y.mul(0.5).add(0.5)).mul(own.mul(0.4).add(0.6));
    m.positionNode = P.xyz; m.scaleNode = P.w; m.colorNode = look.far(vec3(0.42, 0.385, 0.34).mul(sun.add(sky)).mul(lump.mul(0.5).add(0.9)).add(vec3(1, 0.5, 0.2).mul(L.w).mul(this.glow)).add(vec3(1, 0.5, 0.22).mul(streetLight((positionWorld as N), look.lamps)).mul(0.34).mul(lump.mul(0.6).add(0.9)))); m.opacityNode = body.mul(L.x); this.sprite = new THREE.Sprite(m); this.sprite.count = most; this.sprite.frustumCulled = false; this.sprite.renderOrder = 5;
  }
  /** `wide` m across at first; it runs out `fast` to all sides and `up`; `thick` 0 to 1; gone after `secs` */
  puff(x: number, y: number, z: number, wide: number, fast: number, up: number, thick: number, secs: number, lit = 0): void { const o = 4 * (this.n = (this.n + 1) % this.most), dx = x - this.look.lamps.x, dz = z - this.look.lamps.z, low = y < this.look.lamps.y + 7, w = low ? Math.atan2(-dz, -dx) + (Math.random() - 0.5) * 2.6 : Math.random() * 6.283, f = fast * (0.4 + Math.random()) * (low ? 1.9 : 1); this.at.set([x, y, z, wide * 2], o); this.go.set([Math.cos(w) * f, up, Math.sin(w) * f, secs * (0.7 + 0.6 * Math.random())], o); this.looks.set([thick, 0, Math.random(), lit], o); this.full[o / 4] = thick; }
  private readonly full: number[] = [];
  frame(dt: number): void {
    const { at: a, looks: l, go: g } = this; let any = false; for (let i = 0; i < this.most; i++) { const o = 4 * i; if (l[o]! <= 0) continue; any = true; const slow = Math.exp(-1.1 * dt), left = (g[o + 3]! -= dt); l[o + 1]! += dt; const h0 = a[o + 1]! - this.look.ground(a[o]!, a[o + 2]!); for (let c = 0; c < 3; c++) { a[o + c]! += g[o + c]! * dt; g[o + c]! *= slow; } g[o + 1]! -= (h0 > a[o + 3]! * 0.3 ? 1.5 : 0.1) * dt; const y = this.look.ground(a[o]!, a[o + 2]!) + a[o + 3]! * 0.22; if (a[o + 1]! < y) { a[o + 1] = y; g[o + 1] = 0; g[o]! *= 1 + 0.75 * dt; g[o + 2]! *= 1 + 0.75 * dt; } a[o + 3]! += dt * 2.6 * slow; l[o] = left <= 0 ? 0 : this.full[i]! * Math.min(1, left / 3); l[o + 3]! *= Math.exp(-3 * dt); } this.sprite.visible = any; if (any) for (const v of this.lists) v.needsUpdate = true;
  }
  dispose(): void { (this.sprite.material as THREE.Material).dispose(); }
}

/** Torn wires and struck iron: short streaks that fall and go out */
export class Sparks {
  readonly mesh: THREE.InstancedMesh; private readonly p: THREE.Vector3[] = []; private readonly v: THREE.Vector3[] = []; private readonly life: Float32Array; private n = 0;
  constructor(look: Look, private readonly most: number) { const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = look.far(mix(vec3(9, 3.2, 0.7), vec3(7, 8, 11), step(0.8, hash((varying((positionWorld as N).x.mul(0) as N) as N).add(0.3))))); this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), m, most); this.life = new Float32Array(most); for (let i = 0; i < most; i++) { this.p.push(new THREE.Vector3()); this.v.push(new THREE.Vector3()); this.mesh.setMatrixAt(i, NONE); } this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; void min; }
  burst(x: number, y: number, z: number, n: number, fast: number): void { for (let i = 0; i < n; i++) { const k = (this.n = (this.n + 1) % this.most), w = Math.random() * 6.283, f = fast * (0.3 + Math.random()); this.p[k]!.set(x, y, z); this.v[k]!.set(Math.cos(w) * f, fast * (Math.random() - 0.1), Math.sin(w) * f); this.life[k] = 0.4 + Math.random() * 0.9; } }
  frame(dt: number): void { let any = false; for (let i = 0; i < this.most; i++) { if (this.life[i]! <= 0) continue; any = true; const v = this.v[i]!, a = this.p[i]!; this.life[i]! -= dt; v.y -= 9.81 * dt; a.addScaledVector(v, dt); if (this.life[i]! <= 0) this.mesh.setMatrixAt(i, NONE); else { q.setFromUnitVectors(X, at.copy(v).normalize()); this.mesh.setMatrixAt(i, M.compose(a, q, s.set(0.05 + v.length() * 0.025, 0.02, 0.02))); } } this.mesh.visible = any; if (any) this.mesh.instanceMatrix.needsUpdate = true; }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
