// What moves in the gate yard: a pump on its rollers every forty seconds, down the rails and in through the gate; Sung's third roller; and the leaf that comes
// down at one. They push whoever is in the way, and hide whoever is behind them. Rules first, then how it is drawn.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { LEAF, YARD } from './gate';

const DT = 1 / 60;
/** s from one pump to the next, and to the first; its pace (m/s); where it comes in and where it is gone; how fast the third roller goes (m/s); s the leaf takes; s she still looks the wrong way once he is out from behind something */
export const WORKS = { every: 40, first: 9, pace: 2, from: 28, to: -15, drum: 2.6, shuts: 12, late: 0.9 } as const;
export interface Rect { x0: number; x1: number; z0: number; z1: number }
/** does the straight line from a to b go through it? */
export function hides(r: Rect, a: Vec, b: Vec): boolean {
  let u = 0, v = 1; for (const [p, d, lo, hi] of [[a.x, b.x - a.x, r.x0, r.x1], [a.z, b.z - a.z, r.z0, r.z1]] as const) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } const s = (lo - p) / d, t = (hi - p) / d; u = Math.max(u, Math.min(s, t)); v = Math.min(v, Math.max(s, t)); } return u < v;
}
/** the rules: numbers alone, no scene */
export class Yard {
  /** where the pump's middle is; null: none here */ pump: number | null = null; next: number = WORKS.first; /** pumps come by themselves */ runs = true;
  /** the third roller, until its crew take it in */ drum: number | null = YARD.drum.z; rolls = false;
  /** 0 open, 1 shut */ shut = 0; falls = false; private seenAt = -9; private t = 0;
  get rects(): Rect[] { const { pump: p, drum: d } = YARD, all: Rect[] = []; if (this.pump !== null) all.push({ x0: -p.hx, x1: p.hx, z0: this.pump - p.hz, z1: this.pump + p.hz }); if (this.drum !== null) all.push({ x0: d.x - d.hx, x1: d.x + d.hx, z0: this.drum - d.r, z1: this.drum + d.r }); return all; }
  /** a pump comes up the yard now, or is near her already: she makes room for it */
  get comes(): boolean { return this.pump !== null && this.pump - YARD.pump.hz < 9 && this.pump + YARD.pump.hz > -0.5; }
  /** it sends one in now, its middle there */ sends(z: number = WORKS.from): void { this.pump = z; this.next = WORKS.every; }
  tick(him?: Vec, her?: Vec): void {
    this.t += DT; if (this.pump !== null) { this.pump -= WORKS.pace * DT; if (this.pump < WORKS.to) this.pump = null; } if (this.runs && (this.next -= DT) <= 0) this.sends();
    if (this.rolls && this.drum !== null && (this.drum -= WORKS.drum * DT) < -8) this.drum = null; if (this.falls) this.shut = Math.min(1, this.shut + DT / WORKS.shuts);
    if (him && her && this.rects.some((r) => hides(r, her, him))) this.seenAt = this.t;
  }
  /** she can't see him, or couldn't a moment ago */ get veiled(): boolean { return this.t - this.seenAt < WORKS.late; }
  /** how far somebody of that radius has to be moved to stand in none of them (m); null: nothing touches him */
  out(p: Vec, r = 0.42): { x: number; z: number } | null {
    const all = this.rects, inside = (q: Rect, x: number, z: number): boolean => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r, hit = all.filter((q) => inside(q, p.x, p.z)); if (!hit.length) return null;
    // (the shortest way out that doesn't lead into the other one)
    const e = 1e-3, ways = hit.flatMap((q) => [{ x: q.x0 - r - e - p.x, z: 0 }, { x: q.x1 + r + e - p.x, z: 0 }, { x: 0, z: q.z0 - r - e - p.z }, { x: 0, z: q.z1 + r + e - p.z }]).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    return ways.find((w) => !all.some((q) => inside(q, p.x + w.x, p.z + w.z))) ?? ways[0];
  }
  /** how high its lower edge hangs over the plates (m) */ get gap(): number { const k = this.shut; return (YARD.leaf.high + 0.1) * (1 - k) * (1 + 0.15 * k); }
}

