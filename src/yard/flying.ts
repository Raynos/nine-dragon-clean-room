// What foes send through the air, drawn: hot shot from a gun with the flash at its muzzle, a slinger's bolts, a line with a hook, and somebody's bag.
// The rules of it are combat/shots.ts; this only shows them. Part of contact.ts, so every fight on every page has it.
import * as THREE from 'three/webgpu';
import { vec3 } from 'three/tsl';
import type { Vec } from '../core/hook';
import type { Fight } from '../combat/fight';
import type { Shot } from '../combat/shots';
import { layLuggage } from '../look/catalogue/luggage';
import { sends } from './sends';

export type Look = 'shot' | 'spark' | 'bolt' | 'line' | 'bag';
/** how a thing that flies looks, by the blow it is */
export function lookOf(s: Shot): Look {
  if (s.by === 'hero' || !s.tell) return 'bolt'; const { attack: a, foe } = s.tell;
  return a.id === 'bag' ? 'bag' : a.strike === 'pull' || a.sever || a.id === 'dart' ? 'line' : a.element === 'shock' ? 'spark' : (foe.kind.id as string) === 'slinger' ? 'bolt' : 'shot';
}
const MOST = 64, BAGS = 8, /** half its thickness (m) */ THICK: Readonly<Record<Exclude<Look, 'bag'>, number>> = { shot: 0.016, spark: 0.022, bolt: 0.014, line: 0.007 }, /** the longest streak (m), and how much of its way in a picture it shows (s) */ LONG = 1.1, SHOWS = 0.024, BOLT = 0.3, FLASH = 0.075, SIZE = 0.42;
const UP = new THREE.Vector3(0, 1, 0), G = 9.8;
interface Bag { at: THREE.Vector3; v: THREE.Vector3; turn: THREE.Quaternion; about: THREE.Vector3; spin: number; floor: number; shot: Shot | null; lies: boolean }

