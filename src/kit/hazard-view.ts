// How the floors and walls that hurt (src/kit/hazards.ts) look and sound. Each says it is coming twice over: a light and a
// sound, and either is enough. In a mission the art is the mission's; what has to stay is what each light and sound means.
//
//   live row     yellow lines; the bars buzz and climb, amber, then blue-white; a small red lamp at each end while it is live
//   steam        the pipe shakes and knocks three times, a wisp at the mouth; then it blows
//   hot plate    black, red, orange; it ticks as it warms, and his soles hiss and smoke
//   great wheel  a gold lamp at the gap blinks faster as the arm comes; the arm groans
//   glass string the kite leans first, with a rising whine; the string itself is a hair, and glints
//
// Cost: seven draws and as many for the shadows of what is solid, however many there are.
import * as THREE from 'three/webgpu';
import { smoothstep, uv } from 'three/tsl';
import type { Fight } from '../combat/fight';
import type { SfxId } from '../audio/types';
import type { Vec } from '../core/hook';
import { clamp, lerp, TAU } from '../core/rng';
import { Glass, Plate, Row, Steam, Wheel, type Cue, type Hazards, type Sort } from './hazards';
import { Sounds } from './sounds';

const UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
/** what each says, as sounds the game has (id, how loud, how high). Recorded ones can take their places here, and only here */
const HEARD: Readonly<Record<Sort, Partial<Record<Cue['what'], readonly (readonly [SfxId, number, number])[]>>>> = {
  row: { warn: [['lever', 0.7, 0.7]], on: [['drone_zap', 0.9, 0.6]], off: [['lever', 0.6, 0.5]], hit: [['thunder_crack', 1.1, 1.3]] },
  steam: { knock: [['hit_metal', 1.2, 0.5]], on: [['flame_burst', 1, 1.7], ['tell_smoke', 1.5, 0.8]] },
  plate: { smoke: [['tell_smoke', 1, 1.7]], hit: [['tell_smoke', 1.5, 1.3]] },
  wheel: { warn: [['door', 1.3, 0.5]], on: [['wind_rush', 1.4, 0.6]], hit: [['hit_metal', 1.3, 0.6]] },
  glass: { on: [['wind_rush', 0.8, 1.5]], hit: [['jian_hit', 0.7, 1.5]] },
};
/** a pool of one shape, filled anew each picture */
export class Many {
  readonly mesh: THREE.InstancedMesh;
  private n = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, readonly max: number, solid = false) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = solid;
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  begin(): void { this.n = 0; }
  add(m: THREE.Matrix4, c: THREE.Color): void { if (this.n < this.max) { this.mesh.setMatrixAt(this.n, m); this.mesh.setColorAt(this.n++, c); } }
  end(): void { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true; }
}
interface Puff { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; span: number; size: number; grey: number }

const BLACK = new THREE.Color(0.035, 0.035, 0.04), RED = new THREE.Color(0.32, 0.012, 0.006), ORANGE = new THREE.Color(1.15, 0.3, 0.02);
const COPPER = new THREE.Color(0.2, 0.13, 0.08), AMBER = new THREE.Color(0.95, 0.4, 0.04), LIVE = new THREE.Color(1.6, 2.1, 2.6), YELLOW = new THREE.Color(0.85, 0.6, 0.04);
const IRON = new THREE.Color(0.16, 0.15, 0.14), GOLD = new THREE.Color(1.5, 0.75, 0.1), LAMP = new THREE.Color(0.95, 0.015, 0.01), GLASS = new THREE.Color(1.5, 1.6, 1.7), KITE = new THREE.Color(0.7, 0.06, 0.05);