const std = (color: number, roughness: number, metalness: number, transparent = false): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness, metalness, transparent });
/** one of the riverside's pumps, an old one: a green casing with ribs, its flywheel, the pipe it was cut from, a sledge, and the logs of iron it rolls on */
function pump(): { group: THREE.Group; logs: THREE.Object3D[]; /** how much of it is seen, 0 to 1 */ thin(k: number): void } {
  const g = new THREE.Group(), green = std(0x3c5148, 0.6, 0.4, true), dark = std(0x27282a, 0.6, 0.7, true), rust = std(0x5b3a28, 0.85, 0.3, true), wood = std(0x57412c, 0.85, 0, true), logs: THREE.Object3D[] = [];
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, to: THREE.Object3D = g): THREE.Mesh => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; }, drum = (r: number, l: number, n = 28): THREE.BufferGeometry => new THREE.CylinderGeometry(r, r, l, n).rotateX(Math.PI / 2);
  add(drum(0.98, 4.4), green, 0, 1.72, 0.3); for (let i = 0; i < 6; i++) add(drum(1.06, 0.1), green, 0, 1.72, -1.8 + i * 0.84); add(drum(0.62, 0.7), dark, 0, 1.72, -2.25); add(new THREE.SphereGeometry(0.98, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.45), green, 0, 1.72, 2.5);
  add(new THREE.TorusGeometry(1.02, 0.13, 10, 36), dark, 0, 1.72, -2.75); for (let i = 0; i < 3; i++) { const o = add(new THREE.BoxGeometry(0.12, 2, 0.1), dark, 0, 1.72, -2.75); o.rotation.z = (i * Math.PI) / 3; }
  add(new THREE.CylinderGeometry(0.4, 0.4, 0.75, 20), green, 0, 2.85, 1.1); add(new THREE.CylinderGeometry(0.52, 0.52, 0.09, 20), rust, 0, 3.2, 1.1); add(new THREE.CylinderGeometry(0.33, 0.33, 0.02, 20), std(0x050505, 1, 0, true), 0, 3.25, 1.1);
  for (const x of [-0.85, 0.85]) { add(new THREE.BoxGeometry(0.34, 0.34, 6.6), wood, x, 0.62, 0); for (const z of [-1.5, 0.3, 2]) add(new THREE.BoxGeometry(0.3, 0.6, 0.4), dark, x * 0.85, 0.98, z); add(new THREE.TorusGeometry(0.12, 0.03, 8, 14), rust, x, 0.62, -3.42); }
  for (let i = 0; i < 7; i++) logs.push(add(new THREE.CylinderGeometry(0.21, 0.21, 2.5, 14).rotateZ(Math.PI / 2), rust, 0, 0.23, -3 + i)); const mats = new Set<THREE.Material>(); g.traverse((o) => { if (o instanceof THREE.Mesh) mats.add(o.material as THREE.Material); }); return { group: g, logs, thin(k: number): void { for (const m of mats) m.opacity = k; } };
}
/** an iron drum as long as a man lies, with its seams and a hole in each end */
function drum(): THREE.Group {
  const g = new THREE.Group(), { r, hx } = YARD.drum, iron = std(0x54514c, 0.55, 0.7), dark = std(0x2a2826, 0.7, 0.6), add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0): void => { const o = new THREE.Mesh(geo.rotateZ(Math.PI / 2), m); o.position.x = x; o.castShadow = o.receiveShadow = true; g.add(o); };
  add(new THREE.CylinderGeometry(r, r, hx * 2, 36), iron); for (const x of [-hx + 0.08, -0.5, 0.5, hx - 0.08]) add(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.1, 36), dark, x); for (const x of [-hx, hx]) add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 16), dark, x); for (let i = 0; i < 8; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(hx * 1.9, 0.02, 0.09), dark); o.position.set(0, Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r); o.rotation.x = i * 0.785; g.add(o); } return g;
}
/** the yard as it is seen, for every beat that is played in it */
export class Works implements Extra {
  readonly yard = new Yard(); /** where she is, if it is her he hides from */ her: Vec | null = null; private readonly pump = pump(); private readonly roll = drum(); private readonly leaf: THREE.Object3D | undefined; private clank = 0; private seen = 1;
  constructor(private readonly game: Game) { this.leaf = game.scene.getObjectByName(LEAF); game.scene.add(this.pump.group, this.roll); }
  tick(): void {
    const { yard, game } = this, h = game.hero.pos; yard.tick(h, this.her ?? undefined); const by = h.y < YARD.pump.high ? yard.out(h) : null;
    // (it doesn't stop for him: it takes him along, or aside; and he keeps his pace, or he would stick to it)
    if (by) game.hero.carry({ x: h.x + by.x, y: h.y, z: h.z + by.z }, 0);
    if (yard.pump !== null && (this.clank -= DT) < 0) { this.clank = 0.5; game.sound('step_metal', { x: 0, y: 0.3, z: yard.pump }); }
  }
  draw(dt = DT): void {
    const { yard, pump: p, roll, leaf } = this; const c = this.game.camera.position; /* (never drawn from within: his lens may go where he can't) */ p.group.visible = yard.pump !== null && !(Math.abs(c.x) < YARD.pump.hx + 0.35 && Math.abs(c.z - yard.pump) < YARD.pump.hz + 0.4 && c.y < YARD.pump.high + 0.3); if (yard.pump !== null) { /* (between his lens and him it goes thin: he is always to be seen) */ const { hx, hz } = YARD.pump, z = yard.pump; this.seen += ((hides({ x0: -hx - 0.2, x1: hx + 0.2, z0: z - hz - 0.2, z1: z + hz + 0.2 }, c, this.game.hero.pos) && c.y < 4.5 ? 0.16 : 1) - this.seen) * Math.min(1, dt * 9); p.thin(this.seen); p.group.position.z = yard.pump; for (const l of p.logs) l.rotation.x = yard.pump / 0.21; }
    roll.visible = yard.drum !== null; if (yard.drum !== null) { roll.position.set(YARD.drum.x, YARD.drum.r + 0.03, yard.drum); roll.rotation.x = yard.drum / YARD.drum.r; } if (leaf) leaf.position.y = yard.gap;
  }
  stop(): void { this.game.scene.remove(this.pump.group, this.roll); }
}