export class Flying {
  readonly group = new THREE.Group(); private readonly rods: Record<Exclude<Look, 'bag'>, THREE.InstancedMesh>; private readonly flash: THREE.InstancedMesh; private readonly fires: { at: Vec; d: Vec; t: number }[] = [];
  private readonly seen = new Set<Shot>(); private bags: THREE.InstancedMesh | null = null; private asked = false; private readonly all: Bag[] = [];
  private readonly m = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly s = new THREE.Vector3(); private readonly d = new THREE.Vector3();
  /** `lit`: a light for an instant, where a gun goes off */
  constructor(private readonly fight: Fight, private readonly lit: (at: Vec, k: number) => void = () => {}) {
    const rod = new THREE.CylinderGeometry(0.35, 1, 1, 6, 1), made = (m: THREE.Material): THREE.InstancedMesh => { const i = new THREE.InstancedMesh(rod, m, MOST); i.count = 0; i.frustumCulled = false; this.group.add(i); return i; };
    const hot = (r: number, g: number, b: number): THREE.MeshBasicNodeMaterial => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = vec3(r, g, b); return m; }, steel = new THREE.MeshStandardNodeMaterial({ color: 0x55585c, metalness: 0.8, roughness: 0.4 }), rope = new THREE.MeshStandardNodeMaterial({ color: 0x6b5a40, roughness: 1 });
    this.rods = { shot: made(hot(5, 2.3, 0.7)), spark: made(hot(1.2, 3, 5)), bolt: made(steel), line: made(rope) };
    this.flash = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), hot(7, 4, 1.6), 8); this.flash.count = 0; this.flash.frustumCulled = false; this.group.add(this.flash); this.group.name = 'flying';
  }
  private loads(): void {
    if (this.asked) return; this.asked = true;
    void layLuggage([{ name: 'satchel', at: [0, 0, 0] }]).then(({ mesh }) => {
      const g = mesh.geometry; g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3()), k = SIZE / Math.max(size.x, size.y, size.z); g.translate(-c.x, -c.y, -c.z); g.scale(k, k, k);
      const i = this.bags = new THREE.InstancedMesh(g, mesh.material, BAGS); i.count = 0; i.frustumCulled = false; i.castShadow = i.receiveShadow = true; this.group.add(i);
    }).catch((e: unknown) => { console.warn('no bags to throw:', e); });
  }
  private rod(look: Exclude<Look, 'bag'>, from: THREE.Vector3, to: THREE.Vector3): void {
    const mesh = this.rods[look]; if (mesh.count >= MOST) return; const l = this.d.subVectors(to, from).length(); if (l < 0.01) return;
    const t = THICK[look]; mesh.setMatrixAt(mesh.count++, this.m.compose(this.p.addVectors(from, to).multiplyScalar(0.5), this.q.setFromUnitVectors(UP, this.d.divideScalar(l)), this.s.set(t, l, t)));
  }
  private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3();
  update(dt: number): void {
    const { fight, seen, fires, a, b } = this, { live } = fight.shots;
    // (the bags are there before the first of them is thrown)
    if (!this.asked && fight.foes.some((f) => f.kind.attacks.some((k) => k.id === 'bag'))) this.loads();
    for (const r of Object.values(this.rods)) r.count = 0;
    for (const s of live) {
      const look = lookOf(s), fresh = !seen.has(s);
      if (fresh) { seen.add(s); const at = { x: s.p.x - s.d.x * s.went, y: s.p.y - s.d.y * s.went, z: s.p.z - s.d.z * s.went };
        if (look === 'bag') this.throws(s); else if ((look === 'shot' || look === 'spark') && !fires.some((f) => f.t < 0.02 && Math.hypot(f.at.x - at.x, f.at.z - at.z) < 0.3)) { fires.push({ at, d: { ...s.d }, t: 0 }); if (fires.length > 8) fires.shift(); this.lit(at, 2.2); } }
      if (look === 'bag') continue; b.set(s.p.x, s.p.y, s.p.z);
      if (look === 'line') { const by = s.by as Exclude<Shot['by'], 'hero'>; a.set(by.chest.x, by.chest.y, by.chest.z); } else a.copy(b).addScaledVector(this.d.set(s.d.x, s.d.y, s.d.z), -(look === 'bolt' ? BOLT : Math.max(0.06, Math.min(s.went, LONG, s.speed * SHOWS))));
      this.rod(look, a, b);
    }
    if (seen.size) for (const s of seen) if (!live.includes(s)) seen.delete(s);
    this.flash.count = 0; for (let i = fires.length - 1; i >= 0; i--) { const f = fires[i]; if (f.t >= FLASH) { fires.splice(i, 1); continue; } const k = 1 - f.t / FLASH, w = 0.05 + 0.07 * k, l = 0.1 + 0.26 * k; this.d.set(f.d.x, f.d.y, f.d.z); this.flash.setMatrixAt(this.flash.count++, this.m.compose(this.p.set(f.at.x, f.at.y, f.at.z).addScaledVector(this.d, l * 0.8), this.q.setFromUnitVectors(UP, this.d), this.s.set(w, l, w))); f.t += dt; }
    for (const r of [...Object.values(this.rods), this.flash]) sends(r.count, r.instanceMatrix);
    this.falls(dt);
  }
  private throws(s: Shot): void {
    const by = s.by as Exclude<Shot['by'], 'hero'>; if (this.all.length >= BAGS) this.all.shift();
    this.all.push({ at: new THREE.Vector3(s.p.x, s.p.y, s.p.z), v: new THREE.Vector3(), turn: new THREE.Quaternion(), about: new THREE.Vector3(s.d.z, 0.35, -s.d.x).normalize(), spin: 9, floor: by.pos.y, shot: s, lies: false });
  }
  /** a bag goes with its shot, over and over; then it drops where that ended, and stays there */
  private falls(dt: number): void {
    const { live } = this.fight.shots;
    for (const b of this.all) {
      if (b.lies) continue; const { shot: s } = b;
      if (s && live.includes(s)) b.at.set(s.p.x, s.p.y, s.p.z);
      else { if (s) { b.v.set(s.d.x, 0, s.d.z).multiplyScalar(1.4); b.shot = null; b.spin = 4; } b.v.y -= G * dt; b.at.addScaledVector(b.v, dt); if (b.at.y < b.floor + SIZE * 0.3) { b.at.y = b.floor + SIZE * 0.3; b.lies = true; b.turn.setFromAxisAngle(b.about.set(b.about.x, 0, b.about.z).normalize(), Math.PI / 2); continue; } }
      b.turn.premultiply(this.q.setFromAxisAngle(b.about, b.spin * dt));
    }
    const { bags } = this; if (!bags) return; bags.count = this.all.length; this.all.forEach((b, i) => bags.setMatrixAt(i, this.m.compose(b.at, b.turn, this.s.set(1, 1, 1)))); sends(bags.count, bags.instanceMatrix);
  }
}
