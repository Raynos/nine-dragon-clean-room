// Glass string (missions/m16-m20.md, M16): a kite stands over the roofs, and where it leans its string follows, across the boards and through whoever is there.
// It is seen only when the sun catches it; what one can see is the kite. The rules, and what is drawn of them.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';

/** s between two, s that the kite leans before, s that the string takes across; how far to either side it goes (m), and how near it finds somebody (m); how high over the boards it is still a string to him (m); what it takes of his health, of a hired man's, and s it holds him up */
export const STRING = { every: 5.5, leans: 1.3, over: 0.7, half: 7, near: 0.5, high: 1.9, costs: 0.05, cuts: 0.55, stops: 0.35 } as const;
export class Sweeps {
  /** s since the last one was over */ t: number; side: 1 | -1 = 1; private met = new Set<unknown>();
  /** `z`: it sweeps across there, along x; `deep`: half as long as its foot is along the roof (m) */
  constructor(readonly at: Vec, readonly deep: number, first = 0) { this.t = first; }
  /** how far the kite leans, 0 to 1 */ get lean(): number { return Math.max(0, Math.min(1, (this.t - STRING.every + STRING.leans + STRING.over) / STRING.leans)); }
  /** where the string is across the roof (m from the middle), or null while it hangs at the side */ get x(): number | null { const k = (this.t - STRING.every + STRING.over) / STRING.over; return k > 0 && k < 1 ? this.side * STRING.half * (1 - 2 * k) : null; }
  /** a tick; says whom it has met */
  tick(dt: number, who: readonly { id: unknown; pos: Vec; safe: boolean }[]): unknown[] {
    this.t += dt; const { x } = this, hit: unknown[] = []; if (x !== null) for (const w of who) if (!this.met.has(w.id) && !w.safe && Math.abs(w.pos.x - this.at.x - x) < STRING.near && Math.abs(w.pos.z - this.at.z) < this.deep && w.pos.y - this.at.y < STRING.high && w.pos.y > this.at.y - 1) { this.met.add(w.id); hit.push(w.id); }
    if (this.t >= STRING.every) { this.t = 0; this.side = this.side === 1 ? -1 : 1; this.met.clear(); } return hit;
  }
}

/** a red kite, and the string from it down to the boards */
export class KiteLine {
  readonly group = new THREE.Group(); private readonly kite: THREE.Mesh; private readonly line: THREE.Mesh; private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private t = 0;
  constructor() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.25, 0, 0.85, 0.25, 0.1, 0, -1.25, 0, -0.85, 0.25, 0.1, 0, 0.25, 0.22], 3)); g.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]); g.computeVertexNormals();
    this.kite = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xb8231a, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xa81c0c, emissiveIntensity: 0.9 })); this.kite.castShadow = true; this.kite.scale.setScalar(1.5); { const dark = new THREE.MeshBasicMaterial({ color: 0x2a0804 }), bone = (l: number, x: number, y: number, a: number): void => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, l, 5), dark); o.position.set(x, y, 0.24); o.rotation.z = a; this.kite.add(o); }; bone(2.4, 0, 0, 0); bone(1.7, 0, 0.25, Math.PI / 2); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.34 - i * 0.016, 0.13), this.kite.material); o.position.set(0.16 * Math.sin(i * 0.9), -1.42 - i * 0.24, 0.1 * Math.sin(i * 0.7)); o.rotation.z = 0.5 * Math.cos(i * 0.9); (o.material as THREE.Material).side = THREE.DoubleSide; this.kite.add(o); } }
    this.line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.1), transparent: true, opacity: 0.1, depthWrite: false })); this.line.frustumCulled = this.kite.frustumCulled = false; this.group.add(this.kite, this.line); this.group.name = 'the red kite';
  }
  /** its foot on the boards, how far it leans and to which side, how much of the sun is on the string (0 to 1) */
  draw(dt: number, foot: Vec, lean: number, shines: number): void {
    this.t += dt; const { a, b, kite, line, t } = this; a.set(foot.x, foot.y, foot.z); b.set(foot.x + lean * 6 + Math.sin(t * 0.7) * 0.8, foot.y + 13 + Math.sin(t * 1.1) * 0.5 - Math.abs(lean) * 2, foot.z - 3 + Math.cos(t * 0.6) * 0.6); kite.position.copy(b); kite.rotation.set(-0.5, Math.sin(t * 0.9) * 0.15, -lean * 0.8 + Math.sin(t * 2.3) * 0.08);
    line.position.copy(a); line.scale.set(1 + shines, a.distanceTo(b), 1 + shines); line.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); (line.material as THREE.MeshBasicMaterial).opacity = 0.08 + 0.85 * shines;
  }
}
const UP = new THREE.Vector3(0, 1, 0);

/** The one that goes to and fro over the last roof before the ridge, for Tao and for the men who are after him */
export class StringOver implements Extra {
  readonly rule: Sweeps; private readonly view = new KiteLine(); private was = false; onHit: ((who: Foe | null) => void) | null = null;
  constructor(private readonly game: Game, at: Vec, deep: number) { this.rule = new Sweeps(at, deep, STRING.every - STRING.leans - STRING.over - 2); game.scene.add(this.view.group); }
  tick(dt: number): void {
    const { fight, hero } = this.game, { fighter } = fight, all = fight.foes.filter((f) => f.alive && !f.yielded), met = this.rule.tick(dt, [{ id: null, pos: hero.pos, safe: hero.st === 'dodge' }, ...all.map((f) => ({ id: f, pos: f.pos, safe: false }))]), on = this.rule.lean > 0; if (on && !this.was) this.game.sound('rustle', { x: this.rule.at.x + this.rule.side * 5, y: this.rule.at.y + 8, z: this.rule.at.z }); this.was = on;
    for (const who of met) { const f = who as Foe | null; if (f) f.hit({ amount: f.maxHp * STRING.cuts, poise: 9, knock: 3, heavy: true, dx: -this.rule.side, dz: 0 }); else { fighter.hp = Math.max(1, fighter.hp - Math.ceil(fighter.maxHp * STRING.costs)); fighter.step(-this.rule.side * Math.PI / 2, 0.8, 0.2); } this.game.sound('sleeve_cut', f?.pos ?? hero.pos); this.onHit?.(f); }
  }
  draw(dt: number): void { const { at, x, side, lean } = this.rule; this.view.draw(dt, { x: at.x + (x ?? side * STRING.half), y: at.y, z: at.z }, side * lean, x === null ? 0.12 * lean : 1); }
  stop(): void { this.game.scene.remove(this.view.group); }
}
