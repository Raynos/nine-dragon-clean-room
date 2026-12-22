// A side game on the plain stage: its people in plain bodies, its things as boxes, its lines, and how dark it is.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Body, type Doing } from '../foes/plain/body';
import { DRESS } from '../foes/plain/dress';
import { Pool } from '../foes/plain/pool';
import type { Stage } from '../life/stage';
import type { Show, Table } from './game';
import { picture, under, words } from './pictures';

const MOST = 260, X = new THREE.Vector3(0, 0, 1), NONE = new THREE.Quaternion();
/** boxes that are there anew every frame */
class Boxes {
  readonly mesh: THREE.InstancedMesh;
  private n = 0;
  private readonly m = new THREE.Matrix4(); private readonly a = new THREE.Vector3(); private readonly s = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly hue = new THREE.Color();
  constructor(glow: boolean) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glow ? new THREE.MeshBasicNodeMaterial({ color: 0xffffff }) : new THREE.MeshStandardNodeMaterial({ roughness: 0.85 }), MOST);
    this.mesh.setColorAt(0, this.hue.set(0xffffff)); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = !glow;
  }
  begin(): void { this.n = 0; }
  box(p: Vec, size: readonly [number, number, number], hue: number, turn: THREE.Quaternion = NONE): void {
    if (this.n >= MOST) return;
    this.mesh.setMatrixAt(this.n, this.m.compose(this.a.set(p.x, p.y, p.z), turn, this.s.set(...size))); this.mesh.setColorAt(this.n++, this.hue.set(hue));
  }
  line(from: Vec, to: Vec, thick: number, hue: number): void {
    const d = new THREE.Vector3(to.x - from.x, to.y - from.y, to.z - from.z), l = d.length();
    if (l > 1e-3) this.box({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: (from.z + to.z) / 2 }, [thick, thick, l], hue, this.q.setFromUnitVectors(X, d.normalize()));
  }
  end(): void { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true; }
}
/** how bright a stage is by day. Kept from the first time: the next game begins while the last one still has the lights down */
const DAY = new WeakMap<Stage, { suns: { l: THREE.Light; full: number }[]; sky: THREE.Color }>();
export class Drawn {
  readonly group = new THREE.Group();
  private readonly pool = new Pool(); private readonly solid = new Boxes(false); private readonly bright = new Boxes(true);
  private readonly bodies = new Map<string, { dress: string; body: Body }>();
  private readonly lamps: THREE.Mesh[] = []; private readonly suns: { l: THREE.Light; full: number }[]; private readonly sky: THREE.Color; private readonly air: THREE.Color; private light = 1;
  /** a small light of his own, so that dark is dark and not nothing */
  private readonly own = new THREE.PointLight(0xffc890, 0, 7, 1.6);
  constructor(private readonly stage: Stage) {
    this.group.add(this.pool.group, this.solid.mesh, this.bright.mesh, this.own);
    this.air = stage.scene.background as THREE.Color;
    let day = DAY.get(stage); if (!day) DAY.set(stage, day = { suns: stage.scene.children.filter((x): x is THREE.Light => x instanceof THREE.Light).map((l) => ({ l, full: l.intensity })), sky: this.air.clone() });
    this.suns = day.suns; this.sky = day.sky;
    stage.scene.add(this.group);
  }
  draw(show: Show, dt: number, feet: Vec): void {
    const { pool, solid, bright } = this;
    pool.begin(); solid.begin(); bright.begin();
    for (const t of show.things) (t.glow ? bright : solid).box(t.at, t.size, t.hue, t.turn ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.turn) : NONE);
    for (const l of show.lines) bright.line(l.from, l.to, l.thick ?? 0.03, l.hue);
    if (show.mark) for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, b = (i + 1) / 20 * Math.PI * 2, m = show.mark; bright.line({ x: m.x + Math.cos(a) * 0.9, y: m.y + 0.04, z: m.z + Math.sin(a) * 0.9 }, { x: m.x + Math.cos(b) * 0.9, y: m.y + 0.04, z: m.z + Math.sin(b) * 0.9 }, 0.05, 0xffb03b); }
    let lamp = 0;
    for (const m of show.men) {
      let b = this.bodies.get(m.id); if (!b || b.dress !== m.dress) this.bodies.set(m.id, b = { dress: m.dress, body: new Body(DRESS[m.dress]) });
      const stance = m.stance && (m.stance === 'ready' || m.stance in DRESS[m.dress].stances) ? m.stance : 'ready';
      const d: Doing = { x: m.at.x, y: m.at.y, z: m.at.z, facing: m.facing, ahead: m.ahead ?? 0, aside: 0, grounded: stance !== 'climb', stance: (m.ahead ?? 0) > 2.5 ? 'run' : stance, blow: null, reel: 0, lie: m.lie ?? 0, spent: false };
      b.body.draw(d, dt, pool);
      if (m.lamp?.far) this.beam(lamp++, m.at, m.facing, m.lamp);
    }
    for (let i = lamp; i < this.lamps.length; i++) this.lamps[i].visible = false;
    pool.end(); solid.end(); bright.end();
    this.light += (show.light - this.light) * Math.min(1, dt * 9);
    const k = this.light * this.light; for (const s of this.suns) s.l.intensity = s.full * k; this.air.copy(this.sky).multiplyScalar(Math.max(0.012, k * 0.9));
    this.own.intensity = this.light < 0.4 ? 5 * (0.4 - this.light) : 0; this.own.position.set(feet.x, feet.y + 2.1, feet.z + 0.4);
  }
  /** the light on the ground in front of somebody with a lamp: as far as he sees */
  private beam(i: number, at: Vec, facing: number, l: { far: number; wide: number; sure: number }): void {
    let m = this.lamps[i];
    if (!m) { m = new THREE.Mesh(new THREE.CircleGeometry(l.far, 20, -l.wide + Math.PI / 2, l.wide * 2).rotateX(Math.PI / 2), new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide })); this.lamps.push(m); this.group.add(m); }
    m.visible = true; m.position.set(at.x, 0.03 + i * 0.002, at.z); m.rotation.y = facing; (m.material as THREE.MeshBasicNodeMaterial).color.set(0xfff0b8).lerp(new THREE.Color(0xff3a1e), l.sure);
  }
  remove(): void {
    this.group.removeFromParent(); for (const s of this.suns) s.l.intensity = s.full; this.air.copy(this.sky);
    this.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  }
}

/** The table, close up: every thing on it is a button. `pick`: a finger is on it */
export class TableView {
  readonly el = document.createElement('div');
  private was: Table | null = null; private wrong = 0;
  constructor(private readonly pick: (id: string) => void) { this.el.className = 'laid'; this.el.hidden = true; }
  draw(t: Table | null): void {
    if (t === this.was) return;
    const new_ = !this.was || !t || this.was.back !== t.back; this.was = t; this.el.hidden = !t;
    if (!t) return;
    if (new_) { this.el.dataset.back = t.back.split(' ')[0]; this.wrong = t.wrong; }
    const on = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.id : undefined;
    this.el.innerHTML = under(t.back);
    for (const s of t.spots) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.id = s.id; b.innerHTML = picture(s.draw); b.setAttribute('aria-label', words(s.draw)); b.setAttribute('aria-pressed', String(t.taken.includes(s.id)));
      Object.assign(b.style, { left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%` }); b.onclick = () => this.pick(s.id); this.el.append(b); if (s.id === on) b.focus({ preventScroll: true });
    }
    if (t.wrong !== this.wrong) { this.wrong = t.wrong; this.el.classList.remove('no'); void this.el.offsetWidth; this.el.classList.add('no'); }
  }
}
