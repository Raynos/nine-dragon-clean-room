// Somebody who has no business in it throws something into a head's fight: a sack from the ring above, a knife from behind a door, a bolt through a letter box (story-v2/bosses-and-zone.md,
// "Camps"). Whoever has beaten his gang once is rid of him (story/crews.json). It says where it will be, and a step aside is enough. It takes little, and never the last of his health.
import * as THREE from 'three/webgpu';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { Foe } from '../foes/foe';
import type { Zone } from './open';

export const THROWN = { /** s before the first; between two; from the sign to the blow */ first: 7, every: 12, warns: 1.15, /** of a full health */ takes: 0.04, /** m round where it comes down; m to either side of a straight one's line; how far past him that goes on */ round: 0.95, beside: 0.5, past: 4, /** never so shortly before or after a blow of the head's own (s) */ apart: 0.45 } as const;
export interface Throws { /** where it comes from, when he stands there */ from(him: Vec): Vec; /** in a straight line, and not down from above */ straight?: boolean; on?: (e: { type: 'comes' | 'lands'; at: Vec; found: boolean }) => void }
export interface Flying { from: Vec; to: Vec; t: number }

export class Thrown {
  now: Flying | null = null; private wait: number = THROWN.first;
  constructor(private readonly fight: Fight, private readonly foe: Foe, readonly o: Throws) {}
  /** is he where it will be? */
  touches(p: Vec): boolean {
    const f = this.now; if (!f) return false; if (!this.o.straight) return Math.hypot(p.x - f.to.x, p.z - f.to.z) < THROWN.round && Math.abs(p.y - f.to.y) < 1;
    const dx = f.to.x - f.from.x, dz = f.to.z - f.from.z, l = Math.hypot(dx, dz) || 1, along = ((p.x - f.from.x) * dx + (p.z - f.from.z) * dz) / l, beside = Math.abs((p.x - f.from.x) * dz - (p.z - f.from.z) * dx) / l; return along > 0 && along < l && beside < THROWN.beside;
  }
  tick(dt: number): void {
    const { fight, foe, now } = this, { hero, fighter } = fight; if (!foe.alive || foe.yielded || !fighter.alive) { this.now = null; return; }
    if (!now) {
      const act = foe.act, left = act ? act.tell.strikeAt - fight.time : Infinity;
      if ((this.wait -= dt) > 0 || Math.abs(left - THROWN.warns) < THROWN.apart) return;
      const him = { ...fight.heroGround }, from = this.o.from(him), dx = him.x - from.x, dz = him.z - from.z, l = Math.hypot(dx, dz) || 1, k = this.o.straight ? (l + THROWN.past) / l : 1;
      this.now = { from, to: { x: from.x + dx * k, y: him.y, z: from.z + dz * k }, t: 0 }; this.o.on?.({ type: 'comes', at: from, found: false }); return;
    }
    if ((now.t += dt) < THROWN.warns) return; const { pos } = hero, share = Math.min(THROWN.takes, (fighter.hp - 2) / fighter.maxHp), straight = this.o.straight, found = share > 0 && this.touches(pos) && fighter.scathe('thrown', share, straight ? { x: now.to.x - now.from.x, y: 0, z: now.to.z - now.from.z } : { x: 0, y: 0, z: 0 }, straight ? 2 : 0, 'flinch');
    this.now = null; this.wait = THROWN.every; this.o.on?.({ type: 'lands', at: straight ? { ...pos } : now.to, found });
  }
}

