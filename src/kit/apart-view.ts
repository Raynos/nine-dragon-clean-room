// What a building that comes apart looks and sounds like, in grey (src/kit/apart.ts). In a mission the art is the mission's; what has
// to stay is what each thing means:
//
//   dust pouring   it goes in two seconds, and a pale crack tears round its edge until it does
//   lamps          hang straight down, whatever the room does: they show which way is really down
//   orange light   the way on
//   three rings    somebody knocks, there
//
// Cost: seven draws and the shadows of three of them, however large the house is, and the people in it are the four draws of
// Crowd. Pieces and walls are placed anew only in a picture in which one of them has moved.
import * as THREE from 'three/webgpu';
import { smoothstep, uv } from 'three/tsl';
import type { Vec } from '../core/hook';
import { clamp, Rng } from '../core/rng';
import { APART, type Apart, type Piece, type Section } from './apart';
import type { Dress } from '../foes/plain/body';
import { DRESS } from '../foes/plain/dress';
import { Crowd, type One } from './crowd';
import { Many } from './hazard-view';
import { Sounds } from './sounds';

/** what a room of falling pieces shows besides the house itself */
export interface Shows {
  readonly apart: Apart;
  /** in a section's own frame, where each hangs from */ readonly lamps: readonly { section: string; at: Vec }[];
  /** every lamp is out */ readonly dark?: boolean;
  /** the way on; none: there is nothing to show */ readonly light: Vec | null;
  /** 0 to 1: dust so thick that he sees three metres */ readonly dusty: number;
  readonly taps: readonly { at: Vec; t: number }[]; readonly people: readonly One[];
  /** a table in the flat, at this x, while there is one */ readonly tableX?: number; readonly part?: string;
  /** a beam that comes down across the way: its middle, its half sizes and how it lies */ readonly beam?: { at: Vec; hx: number; hy: number; hz: number; lean: number } | null;
  /** a door that has jammed, in that section */ readonly jams?: readonly { section: string; at: Vec; open: boolean }[];
}
/** `bare`: floors, walls, loads, doors and the table are drawn by somebody else. `shards`: what a floor breaks into; plain concrete if nobody says */
export interface ApartLook { readonly bare?: boolean; readonly shards?: THREE.Color }
interface Shard { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; s: THREE.Vector3; t: number; span: number }
interface Puff { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; span: number; size: number }

const FLOOR = new THREE.Color(0.34, 0.32, 0.29), LAST = new THREE.Color(0.27, 0.26, 0.25), WALL = new THREE.Color(0.2, 0.21, 0.23), WOOD = new THREE.Color(0.2, 0.11, 0.05), CRACK = new THREE.Color(0.95, 0.86, 0.7);
const ORANGE = new THREE.Color(2.4, 0.85, 0.12), BULB = new THREE.Color(2.2, 1.7, 0.95), CORD = new THREE.Color(0.03, 0.03, 0.03), DOOR = new THREE.Color(0.12, 0.05, 0.03), KNOCK = new THREE.Color(1.5, 1.2, 0.6), DUST = new THREE.Color(0.62, 0.58, 0.5);
const CORD_LONG = 0.7, NO = new THREE.Quaternion();

const UP = new THREE.Vector3(0, 1, 0);
/** those who live in it: plain bodies there are (src/foes/plain/dress.ts), until the city's own people have theirs */
const plain = (id: string, tall: number, top: number): Dress => ({ ...DRESS[id], tall, top, gear: DRESS[id].gear.filter((g) => g.on === 'head' || g.s === 'cone'), grip: undefined });
/** an old lady, a man, a girl, another old lady, a young man, a boy: nobody here has anything in his hands */
export const RESIDENTS: readonly Dress[] = [plain('senior', 1.5, 0x6a4a5c), plain('docker', 1.72, 0x7d745c), plain('student', 1.34, 0xa8895a), plain('senior', 1.56, 0x3f5a5e), plain('student', 1.7, 0x8f9a94), plain('student', 1.18, 0x9a5b46)];

