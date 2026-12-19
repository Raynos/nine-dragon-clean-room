// Draws a fight in stand-ins: capsules with a face, and every telegraph as what it is, a shape on the floor or
// a line in the air that fills as the blow comes. It reads the fight and keeps nothing the fight does not know.
import * as THREE from 'three/webgpu';
import type { SpringCamera } from '../actors/camera';
import { clamp, TAU } from '../core/rng';
import type { Foe } from '../foes/foe';
import { tellProgress } from '../foes/foe';
import type { Arena } from './arena';
import type { Tell } from './events';
import type { Fight } from './fight';

/** a warning is hot orange; cold white-jade is only ever "take this" */
const WARN = 0xff5a1f, HOT = 0xffd9a0, JADE = 0x9cf5d6, BOLT = 0x7fc8ff;

/** a flat piece of ring facing +z (yaw 0), `arc` degrees of it */
function sector(inner: number, outer: number, arc: number): THREE.BufferGeometry {
  const n = Math.max(6, Math.ceil(arc / 8)), pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((i / n - 0.5) * arc * TAU) / 360, s = Math.sin(a), c = Math.cos(a);
    pos.push(s * inner, 0, c * inner, s * outer, 0, c * outer);
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
const glow = (hex: number, opacity: number) => new THREE.MeshBasicNodeMaterial({ color: hex, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false });

interface Body { group: THREE.Group; lean: THREE.Group; skin: THREE.MeshStandardNodeMaterial; arm: THREE.Mesh; bar: THREE.Group; fill: THREE.Mesh; paper: THREE.Mesh | null; jade: THREE.Mesh }
interface Mark { base: THREE.Mesh; fill: THREE.Mesh; line: boolean }

export class FightView {
  private bodies = new Map<Foe, Body>();
  private marks = new Map<Tell, Mark>();
  private shapes = new Map<string, THREE.BufferGeometry>();
  private faint = glow(WARN, 0.26);
  private full = glow(WARN, 0.62);
  private set_ = glow(HOT, 0.85);
  private unit = new THREE.BoxGeometry(1, 1, 1);
  private shots: THREE.Mesh[] = [];
  private foeShot = glow(0xff8a3a, 1);
  private bolt = glow(BOLT, 1);
  private clouds: THREE.Mesh[] = [];
  private smoke = new THREE.MeshStandardNodeMaterial({ color: 0x8a8f96, transparent: true, opacity: 0.62, depthWrite: false, roughness: 1 });
  private blade: THREE.Mesh;
  private bladeSkin = glow(0xdff2ff, 0.5);
  private bow = new THREE.Group();
  private sparks: { mesh: THREE.Mesh; left: number }[] = [];
  private flash = new Map<Foe, number>();

  constructor(private scene: THREE.Scene, private camera: THREE.PerspectiveCamera, private fight: Fight, arena: Arena) {
    const wet = new THREE.MeshStandardNodeMaterial({ color: 0x28333e, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.72, depthWrite: false });
    for (const b of arena.wet) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b.max.x - b.min.x, b.max.z - b.min.z), wet);
      m.rotation.x = -Math.PI / 2;
      m.position.set((b.min.x + b.max.x) / 2, b.max.y - 0.6 + 0.015, (b.min.z + b.max.z) / 2);
      m.receiveShadow = true;
      scene.add(m);
    }
    this.blade = new THREE.Mesh(this.shape(0.5, 1, 100), this.bladeSkin);
    scene.add(this.blade);
    const wood = new THREE.MeshStandardNodeMaterial({ color: 0x3a3f46, roughness: 0.5, metalness: 0.4 }), wire = glow(BOLT, 1);
    const part = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const p = new THREE.Mesh(this.unit, m); p.scale.set(w, h, d); p.position.set(x, y, z); this.bow.add(p); };
    part(0.05, 0.07, 0.52, 0, 0, -0.1, wood); part(0.44, 0.025, 0.04, 0, 0.02, -0.32, wood); part(0.42, 0.006, 0.006, 0, 0.03, -0.16, wire); part(0.04, 0.12, 0.05, 0, -0.08, 0.08, wood);
    scene.add(this.bow);
    fight.on((e) => {
      if (e.type === 'hit') this.flash.set(e.hit.foe, 0.12);
      if (e.type === 'arc') this.spark(e.from, e.to, BOLT, 0.18);
      if (e.type === 'yank' || e.type === 'reel') this.spark(fight.hero.eye, e.foe.chest, JADE, 0.16);
    });
  }

  private shape(inner: number, outer: number, arc: number): THREE.BufferGeometry {
    const k = `${inner},${outer},${arc}`;
    let g = this.shapes.get(k);
    if (!g) this.shapes.set(k, (g = sector(inner, outer, arc)));
    return g;
  }
  private span(mesh: THREE.Object3D, a: THREE.Vector3Like, b: THREE.Vector3Like, w: number, h = w): void {
    const from = new THREE.Vector3().copy(a), to = new THREE.Vector3().copy(b), l = from.distanceTo(to);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.lookAt(to);
    mesh.scale.set(w, h, Math.max(0.01, l));
  }
  private spark(a: THREE.Vector3Like, b: THREE.Vector3Like, hex: number, secs: number): void {
    const mesh = new THREE.Mesh(this.unit, glow(hex, 0.95));
    this.span(mesh, a, b, 0.05);
    this.scene.add(mesh);
    this.sparks.push({ mesh, left: secs });
  }

  private body(f: Foe): Body {
    const k = f.kind, group = new THREE.Group(), lean = new THREE.Group();
    const skin = new THREE.MeshStandardNodeMaterial({ color: k.tint, roughness: 0.65, emissive: WARN, emissiveIntensity: 0 });
    const dark = new THREE.MeshStandardNodeMaterial({ color: 0x1b1d22, roughness: 0.5 });
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; lean.add(o); return o; };
    add(new THREE.CapsuleGeometry(k.radius, k.height - 2 * k.radius, 8, 20), skin, 0, k.height / 2, 0);
    add(new THREE.BoxGeometry(k.radius * 1.1, 0.11, 0.16), dark, 0, k.height - 0.28, k.radius - 0.02);
    // what is in its hand says how it fights: a blade, a long blade, a gun, a lantern
    const long = k.id === 'red_mask' ? 2.6 : k.brain === 'shoot' ? 0.5 : k.brain === 'support' ? 0.35 : 0.9;
    const arm = add(new THREE.BoxGeometry(k.id === 'red_pole' ? 0.3 : k.brain === 'support' ? 0.28 : 0.07, k.id === 'red_pole' ? 0.3 : k.brain === 'support' ? 0.35 : 0.1, long), dark, k.radius + 0.08, k.height * 0.6, long / 2 - 0.1);
    if (k.guard) add(new THREE.BoxGeometry(0.5, 0.5, 0.05), new THREE.MeshStandardNodeMaterial({ color: k.tint, transparent: true, opacity: 0.45 }), 0, k.height * 0.62, k.radius + 0.22);
    const paper = k.talisman ? add(new THREE.BoxGeometry(0.12, 0.34, 0.02), new THREE.MeshStandardNodeMaterial({ color: 0xe9dfae, emissive: JADE, emissiveIntensity: 0 }), 0, k.height - 0.3, k.radius + 0.12) : null;
    const bar = new THREE.Group(), w = k.elite ? 1.3 : 0.8;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.06, 0.12), new THREE.MeshBasicNodeMaterial({ color: 0x101215, fog: false })), fill = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.07), new THREE.MeshBasicNodeMaterial({ color: f.rare ? 0xc08bff : k.elite ? 0xf0b040 : 0xd8d2c4, fog: false }));
    fill.position.z = 0.01;
    bar.add(back, fill);
    bar.position.y = k.height + 0.35;
    const jade = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardNodeMaterial({ color: JADE, emissive: JADE, emissiveIntensity: 0.9 }));
    jade.position.y = k.height + 0.75;
    group.add(lean, bar, jade);
    this.scene.add(group);
    return { group, lean, skin, arm, bar, fill, paper, jade };
  }

  private drawFoe(f: Foe, b: Body, dt: number): void {
    const now = this.fight.time, act = f.act, k = f.kind;
    b.group.position.set(f.pos.x, f.pos.y, f.pos.z);
    b.lean.rotation.set(0, f.facing, 0);
    const lying = f.st === 'down' || f.st === 'fallen' || f.st === 'dead';
    b.lean.rotation.order = 'YXZ';
    b.lean.rotation.x = lying ? -Math.PI / 2 * Math.min(1, f.stT / 0.2) : f.st === 'stagger' ? -0.35 : act && !act.tell.struck ? -0.22 * tellProgress(act.tell, now) : act && act.t < 0.2 ? 0.3 : 0;
    b.lean.position.y = lying ? k.radius : 0;
    if (f.st === 'dead') b.group.scale.setScalar(clamp(1.2 - f.stT, 0.01, 1));
    const lit = this.flash.get(f) ?? 0;
    this.flash.set(f, lit - dt);
    const t = act && !act.tell.struck ? tellProgress(act.tell, now) : 0;
    b.skin.emissive.setHex(lit > 0 ? 0xffffff : WARN);
    b.skin.emissiveIntensity = lit > 0 ? 0.9 : t * t * 0.9;
    b.arm.rotation.x = act && !act.tell.struck && act.a.strike !== 'shot' ? -1.5 * Math.min(1, t * 2) : act && act.t < 0.15 ? 0.5 : 0;
    b.bar.visible = f.awake && f.alive && f.st !== 'fallen';
    b.bar.quaternion.copy(this.camera.quaternion);
    const w = k.elite ? 1.3 : 0.8, share = clamp(f.hp / f.maxHp, 0, 1);
    b.fill.scale.x = Math.max(0.001, share);
    b.fill.position.x = (-w * (1 - share)) / 2;
    const taken = this.fight.fighter.hookFoe === f;
    b.jade.visible = taken;
    if (b.paper) { b.paper.visible = f.talisman; (b.paper.material as THREE.MeshStandardNodeMaterial).emissiveIntensity = f.loose ? 1 : 0; }
  }

  private drawTell(t: Tell): void {
    let m = this.marks.get(t);
    const a = t.attack, line = a.strike === 'shot' || a.strike === 'pull' || a.strike === 'mark', strip = a.strike === 'dash', spot = a.strike === 'leap' || a.strike === 'smoke';
    if (!m) {
      const g = line || strip ? this.unit : spot ? this.shape(0, 1, 360) : a.strike === 'call' ? this.shape(0.9, 1, 360) : this.shape((a.inside ?? 0) / (a.reach + (a.lunge ?? 0)), 1, a.arc ?? 360);
      m = { base: new THREE.Mesh(g, this.faint), fill: new THREE.Mesh(g, this.full), line };
      m.base.renderOrder = 2; m.fill.renderOrder = 3;
      this.scene.add(m.base, m.fill);
      this.marks.set(t, m);
    }
    const p = tellProgress(t, this.fight.time), show = !t.struck || strip;
    m.base.visible = m.fill.visible = show;
    m.fill.material = t.locked ? this.set_ : this.full;
    if (!show) return;
    if (line) {
      if (!t.to) return;
      this.span(m.base, t.at, t.to, 0.02 + 0.03 * p); this.span(m.fill, t.at, new THREE.Vector3().lerpVectors(new THREE.Vector3().copy(t.at), new THREE.Vector3().copy(t.to), p), 0.05);
    } else if (strip) {
      if (!t.to) return;
      const from = { x: t.at.x, y: t.at.y + 0.06, z: t.at.z }, to = { x: t.to.x, y: t.to.y + 0.06, z: t.to.z };
      this.span(m.base, from, to, a.reach * 2, 0.02);
      this.span(m.fill, from, new THREE.Vector3().lerpVectors(new THREE.Vector3().copy(from), new THREE.Vector3().copy(to), p), a.reach * 2, 0.04);
    } else {
      const c = spot ? t.spot : t.at, r = a.strike === 'call' ? 1.6 : a.reach + (a.lunge ?? 0);
      if (!c) return;
      for (const [o, k, y] of [[m.base, 1, 0.05], [m.fill, p, 0.07]] as const) { o.position.set(c.x, c.y + y, c.z); o.rotation.y = t.yaw; o.scale.set(r * k, 1, r * k); }
    }
  }

  /** what to add to the scene this frame; the caller has set the camera */
  draw(dt: number, cam: SpringCamera): void {
    const { fight } = this, { fighter, hero } = fight;
    for (const f of fight.foes) { let b = this.bodies.get(f); if (!b) this.bodies.set(f, (b = this.body(f))); this.drawFoe(f, b, dt); }
    for (const [f, b] of this.bodies) if (!fight.foes.includes(f)) { this.scene.remove(b.group); this.bodies.delete(f); this.flash.delete(f); }
    const tells = new Set(fight.foes.flatMap((f) => (f.act ? [f.act.tell] : [])));
    for (const t of tells) this.drawTell(t);
    for (const [t, m] of this.marks) if (!tells.has(t)) { this.scene.remove(m.base, m.fill); this.marks.delete(t); }

    fight.shots.live.forEach((s, i) => {
      const m = (this.shots[i] ??= new THREE.Mesh(this.unit, this.bolt));
      if (!m.parent) this.scene.add(m);
      m.material = s.by === 'hero' ? this.bolt : this.foeShot;
      const l = s.by === 'hero' ? 1.2 : 0.6;
      this.span(m, { x: s.p.x - s.d.x * l, y: s.p.y - s.d.y * l, z: s.p.z - s.d.z * l }, s.p, Math.max(0.05, s.r));
      m.visible = true;
    });
    for (let i = fight.shots.live.length; i < this.shots.length; i++) this.shots[i].visible = false;
    fight.clouds.forEach((c, i) => {
      const m = (this.clouds[i] ??= new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), this.smoke));
      if (!m.parent) this.scene.add(m);
      m.position.set(c.at.x, c.at.y + 0.5, c.at.z); m.scale.setScalar(c.r); m.visible = true;
    });
    for (let i = fight.clouds.length; i < this.clouds.length; i++) this.clouds[i].visible = false;
    for (let i = this.sparks.length - 1; i >= 0; i--) { const s = this.sparks[i]; if ((s.left -= dt) <= 0) { this.scene.remove(s.mesh); this.sparks.splice(i, 1); } }

    // the swing: the piece of floor the blade really covers, while it covers it
    const a = fighter.act, live = !!a && a.t >= a.move.wind - 0.02 && a.t < a.move.wind + a.move.active + 0.06;
    this.blade.visible = live;
    if (a && live) {
      this.blade.geometry = this.shape(0.35, 1, a.arc);
      this.blade.position.set(hero.pos.x, hero.pos.y + 1.1, hero.pos.z);
      this.blade.rotation.y = a.yaw;
      this.blade.scale.set(a.move.reach, 1, a.move.reach);
      this.bladeSkin.color.setHex(a.move.heavy ? 0xffb070 : 0xdff2ff);
    }
    // the crossbow comes up with the lens
    this.bow.visible = fighter.fp > 0.5;
    if (this.bow.visible) {
      const up = (fighter.fp - 1) * 0.5, s = fighter.sights, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'));
      const off = new THREE.Vector3(0.17 * (1 - s), -0.2 + 0.075 * s + up - (fighter.reloading > 0 ? 0.12 : 0), -0.42);
      this.bow.position.set(cam.eye.x, cam.eye.y, cam.eye.z).add(off.applyQuaternion(q));
      this.bow.quaternion.copy(q);
    }
  }
}