export class HazardView {
  private readonly solid = new Many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.6, metalness: 0.3 }), 260, true);
  /** what gives light of its own */
  private readonly bright = new Many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicNodeMaterial(), 320);
  private readonly puffs: Many;
  private readonly live: Puff[] = [];
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3(); private readonly d = new THREE.Vector3(); private readonly hot = new THREE.Color(); private readonly c = new THREE.Color();
  private t = 0; private hum = 0; private tick_ = 0; private blink = 0; private blinkT = 0; private whine = 0; private spill = 0;
  private readonly face = new THREE.Quaternion();
  constructor(private readonly all: Hazards, scene: THREE.Scene, private readonly fight: Fight, private readonly o: { damper?: Vec; turned?: () => number; /** a plate that is cold is the room's own iron, and only its heat is drawn, so bright (a dark room's lens is wide open: black came out as grey paint there) */ heat?: number } = {}) {
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), r = uv().sub(0.5).length();
    mat.opacityNode = smoothstep(0, 0.5, r).oneMinus().mul(0.085);
    this.puffs = new Many(new THREE.PlaneGeometry(1, 1), mat, 420);
    this.puffs.mesh.renderOrder = 5;
    scene.add(this.solid.mesh, this.bright.mesh, this.puffs.mesh);
    all.onCue(({ of, what, at }) => { for (const [id, volume, pitch] of HEARD[of.what][what] ?? []) Sounds.now?.play(id, { pos: at, volume, pitch }); });
  }
  /** a box, `long` by `high` by `wide`, its long side turned to `dir` (or by `yaw`) */
  private box(to: Many, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: THREE.Color, yaw = 0): void {
    to.add(this.m.compose(this.p.set(x, y, z), this.q.setFromAxisAngle(UP, yaw), this.s.set(sx, sy, sz)), c);
  }
  private beam(to: Many, a: Vec, b: Vec, thick: number, c: THREE.Color): void {
    this.d.set(b.x - a.x, b.y - a.y, b.z - a.z); const l = this.d.length(); if (l < 1e-3) return;
    to.add(this.m.compose(this.p.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), this.q.setFromUnitVectors(X, this.d.multiplyScalar(1 / l)), this.s.set(l, thick, thick)), c);
  }
  private puff(p: Vec, v: Vec, span: number, size: number, grey: number): void { if (this.live.length < 420) this.live.push({ ...p, vx: v.x, vy: v.y, vz: v.z, t: 0, span, size, grey }); }

  draw(dt: number, _feet: Vec, eye?: THREE.Camera): void {
    const { solid, bright, puffs, c } = this, sound = Sounds.now, j = () => Math.random() - 0.5;
    this.t += dt; this.hum -= dt; this.tick_ -= dt; this.blinkT -= dt; this.whine -= dt; this.spill -= dt;
    solid.begin(); bright.begin(); puffs.begin();
    const spill = this.spill <= 0; if (spill) this.spill = 0.03;
    for (const h of this.all.all) {
      if (h instanceof Row) {
        const { at, hx, hz, yaw } = h, sn = Math.sin(yaw), cs = Math.cos(yaw), on = h.state === 'on', w = (x: number, z: number): [number, number] => [at.x + x * cs + z * sn, at.z - x * sn + z * cs];
        for (const s of [-1, 1]) { const [x, z] = w(0, s * hz); this.box(solid, x, at.y + 0.006, z, hx * 2, 0.012, 0.09, YELLOW, yaw); }
        const shake = h.state === 'warn' ? 0.5 + 0.5 * Math.sin(this.t * lerp(18, 60, h.near)) : on ? 0.7 + 0.3 * Math.random() : 0;
        c.copy(COPPER).lerp(on ? LIVE : AMBER, on ? shake : h.lit * shake);
        for (const s of [-0.5, 0, 0.5]) { const [x, z] = w(0, s * hz); this.box(on || h.state === 'warn' ? bright : solid, x, at.y + 0.05, z, hx * 2 - 0.1, 0.035, 0.05, c, yaw); }
        // sparks run along it while it is live
        if (on) for (let i = 0; i < 5; i++) { const [x, z] = w(j() * hx * 1.9, j() * hz), [x2, z2] = [x + j() * 0.5, z + j() * 0.35]; this.beam(bright, { x, y: at.y + 0.06, z }, { x: x2, y: at.y + 0.1 + Math.random() * 0.14, z: z2 }, 0.012, LIVE); }
        for (const s of [-1, 1]) { const [x, z] = w(s * (hx - 0.12), hz + 0.12); this.box(solid, x, at.y + 0.5, z, 0.06, 1, 0.06, IRON, yaw); this.box(bright, x, at.y + 1.05, z, 0.1, 0.1, 0.1, c.copy(BLACK).lerp(h.state === 'warn' ? AMBER : LAMP, h.state === 'off' ? 0 : h.state === 'warn' ? shake : 1), yaw); }
        if (h.state !== 'off' && this.hum <= 0) sound?.play('neon_buzz', { pos: at, volume: 0.35 + 0.5 * h.near, pitch: on ? 1.5 : lerp(0.6, 1.5, h.near) });
      } else if (h instanceof Steam) {
        const { at, dir } = h, shake = h.state === 'warn' ? 0.02 : 0, x = at.x + j() * shake, y = at.y + j() * shake, z = at.z + j() * shake;
        this.beam(solid, { x: x - dir.x * 0.5, y: y - dir.y * 0.5, z: z - dir.z * 0.5 }, { x: x + dir.x * 0.1, y: y + dir.y * 0.1, z: z + dir.z * 0.1 }, 0.2, IRON);
        this.beam(bright, { x: x - dir.x * 0.06, y, z: z - dir.z * 0.06 }, { x: x + dir.x * 0.02, y, z: z + dir.z * 0.02 }, 0.25, c.copy(IRON).lerp(AMBER, h.lit));
        if (h.state === 'on' && spill) for (let i = 0; i < 9; i++) { const v = ((h.len - 0.7) / 0.5) * (0.7 + 0.5 * Math.random()), a = 0.2; this.puff({ x: at.x + dir.x * 0.1, y: at.y, z: at.z + dir.z * 0.1 }, { x: (dir.x + j() * a) * v, y: (dir.y + j() * a) * v + 0.2, z: (dir.z + j() * a) * v }, 0.35 + 0.35 * Math.random(), h.r * (0.6 + 0.8 * Math.random()), 0.75 + 0.25 * Math.random()); }
        else if (h.state === 'warn' && spill && Math.random() < 0.4) this.puff(at, { x: dir.x * 1.2 + j(), y: 0.6, z: dir.z * 1.2 + j() }, 0.7, 0.35, 0.8);
      } else if (h instanceof Plate) {
        const k = h.heat; c.copy(BLACK).lerp(RED, clamp(k * 2, 0, 1)); if (k > 0.5) c.lerp(ORANGE, (k - 0.5) * 2); if (this.o.heat) c.copy(BLACK).multiplyScalar(0.15).lerp(k > 0.5 ? this.hot.copy(RED).lerp(ORANGE, (k - 0.5) * 2) : RED, clamp(k * 2, 0, 1)).multiplyScalar(this.o.heat);
        if (!this.o.heat || k > 0.02) this.box(bright, h.at.x, h.at.y + 0.004, h.at.z, h.o.hx * 2, 0.012, h.o.hz * 2, c);
        if (h.state === 'warn' && this.tick_ <= 0) sound?.play('table_tap', { pos: h.at, volume: 0.25 + 0.2 * k, pitch: 0.7 + 0.5 * k });
        const soles = h.soles('tao');
        if (spill && soles > 0.5) { const p = this.fight.hero.pos; for (const s of [-0.12, 0.12]) this.puff({ x: p.x + s, y: p.y + 0.05, z: p.z + j() * 0.2 }, { x: j() * 0.4, y: 0.9, z: j() * 0.4 }, 0.8, 0.25 + 0.2 * soles, 0.25); }
      } else if (h instanceof Wheel) {
        const { hub } = h, { yaw, r, arms } = h.o, sn = Math.sin(yaw), cs = Math.cos(yaw);
        for (let i = 0; i < arms; i++) {
          const a = h.turn + (i * TAU) / arms, x = Math.cos(a), y = Math.sin(a), tip = { x: hub.x + x * r * cs, y: hub.y + y * r, z: hub.z - x * r * sn };
          this.beam(solid, { x: hub.x + x * cs, y: hub.y + y, z: hub.z - x * sn }, tip, h.arm * 2, IRON);
          const b = a + TAU / arms; this.beam(solid, tip, { x: hub.x + Math.cos(b) * r * cs, y: hub.y + Math.sin(b) * r, z: hub.z - Math.cos(b) * r * sn }, 0.3, IRON);
        }
        this.box(solid, hub.x, hub.y, hub.z, 1.6, 1.6, 1.2, IRON, yaw);
        // the grating it comes up through
        for (let i = -2; i <= 2; i++) { const d = i * 0.17; this.box(solid, h.at.x + d * sn, h.at.y + 0.006, h.at.z + d * cs, 2.8, 0.014, 0.07, BLACK, yaw); }
        // the lamp: slow, then quick, then steady gold while the arm is in the gap
        const gold = h.state === 'on' ? 1 : h.state === 'warn' ? (Math.sin(this.t * lerp(14, 40, h.near)) > 0 ? 1 : 0.1) : 0.04;
        for (const s of [-1, 1]) for (const e of [-1, 1]) { const lx = s * 1.3, lz = e * 0.95, x = h.at.x + lx * cs + lz * sn, z = h.at.z - lx * sn + lz * cs; this.box(solid, x, h.at.y + 0.45, z, 0.07, 0.9, 0.07, IRON, yaw); this.box(bright, x, h.at.y + 0.98, z, 0.15, 0.15, 0.15, c.copy(BLACK).lerp(GOLD, gold), yaw); }
        const lit = gold > 0.5 ? 1 : 0; if (h.state === 'warn' && lit !== this.blink && this.blinkT <= 0) { this.blinkT = 0.07; this.blink = lit; if (lit) sound?.play('ui_piece', { pos: h.at, volume: 0.6, pitch: 1 + 0.5 * h.near }); }
      } else if (h instanceof Glass) {
        const [a, b] = h.ends, up = 2.6, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, kite = { x: a.x + dx * up + h.lean * 1.6, y: a.y + dy * up + 5, z: a.z + dz * up }, far = { x: b.x + (kite.x - b.x), y: kite.y, z: kite.z };
        this.box(solid, h.o.a.x, h.o.a.y - 0.4, h.o.a.z, 0.12, 1.4, 0.12, IRON);
        // a hair of a line; the sun runs along it, more while it moves
        this.beam(bright, a, b, 0.012, c.copy(GLASS).multiplyScalar(0.28 + 0.3 * h.lit)); this.beam(bright, b, far, 0.01, c.copy(GLASS).multiplyScalar(0.2));
        const g = (this.t * (0.4 + 1.6 * h.lit)) % 1, g2 = Math.min(1, g + 0.05 + 0.06 * h.lit), at = (u: number): Vec => ({ x: a.x + dx * u, y: a.y + dy * u, z: a.z + dz * u }); this.beam(bright, at(g), at(g2), 0.03, GLASS);
        // the kite, over on the side its string will come from
        this.p.set(kite.x, kite.y, kite.z); this.q.setFromAxisAngle(X, -0.5); this.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 4 - h.lean * 0.9)); bright.add(this.m.compose(this.p, this.q, this.s.set(1.3, 1.3, 0.05)), KITE);
        if (h.state === 'warn' && this.whine <= 0) sound?.play('wind_rush', { pos: h.at, volume: 0.3 + 0.5 * h.near, pitch: 1.4 + 0.8 * h.near });
      }
    }
    if (this.hum <= 0) this.hum = 0.11; if (this.tick_ <= 0) this.tick_ = 0.4; if (this.whine <= 0) this.whine = 0.3;
    if (this.o.damper) { const { x, y, z } = this.o.damper, a = (this.o.turned?.() ?? 0) * TAU * 1.5; this.box(solid, x, y + 0.45, z, 0.12, 0.9, 0.12, IRON); for (let i = 0; i < 4; i++) { const k = a + (i * Math.PI) / 4; this.box(solid, x, y + 0.95, z, 0.9, 0.05, 0.05, IRON, k); } }
    if (eye) this.face.copy(eye.quaternion);
    for (let i = this.live.length - 1; i >= 0; i--) {
      const f = this.live[i]; f.t += dt; if (f.t > f.span) { this.live.splice(i, 1); continue; }
      const u = f.t / f.span, slow = Math.exp(-2.2 * dt); f.vx *= slow; f.vz *= slow; f.vy = f.vy * slow + 0.8 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      puffs.add(this.m.compose(this.p.set(f.x, f.y, f.z), this.face, this.s.setScalar(f.size * (0.4 + 1.6 * u))), c.setScalar(f.grey * 0.9));
    }
    solid.end(); bright.end(); puffs.end();
  }
}