export class ApartView {
  private readonly solid: Many; private readonly loose: Many; private readonly bright: Many; private readonly rings: Many; private readonly puffs: Many;
  private readonly crowd = new Crowd(RESIDENTS);
  private readonly shards: Shard[] = []; private readonly dust: Puff[] = [];
  private readonly m = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly s = new THREE.Vector3(); private readonly e = new THREE.Euler(); private readonly c = new THREE.Color();
  private readonly q2 = new THREE.Quaternion(); private readonly q3 = new THREE.Quaternion(); private readonly rng = new Rng('apart-view'); private readonly sway: { x: number; z: number; vx: number; vz: number; at: Vec | null }[];
  private readonly fog: THREE.Fog; private readonly clear: [number, number]; private readonly glow: THREE.PointLight;
  private dirty = true; private jolt = 0; private spill = 0; private t = 0; private readonly tapped = new Set<object>();

  constructor(private readonly g: Shows, private readonly scene: THREE.Scene, private readonly o: ApartLook = {}) {
    const grey = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 }), cube = new THREE.BoxGeometry(1, 1, 1), soft = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    soft.opacityNode = smoothstep(0.5, 0.0, uv().sub(0.5).length()).mul(0.2);
    const n = g.apart.sections.reduce((k, x) => k + x.pieces.length + (x.spec.frame?.length ?? 0), 0);
    this.solid = new Many(cube, grey, n, true); this.loose = new Many(cube, grey, 420, true); this.bright = new Many(cube, new THREE.MeshBasicNodeMaterial(), 700);
    this.rings = new Many(new THREE.RingGeometry(0.9, 1, 36), new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }), 16);
    this.puffs = new Many(new THREE.PlaneGeometry(1, 1), soft, 420);
    this.glow = new THREE.PointLight(0xff8a2a, 14, 7, 1.6);
    scene.add(...(o.bare ? [] : [this.solid.mesh]), this.loose.mesh, this.bright.mesh, this.rings.mesh, this.puffs.mesh, this.crowd.group, this.glow);
    this.sway = g.lamps.map(() => ({ x: 0, z: 0, vx: 0, vz: 0, at: null }));
    if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(scene.background instanceof THREE.Color ? scene.background : 0x7a7f86, 60, 260);
    this.fog = scene.fog as THREE.Fog; this.clear = [this.fog.near, this.fog.far];
    g.apart.onHappened((h) => {
      const s = Sounds.now; this.dirty = true;
      if (h.type === 'dust') s?.play('step_wood', { pos: h.at, volume: 1.2, pitch: 0.4 });
      if (h.type === 'goes') { if (!h.piece.spec.sinks) this.breaks(h.piece); s?.play('boss_slam', { pos: h.at, volume: 0.5, pitch: 1.3 }); }
      if (h.type === 'lands') { for (let i = 0; i < 10; i++) this.cloud(h.at, h.piece.spec.box.hx, 1.6); s?.play('land_heavy', { pos: h.at, volume: 1.2, pitch: 0.6 }); this.jolt = Math.max(this.jolt, 0.35); }
      if (h.type === 'leans') { s?.play('boss_slam', { volume: 0.9, pitch: 0.5 }); this.jolt = 1; }
      if (h.type === 'settles') { s?.play('land_heavy', { volume: 1, pitch: 0.5 }); this.jolt = 0.6; }
      if (h.type === 'groans') { s?.play('lift', { volume: 0.9, pitch: 0.4 }); this.jolt = 0.25; }
      if (h.type === 'rumbles') { s?.play('boss_slam', { pos: h.at, volume: 0.75, pitch: 0.6 }); this.jolt = Math.max(this.jolt, 0.5); }
      if (h.type === 'thuds') s?.play('boss_slam', { pos: h.at, volume: 0.22, pitch: 0.4 });
      if (h.type === 'shears') { s?.play('block_fall', { volume: 1.2 }); this.jolt = 1; }
      if (h.type === 'slides') s?.play('cart', { pos: h.at, volume: 0.5, pitch: 0.8 });
      if (h.type === 'stops') s?.play('step_wood', { pos: h.at, volume: 1.1, pitch: 0.6 });
    });
  }
  private cloud(at: Vec, wide: number, up: number): void {
    const { rng } = this; if (this.dust.length > 400) this.dust.shift();
    this.dust.push({ x: at.x + rng.range(-wide, wide), y: at.y + rng.range(-0.1, 0.2), z: at.z + rng.range(-wide, wide), vx: rng.range(-0.7, 0.7), vy: rng.range(0.1, up), vz: rng.range(-0.7, 0.7), t: 0, span: rng.range(0.9, 1.7), size: rng.range(0.6, 1.3) });
  }
  /** a floor does not fall as one tile: it breaks into eight as it lets go */
  private breaks(p: Piece): void {
    const { hx, hy, hz } = p.spec.box, { rng } = this, r = p.of.rot;
    this.q.set(r.x, r.y, r.z, r.w);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
      const at = p.of.world({ x: p.at.x + hx * (i / 2 - 0.75), y: p.at.y, z: p.at.z + hz * (k - 0.5) });
      if (this.shards.length > 90) this.shards.shift();
      this.shards.push({ p: new THREE.Vector3(at.x, at.y, at.z), v: new THREE.Vector3(rng.range(-0.6, 0.6), rng.range(-1.2, 0), rng.range(-0.6, 0.6)), q: this.q.clone(), w: new THREE.Vector3(rng.range(-2.4, 2.4), rng.range(-1, 1), rng.range(-2.4, 2.4)),
        s: new THREE.Vector3((hx / 2) * rng.range(0.8, 0.98), hy * 2, hz * rng.range(0.8, 0.98)), t: 0, span: p.far === null ? APART.seen : Math.min(APART.seen, Math.sqrt((2 * p.far) / APART.falls)) });
    }
  }
  /** a crack in the section's own frame, about a piece's middle, from one place to another: `far` of it is there (0 to 1) */
  private tears(s: Section, at: Vec, y: number, x0: number, z0: number, x1: number, z1: number, far: number, seed: number, wide: number): void {
    if (far <= 0) return;
    const long = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.min(9, Math.round(long / 0.38))), nx = -(z1 - z0) / long, nz = (x1 - x0) / long, q = this.q3.set(s.rot.x, s.rot.y, s.rot.z, s.rot.w);
    const odd = (k: number): number => { const v = Math.sin(seed * 12.99 + k * 78.23) * 43758.55; return v - Math.floor(v); }, off = (k: number): number => (k === 0 || k === n ? 0 : odd(k) * Math.min(0.24, long * 0.12));
    let ax = x0, az = z0;
    for (let k = 1; k <= Math.min(n, Math.ceil(far * n)); k++) {
      const u = k / n, bx = x0 + (x1 - x0) * u + nx * off(k), bz = z0 + (z1 - z0) * u + nz * off(k), a = s.world({ x: at.x + (ax + bx) / 2, y, z: at.z + (az + bz) / 2 });
      this.put(this.bright, a.x, a.y, a.z, Math.hypot(bx - ax, bz - az) + wide * 0.5, 0.012, wide * (0.35 + 0.65 * odd(k + 20)), this.q2.setFromAxisAngle(UP, -Math.atan2(bz - az, bx - ax)).premultiply(q), this.c); ax = bx; az = bz;
    }
  }
  private put(to: Many, x: number, y: number, z: number, sx: number, sy: number, sz: number, q: THREE.Quaternion, c: THREE.Color): void { to.add(this.m.compose(this.p.set(x, y, z), q, this.s.set(sx, sy, sz)), c); }

  draw(dt: number, _feet: Vec, eye: THREE.Camera): void {
    const { g, q, e, c } = this, { apart } = g; this.t += dt;
    if (!this.o.bare && (apart.moving || this.dirty)) this.places();
    this.loose.begin(); this.bright.begin(); this.rings.begin(); this.puffs.begin();

    // what pours dust: a crack round its edge that gets whiter, and dust out of its underside
    this.spill += dt; const pours = this.spill > 0.05; if (pours) this.spill = 0;
    for (const s of apart.sections) {
      q.set(s.rot.x, s.rot.y, s.rot.z, s.rot.w);
      for (const p of s.pieces) if (p.state === 'dust') {
        const { hx, hy, hz } = p.spec.box, u = clamp(p.t / APART.dust, 0, 1), y = p.at.y + hy + 0.012, w = 0.035 + 0.055 * u; c.copy(CRACK).multiplyScalar(0.35 + 0.65 * u);
        // (it runs round, one side after another, as plaster tears: never straight. Then across it, from two corners, once it is half gone)
        const id = p.at.x * 7.3 + p.at.z * 3.1 + p.at.y;
        this.tears(s, p.at, y, -hx, -hz, hx, -hz, u * 5, id + 1, w); this.tears(s, p.at, y, hx, -hz, hx, hz, u * 5 - 1, id + 2, w); this.tears(s, p.at, y, hx, hz, -hx, hz, u * 5 - 2, id + 3, w); this.tears(s, p.at, y, -hx, hz, -hx, -hz, u * 5 - 3, id + 4, w);
        if (Math.min(hx, hz) > 0.6) { const over = (u - 0.35) / 0.5; this.tears(s, p.at, y, -hx, -hz, hx * 0.55, hz * 0.7, over, id + 5, w * 0.7); this.tears(s, p.at, y, hx, -hz * 0.6, -hx * 0.2, hz, over - 0.2, id + 6, w * 0.6); }
        // (dust stands up all round it, as high as his knee, so that he sees it over the shoulders of the others)
        if (pours) for (let i = 0; i < 2; i++) { const side = this.rng.chance(0.5), a = s.world({ x: p.at.x + (side ? this.rng.range(-hx, hx) : this.rng.chance(0.5) ? hx : -hx), y, z: p.at.z + (side ? (this.rng.chance(0.5) ? hz : -hz) : this.rng.range(-hz, hz)) }); this.cloud(a, 0.1, 0.1); this.dust[this.dust.length - 1].vy = 0.7 + 0.5 * u; }
        if (pours) for (let i = 0; i < 3; i++) { const a = s.world({ x: p.at.x + this.rng.range(-hx, hx), y: p.at.y - hy, z: p.at.z + this.rng.range(-hz, hz) }); this.cloud(a, 0.1, 0.1); this.dust[this.dust.length - 1].vy = -1.6 - u; }
        if (pours && this.rng.chance(0.5)) this.cloud(p.top, Math.min(hx, hz), 0.5);
      }
      if (!this.o.bare) for (const l of s.loads) {
        if (l.state === 'over' && l.t > 2.5) continue;
        const at = l.state === 'over' ? l.fell : s.world(l.mid); this.put(this.loose, at.x, at.y, at.z, 2 * l.spec.hx, 2 * l.spec.hy, 2 * l.spec.hz, q, WOOD);
      }
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const h = this.shards[i]; h.t += dt; if (h.t > h.span) { this.shards.splice(i, 1); continue; }
      h.v.y -= APART.falls * dt; h.p.addScaledVector(h.v, dt); this.e.set(h.w.x * dt, h.w.y * dt, h.w.z * dt); h.q.premultiply(q.setFromEuler(e));
      this.put(this.loose, h.p.x, h.p.y, h.p.z, h.s.x, h.s.y, h.s.z, h.q, this.o.shards ?? FLOOR);
    }

    this.hangs(dt); this.doors(); this.turned(eye);
    // the way on: a drone in the dust, with its own small light
    const to = g.light; this.glow.visible = !!to;
    if (to) { const y = to.y + 1.5 + 0.08 * Math.sin(this.t * 2.3); this.put(this.bright, to.x, y, to.z, 0.2, 0.09, 0.2, NO, ORANGE); this.glow.position.set(to.x, y - 0.1, to.z); }

    this.solid.mesh.visible = true; this.loose.end(); this.bright.end(); this.rings.end(); this.puffs.end();
    this.crowd.draw(g.people, dt);
    // so thick that he sees three metres
    const k = g.dusty; this.fog.near = this.clear[0] + (0.6 - this.clear[0]) * Math.min(1, k * 1.6); this.fog.far = this.clear[1] + (9.5 - this.clear[1]) * Math.min(1, k * 1.6) ** 0.35;
    // the house gives: the picture with it, and no more than a hand's width
    this.jolt = Math.max(0, this.jolt - dt * 0.9); const j = this.jolt ** 2 * 0.07 + (apart.sections.some((s) => s.moving) ? 0.012 : 0);
    if (j > 0) { eye.position.y += j * Math.sin(this.t * 47); eye.position.x += j * 0.6 * Math.sin(this.t * 39 + 1); eye.updateMatrixWorld(); }
  }
  private places(): void {
    const { solid, q } = this; solid.begin();
    for (const s of this.g.apart.sections) {
      if (s.lost) continue;
      q.set(s.rot.x, s.rot.y, s.rot.z, s.rot.w);
      for (const p of s.pieces) if (p.solid) { const a = s.world(p.at), b = p.spec.box; this.put(solid, a.x, a.y, a.z, 2 * b.hx - 0.03, 2 * b.hy, 2 * b.hz - 0.03, q, p.spec.keeps || p.spec.sinks ? FLOOR : LAST); }
      for (const b of s.spec.frame ?? []) { const a = s.world(b); this.put(solid, a.x, a.y, a.z, 2 * b.hx, 2 * b.hy, 2 * b.hz, q, WALL); }
    }
    solid.end(); this.dirty = false;
  }
  /** a lamp is a weight on a cord. Its hook goes with the ceiling, and it hangs straight again */
  private hangs(dt: number): void {
    const { g, q, e } = this;
    g.lamps.forEach((l, i) => {
      const sec = g.apart.section(l.section); if (sec.lost) return;
      const s = this.sway[i], at = sec.world(l.at), step = Math.min(dt, 1 / 30);
      if (s.at) { s.x -= (at.x - s.at.x) / CORD_LONG; s.z -= (at.z - s.at.z) / CORD_LONG; }
      s.at = at; s.vx += (-14 * s.x - 1.1 * s.vx) * step; s.vz += (-14 * s.z - 1.1 * s.vz) * step; s.x = clamp(s.x + s.vx * step, -0.9, 0.9); s.z = clamp(s.z + s.vz * step, -0.9, 0.9);
      q.setFromEuler(e.set(-s.z, 0, s.x)); const dx = Math.sin(s.x), dz = Math.sin(s.z), dy = -Math.cos(Math.hypot(s.x, s.z));
      this.put(this.bright, at.x + dx * CORD_LONG / 2, at.y + dy * CORD_LONG / 2, at.z + dz * CORD_LONG / 2, 0.02, CORD_LONG, 0.02, q, CORD);
      this.put(this.bright, at.x + dx * CORD_LONG, at.y + dy * CORD_LONG, at.z + dz * CORD_LONG, 0.16, 0.2, 0.16, q, g.dark ? CORD : BULB);
    });
  }
  private doors(): void {
    const { g, q } = this;
    if (g.beam) { const b = g.beam; this.put(this.loose, b.at.x, b.at.y, b.at.z, 2 * b.hx, 2 * b.hy, 2 * b.hz, q.setFromEuler(this.e.set(0, 0, b.lean)), WOOD); }
    if (this.o.bare) return;
    for (const j of g.jams ?? []) {
      // (on the wall, and on his side of it)
      const s = g.apart.section(j.section); q.set(s.rot.x, s.rot.y, s.rot.z, s.rot.w);
      { const a = s.world({ ...j.at, y: 1.05, z: j.at.z - Math.sign(j.at.z) * 0.03 }); this.put(this.loose, a.x, a.y, a.z, 1, 2.1, 0.06, q, j.open ? CORD : DOOR); } }
    if (g.tableX !== undefined && (g.part === 'fight' || g.part === 'table')) { const s = g.apart.section('flat'), a = s.world({ x: g.tableX, y: 0.72, z: 0 }); q.set(s.rot.x, s.rot.y, s.rot.z, s.rot.w); this.put(this.loose, a.x, a.y, a.z, 0.95, 0.06, 0.95, q, WOOD); const b = s.world({ x: g.tableX, y: 0.36, z: 0 }); this.put(this.loose, b.x, b.y, b.z, 0.14, 0.7, 0.14, q, WOOD); }
  }
  /** what turns its face to him: dust, and the rings of a knock */
  private turned(eye: THREE.Camera): void {
    const { g, q, c } = this; eye.getWorldQuaternion(q); const dt = Math.min(0.05, this.t - this.was); this.was = this.t;
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const d = this.dust[i]; if ((d.t += dt) > d.span) { this.dust.splice(i, 1); continue; }
      const slow = Math.exp(-0.9 * dt); d.vx *= slow; d.vy *= slow; d.vz *= slow; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      const u = d.t / d.span, size = d.size * (0.5 + 1.3 * u) * Math.min(1, (1 - u) * 3); this.put(this.puffs, d.x, d.y, d.z, size, size, 1, q, DUST);
    }
    for (const k of g.taps) {
      if (k.t < 0) continue;
      if (!this.tapped.has(k)) { this.tapped.add(k); Sounds.now?.play('table_tap', { pos: k.at, volume: 1.5, pitch: 0.7 }); }
      const u = clamp(k.t, 0, 1), r = 0.12 + 0.55 * u; this.put(this.rings, k.at.x, k.at.y, k.at.z, r, r, r, q, c.copy(KNOCK).multiplyScalar(1 - u));
    }
    void this.scene;
  }
  private was = 0;
}
