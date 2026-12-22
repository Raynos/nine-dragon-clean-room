// What is seen of a boss (combat/boss.ts): the lens of his entrance, his turns and his end; the ring and the column of each
// steam jet; the glass of his visor and the feathers of his cape; his name, and the bar with a notch for each part of him.
import * as THREE from 'three/webgpu';
import { attribute, float, smoothstep, uv } from 'three/tsl';
import { FOV_TALL, FOV_WIDE, type SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import { clamp, lerp, TAU } from '../core/rng';
import { JET, TIMES, type Boss, type BossCue } from './boss';
import type { Fight } from './fight';

/** what the scene is seen through: the play camera (actors/camera.ts) as it is, or a cutscene's (scene/player.ts) */
export interface Lens { eye: Vec; look: { yaw: number; pitch: number }; roll: number; fov: number; heroShown: boolean }

/** puffs in a column, and how long one takes to the top (s); bits that fly */
const PUFFS = 16, CLIMB = 0.95, BITS = 56;
const STEAM = 0xf2efe8, RING = 0xffd9a0, GLASS = 0x6ff2ff, FEATHER = 0x14171c;

const CSS = `
#boss { position: fixed; inset: 0; pointer-events: none; z-index: 30; color: #f6f2e8; font-family: system-ui, sans-serif; }
#boss .bar { position: absolute; top: calc(var(--safe-top, 0px) + 14px); left: 50%; width: 360px; transform: translateX(-50%); opacity: 0; transition: opacity .3s; }
#boss .bar.on { opacity: 1; }
#boss .bar b { display: block; font-size: 15px; font-weight: 650; letter-spacing: .02em; text-align: center; text-shadow: 0 1px 3px #000c; margin-bottom: 5px; }
#boss .track { position: relative; height: 12px; background: #0b0d10e6; border: 1px solid #b08d4f; box-shadow: 0 2px 8px #0008; }
#boss .track i { position: absolute; inset: 1px auto 1px 1px; background: linear-gradient(#e2432f, #a81f12); }
#boss .track i.late { background: #f3d9a4; }
#boss .track u { position: absolute; top: -3px; bottom: -3px; width: 2px; background: #e9dfc9; }
#boss .strain { height: 4px; margin-top: 3px; background: #0b0d10c0; }
#boss .strain i { display: block; height: 100%; background: #ffc23a; transform-origin: 0 50%; }
#boss .name { position: absolute; left: 50%; bottom: 17%; transform: translateX(-50%); text-align: center; opacity: 0; white-space: nowrap; text-shadow: 0 2px 14px #000d, 0 0 2px #000; }
#boss .name.on { opacity: 1; transition: opacity .18s; }
#boss .name strong { display: block; font-size: clamp(40px, 8vw, 92px); line-height: 1; font-weight: 800; letter-spacing: -.01em; }
#boss .name span { display: inline-block; margin-top: 12px; padding: 5px 12px; background: #a81f12; font-size: clamp(14px, 1.5vw, 19px); font-weight: 600; }
.boss-shot #touch, .boss-shot #arena, .boss-shot #game, .boss-shot #pick .corner, .boss-shot #tag { opacity: 0 !important; transition: opacity .12s; }
@media (max-width: 760px) and (orientation: portrait), (max-height: 480px) {
  body.touch #boss .bar { left: calc(var(--safe-left, 0px) + 12px); top: calc(var(--safe-top, 0px) + 92px); width: 274px; transform: none; }
  body.touch #boss .bar b { text-align: left; font-size: 14px; }
}
@media (max-height: 480px) { body.touch #boss .bar { top: calc(var(--safe-top, 0px) + 14px); left: 50%; transform: translateX(-50%); } }
`;

interface Bit { p: THREE.Vector3; v: THREE.Vector3; spin: THREE.Vector3; a: THREE.Euler; left: number; secs: number; size: number; hex: number; light: boolean }

export class BossView {
  private readonly boss: Boss;
  private readonly root = document.createElement('div');
  private readonly bar: HTMLElement; private readonly fill: HTMLElement; private readonly late: HTMLElement; private readonly strain: HTMLElement; private readonly track: HTMLElement; private readonly name: HTMLElement;
  private readonly steam: THREE.InstancedMesh; private readonly alpha: THREE.InstancedBufferAttribute;
  private readonly bits: THREE.InstancedMesh; private readonly flying: Bit[] = [];
  private readonly rings: { rim: THREE.Mesh; fill: THREE.Mesh }[] = [];
  private t = 0;
  private lag = 1;
  private was = '';
  /** the way a shot looks from, held while it lasts: it may not swing as they move */
  private side: { key: string; yaw: number } = { key: '', yaw: 0 };
  private readonly seen: Lens = { eye: { x: 0, y: 0, z: 0 }, look: { yaw: 0, pitch: 0 }, roll: 0, fov: 50, heroShown: true };
  private readonly o = new THREE.Object3D();

  constructor(scene: THREE.Scene, private readonly camera: THREE.Camera, private readonly fight: Fight, private readonly cam: SpringCamera) {
    this.boss = fight.boss;
    const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
    this.root.id = 'boss';
    this.root.innerHTML = '<div class="bar"><b></b><div class="track"><i class="late"></i><i class="hp"></i></div><div class="strain"><i></i></div></div><div class="name"><strong></strong><span></span></div>';
    document.body.append(this.root);
    const $ = (s: string): HTMLElement => this.root.querySelector<HTMLElement>(s)!;
    this.bar = $('.bar'); this.fill = $('.hp'); this.late = $('.late'); this.strain = $('.strain i'); this.track = $('.track'); this.name = $('.name');

    // the steam: soft cards that climb, thin as they leave
    const n = JET.most * PUFFS, card = new THREE.PlaneGeometry(1, 1);
    this.alpha = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
    card.setAttribute('puff', this.alpha);
    const soft = new THREE.MeshBasicNodeMaterial({ color: STEAM, transparent: true, depthWrite: false });
    soft.opacityNode = smoothstep(float(0.5), float(0.08), uv().sub(0.5).length()).mul(attribute('puff', 'float') as never);
    this.steam = new THREE.InstancedMesh(card, soft, n); this.steam.name = 'boss steam';
    // glass and feathers: thin three-cornered bits
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.35, 0, 0.5, -0.2, 0, 0.05, 0.6, 0], 3)); tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    this.bits = new THREE.InstancedMesh(tri, new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), BITS); this.bits.name = 'boss bits';
    this.bits.setColorAt(0, new THREE.Color(GLASS));
    const rim = new THREE.RingGeometry(0.86, 1, 48), disc = new THREE.CircleGeometry(1, 48), line = new THREE.MeshBasicNodeMaterial({ color: RING, transparent: true, opacity: 0.95, depthWrite: false }), wash = new THREE.MeshBasicNodeMaterial({ color: RING, transparent: true, opacity: 0.3, depthWrite: false });
    for (let k = 0; k < JET.most; k++) {
      const a = new THREE.Mesh(rim, line), b = new THREE.Mesh(disc, wash);
      for (const m of [a, b]) { m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 3; scene.add(m); }
      this.rings.push({ rim: a, fill: b });
    }
    for (const m of [this.steam, this.bits]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let k = 0; k < m.count; k++) m.setMatrixAt(k, this.o.matrix); scene.add(m); }
    fight.on((e) => { if (e.type === 'boss') this.heard(e.what, e.at); });
  }

  private heard(what: BossCue, at: Vec): void {
    const { cam } = this;
    if (what === 'land') { cam.shake(0.8); this.burst(at, 14, FEATHER, 5, false); }
    if (what === 'cape') { cam.shake(0.4); this.burst(at, 26, FEATHER, 6, false); }
    if (what === 'glass') { cam.shake(0.7); this.burst({ ...at, y: at.y + 0.45 }, 34, GLASS, 5.5, true); }
    if (what === 'caught') { cam.shake(0.5); this.burst(at, 12, GLASS, 5, true); }
    if (what === 'over') this.burst({ ...at, y: at.y + 1.2 }, 30, FEATHER, 4, false);
    if (what === 'blow') cam.shake(0.18);
  }
  private burst(at: Vec, n: number, hex: number, speed: number, light: boolean): void {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU, up = 0.3 + Math.random() * 0.9, secs = (light ? 0.7 : 1.4) + Math.random() * 0.6;
      const b: Bit = { p: new THREE.Vector3(at.x, at.y, at.z), v: new THREE.Vector3(Math.sin(a) * speed * Math.random(), speed * up * 0.7, Math.cos(a) * speed * Math.random()), spin: new THREE.Vector3(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7), a: new THREE.Euler(a, up, a), left: secs, secs, size: (light ? 0.1 : 0.22) * (0.6 + Math.random() * 0.8), hex: light && k % 4 === 0 ? 0xffffff : hex, light };
      if (this.flying.length < BITS) this.flying.push(b); else this.flying[k % BITS] = b;
    }
  }

  /** The picture's own lens while it is his, else null. After the play camera has moved */
  lens(dt: number, aspect: number): Lens | null {
    const { boss, seen: s } = this, { hero, phys } = this.fight, held = boss.holds;
    document.body.classList.toggle('boss-shot', held);
    if (!held || !boss.plan) {
      // (back behind the hero, looking at him)
      if (this.side.key && boss.foe) { this.cam.yaw = Math.atan2(hero.pos.x - boss.last.x, hero.pos.z - boss.last.z); this.cam.pitch = -0.12; }
      this.side.key = '';
      return null;
    }
    const tall = aspect < 1, h = hero.pos, at = boss.foe && boss.st !== 'end' ? boss.foe.pos : boss.last, to = Math.atan2(h.x - at.x, h.z - at.z), falling = boss.st === 'enter' && !boss.named;
    const key = `${boss.st}${boss.part}${falling}`;
    if (key !== this.side.key) this.side = { key, yaw: falling ? to : to + (boss.st === 'end' ? 0.8 : 0.5) };
    const a = this.side.yaw, t = boss.t;
    let from: Vec, eye: Vec, look: Vec;
    if (falling) {
      // low behind the hero, as he comes down
      from = { x: h.x, y: h.y + 1.5, z: h.z };
      eye = { x: h.x + Math.sin(a) * 3 + Math.cos(a) * 0.9, y: h.y + 0.75, z: h.z + Math.cos(a) * 3 - Math.sin(a) * 0.9 };
      look = { x: lerp(h.x, at.x, 0.75), y: Math.max(h.y + 1.5, at.y * 0.5 + (h.y + 1.6) * 0.5), z: lerp(h.z, at.z, 0.75) };
    } else {
      const end = boss.st === 'end', k = clamp(t / (end ? TIMES.end : 2.4), 0, 1), d = (end ? lerp(3.8, 5.4, k) : lerp(3.1, 2.6, k)) * (tall ? 1.2 : 1), b = a + (end ? k * 0.5 : 0), up = end ? lerp(0.9, 2, k) : boss.st === 'enter' ? 0.75 : 1.35, see = end ? 0.5 : 1.25;
      from = { x: at.x, y: at.y + 1.3, z: at.z };
      eye = { x: at.x + Math.sin(b) * d, y: at.y + up, z: at.z + Math.cos(b) * d };
      look = { x: at.x, y: at.y + see, z: at.z };
    }
    // nothing solid between
    const dx = eye.x - from.x, dy = eye.y - from.y, dz = eye.z - from.z, l = Math.hypot(dx, dy, dz), free = phys.sweepBall(0.25, from.x, from.y, from.z, dx / l, dy / l, dz / l, l) / l;
    s.eye.x = from.x + dx * free; s.eye.y = from.y + dy * free; s.eye.z = from.z + dz * free;
    const x = look.x - s.eye.x, y = look.y - s.eye.y, z = look.z - s.eye.z;
    s.look.yaw = Math.atan2(-x, -z); s.look.pitch = Math.atan2(y, Math.hypot(x, z));
    s.fov = (tall ? FOV_TALL : FOV_WIDE) * (falling ? 1 : 0.82); s.roll = 0;
    s.heroShown = Math.hypot(s.eye.x - h.x, s.eye.z - h.z) > 1;
    return s;
  }

  /** every picture; `dt` as it goes by in the fight */
  draw(dt: number): void {
    const { boss } = this, f = boss.foe, { o } = this;
    this.t += dt;
    // ---- the bar and the name
    const text = boss.plan ? `${boss.plan.name}|${boss.plan.under}|${boss.plan.parts.map((p) => p.at).join()}` : this.was;
    if (text !== this.was) {
      this.was = text; const p = boss.plan!;
      this.bar.querySelector('b')!.textContent = p.name; this.name.querySelector('strong')!.textContent = p.name; this.name.querySelector('span')!.textContent = p.under;
      this.track.querySelectorAll('u').forEach((u) => u.remove());
      for (const { at } of p.parts) if (at < 1) { const u = document.createElement('u'); u.style.left = `calc(${at * 100}% - 1px)`; this.track.append(u); }
      this.lag = 1;
    }
    this.bar.classList.toggle('on', boss.shown); document.body.classList.toggle('boss', boss.shown);
    this.name.classList.toggle('on', boss.named);
    if (f) {
      this.lag = Math.max(boss.share, this.lag - dt * 0.25);
      this.fill.style.width = `calc(${boss.share * 100}% - 2px)`; this.late.style.width = `calc(${this.lag * 100}% - 2px)`;
      this.strain.style.transform = `scaleX(${f.stagger})`; this.strain.style.background = f.broken && Math.sin(this.t * 22) > 0 ? '#fff' : '#ffc23a';
    }
    // ---- the jets: a ring that fills while it hisses, then a column
    const arr = this.alpha.array as Float32Array;
    for (let j = 0; j < JET.most; j++) {
      const jet = boss.jets[j], ring = this.rings[j], on = !!jet && jet.st !== 'still';
      ring.rim.visible = on; ring.fill.visible = on;
      if (jet && on) for (const m of [ring.rim, ring.fill]) m.position.set(jet.at.x, jet.at.y + 0.04, jet.at.z);
      if (jet && on) { ring.rim.scale.setScalar(JET.r); ring.fill.scale.setScalar(JET.r * (jet.st === 'hiss' ? Math.max(0.01, jet.t / JET.hiss) : 1)); }
      for (let k = 0; k < PUFFS; k++) {
        const i = j * PUFFS + k, rnd = ((i * 7919) % 97) / 97, age = (this.t / CLIMB + k / PUFFS) % 1;
        let a = 0;
        if (jet && on) {
          const blow = jet.st === 'blow', high = blow ? JET.high * Math.min(1, jet.t / 0.25) : 0.7, w = blow ? lerp(1, 2.7, age) : lerp(0.3, 0.9, age);
          // (it thins out again before it ends)
          a = (blow ? 0.5 * Math.min(1, (JET.blow - jet.t) / 0.4) : 0.28 * (jet.t / JET.hiss)) * Math.min(1, age * 8) * (1 - age) ** 0.8;
          const sway = rnd * TAU; o.position.set(jet.at.x + Math.sin(sway) * 0.35 * (0.4 + age), jet.at.y + 0.2 + age * high, jet.at.z + Math.cos(sway) * 0.35 * (0.4 + age));
          o.quaternion.copy(this.camera.quaternion); o.rotateZ(sway + this.t * (rnd - 0.5)); o.scale.setScalar(w);
        } else o.scale.setScalar(0);
        arr[i] = Math.max(0, a); o.updateMatrix(); this.steam.setMatrixAt(i, o.matrix);
      }
    }
    this.alpha.needsUpdate = true; this.steam.instanceMatrix.needsUpdate = true;
    // ---- what flies
    const c = new THREE.Color();
    for (let i = 0; i < BITS; i++) {
      const b = this.flying[i];
      if (b && (b.left -= dt) > 0) {
        // (glass falls, a feather floats)
        b.v.y -= (b.light ? 14 : 5) * dt; if (!b.light) b.v.multiplyScalar(1 - 1.4 * dt);
        b.p.addScaledVector(b.v, dt); b.a.x += b.spin.x * dt; b.a.y += b.spin.y * dt; b.a.z += b.spin.z * dt;
        o.position.copy(b.p); o.rotation.copy(b.a); o.scale.set(b.size * (b.light ? 1 : 0.45), b.size * (b.light ? 1 : 1.6), 1).multiplyScalar(Math.min(1, (b.left / b.secs) * 3));
        this.bits.setColorAt(i, c.setHex(b.hex));
      } else o.scale.setScalar(0);
      o.updateMatrix(); this.bits.setMatrixAt(i, o.matrix);
    }
    this.bits.instanceMatrix.needsUpdate = true; if (this.bits.instanceColor) this.bits.instanceColor.needsUpdate = true;
    if (this.flying.length && this.flying.every((b) => b.left <= 0)) this.flying.length = 0;
  }
}