/** m over the straight way at its highest */ const ARC = 1.6, /** s that what lies there stays */ LIES = 1.6, /** pictures until it is surely made ready */ MET = 120;
export class ThrownView {
  readonly group = new THREE.Group(); private readonly ring: THREE.Mesh; private readonly fill: THREE.Mesh; private readonly line: THREE.Mesh; private readonly thing: THREE.Mesh; private readonly of: THREE.Material[]; private was: Flying | null = null; private lies = 0; /** pictures it was drawn in with nothing thrown */ private idle = 0;
  constructor(private readonly it: Thrown) {
    const sign = (much: number): THREE.MeshBasicNodeMaterial => { const m = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(1.6 * much, 0.34 * much, 0.1 * much), transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }); return m; }, edge = sign(1), inner = sign(0.6), stuff = new THREE.MeshStandardNodeMaterial(it.o.straight ? { color: 0x8d8f92, metalness: 0.8, roughness: 0.35 } : { color: 0x8a7450, roughness: 0.95 }); inner.opacity = 0.32; this.of = [edge, inner, stuff];
    this.ring = new THREE.Mesh(new THREE.RingGeometry(THROWN.round - 0.07, THROWN.round, 40).rotateX(-Math.PI / 2), edge); this.fill = new THREE.Mesh(new THREE.CircleGeometry(THROWN.round, 40).rotateX(-Math.PI / 2), inner); this.line = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, 1), edge);
    this.thing = new THREE.Mesh(it.o.straight ? new THREE.CylinderGeometry(0.012, 0.016, 0.42, 6).rotateX(Math.PI / 2) : new THREE.SphereGeometry(0.24, 10, 8).scale(1, 0.78, 1.25), stuff); this.thing.castShadow = true;
    // (drawn from the start, and too small to see: so nothing has to be made ready in the middle of a fight. Once that is done it leaves the list until somebody throws)
    this.group.name = 'thrown'; this.group.add(this.ring, this.fill, this.line, this.thing); for (const m of this.group.children) { m.frustumCulled = false; m.scale.setScalar(1e-4); }
  }
  draw(dt: number): void {
    const { now, o: { straight } } = this.it, hides = (m: THREE.Object3D): void => { m.scale.setScalar(1e-4); };
    if (!now) { hides(this.ring); hides(this.fill); hides(this.line); if (this.was) { this.was = null; this.lies = straight ? 0 : LIES; } if ((this.lies -= dt) <= 0) { hides(this.thing); if (++this.idle > MET) this.group.visible = false; } return; }
    this.was = now; this.idle = 0; this.group.visible = true; const u = Math.min(1, now.t / THROWN.warns), { from, to } = now;
    if (straight) {
      const yaw = Math.atan2(to.x - from.x, to.z - from.z), l = Math.hypot(to.x - from.x, to.z - from.z), high = from.y; this.line.position.set((from.x + to.x) / 2, high, (from.z + to.z) / 2); this.line.rotation.y = yaw; this.line.scale.set(1 + 1.2 * u, 1 + 2 * u, l);
      // (it is loosed in the last tenth of a second, and stands in its door until then)
      const k = Math.max(0, (now.t - THROWN.warns + 0.1) / 0.1); this.thing.scale.setScalar(1); this.thing.rotation.set(0, yaw, 0); this.thing.position.set(from.x + (to.x - from.x) * k, high, from.z + (to.z - from.z) * k); return;
    }
    this.ring.position.set(to.x, to.y + 0.03, to.z); this.fill.position.set(to.x, to.y + 0.025, to.z); this.ring.scale.setScalar(1); this.fill.scale.setScalar(Math.max(0.02, u));
    this.thing.scale.setScalar(1); this.thing.rotation.set(now.t * 3, now.t * 2, 0); this.thing.position.set(from.x + (to.x - from.x) * u, from.y + (to.y + 0.2 - from.y) * u * u + ARC * 4 * u * (1 - u) * 0.5, from.z + (to.z - from.z) * u); if (u >= 1) this.thing.rotation.set(0, 1, 0);
  }
  end(): void { this.group.removeFromParent(); for (const m of [this.ring, this.fill, this.line, this.thing]) m.geometry.dispose(); for (const m of this.of) m.dispose(); }
}
/** His fight in the open city, with somebody throwing until that camp has been beaten once. Nobody throws while it is not about it */
export function throwsUntil(o: Zone, foe: Foe, camp: string, how: Throws): { tick(dt: number): void; draw(dt: number): void; end(): void } {
  if (o.visit.won.camps.includes(camp)) return { tick() {}, draw() {}, end() {} };
  const { game, fight } = o, it = new Thrown(fight, foe, { ...how, on: (e) => { if (e.type === 'comes') game.sound(how.straight ? 'tell_mark' : 'squeal', e.at); else game.sound(how.straight ? 'hit_wood' : 'land_heavy', e.at); how.on?.(e); } }), view = new ThrownView(it); game.scene.add(view.group);
  return { tick(dt) { if (foe.awake) it.tick(dt); }, draw(dt) { view.draw(dt); }, end() { view.end(); } };
}
