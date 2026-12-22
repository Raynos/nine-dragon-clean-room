// How men on lines and what is brought down (src/kit/lines.ts, src/kit/brought.ts) look and sound, in grey: a steel line is
// slack while it does nothing and straight when it holds; what the hook can take has a small gold ring on it, which grows when
// the next tap takes it. In a mission the art is the mission's; what has to stay is that a line is seen before it is needed.
//
// Cost: two draws and two shadows for all the lines, rails, carts and bags; one and a shadow for each cloth, which is worked
// out anew only while it moves or somebody is under it.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { clamp, lerp } from '../core/rng';
import type { Foe } from '../foes/foe';
import type { Hero } from '../hero/hero';
import type { HeroState } from '../hero/state';
import { M } from '../metrics';
import { Awning, Cart, Sandbag, Street, type Brought } from './brought';
import type { Scene } from './bout';
import { Many } from './hazard-view';
import type { Homes, Rail, Shared } from './lines';
import { Sounds } from './sounds';

export interface Shown { rail?: Rail; homes?: Homes; rope?: Shared; brought?: Brought; /** the floor that goes: its name, and whether it has */ falls?: { of: string; readonly gone: boolean } }
const X = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);
const STEEL = new THREE.Color(0.42, 0.44, 0.47), IRON = new THREE.Color(0.13, 0.13, 0.14), HEMP = new THREE.Color(0.36, 0.27, 0.15), WOOD = new THREE.Color(0.22, 0.13, 0.07), CRATE = new THREE.Color(0.34, 0.23, 0.12), SACK = new THREE.Color(0.3, 0.25, 0.17), GOLD = new THREE.Color(1.7, 1.05, 0.3);
const COLS = 30, ROWS = 16;

/** a street at night, painted flat, as a stage has it */
function painted(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384;
  const g = c.getContext('2d')!; let seed = 7; const r = (): number => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000;
  g.fillStyle = '#1b2440'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#e9d9a8'; g.beginPath(); g.arc(410, 60, 24, 0, 7); g.fill();
  for (let i = 0; i < 9; i++) {
    const x = i * 58 - 8, h = 170 + r() * 130; g.fillStyle = ['#3a2f33', '#4a3a30', '#2f3540'][i % 3]; g.fillRect(x, 384 - h, 56, h);
    for (let y = 384 - h + 14; y < 300; y += 26) for (const dx of [8, 32]) { g.fillStyle = r() > 0.45 ? '#d9a441' : '#20222b'; g.fillRect(x + dx, y, 14, 15); }
    g.fillStyle = ['#9c2f28', '#2f6b5d', '#a5702a'][i % 3]; g.fillRect(x + 4, 306, 48, 14);
  }
  g.fillStyle = '#4b4038'; g.fillRect(0, 344, 512, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** red and white, by the length of it */
function striped(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 8; const g = c.getContext('2d')!;
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#d8cfbd' : '#a22a22'; g.fillRect((i * 256) / 12, 0, 22, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class LinesView {
  private readonly solid = new Many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0.25 }), 420, true);
  private readonly bright = new Many(new THREE.TorusGeometry(0.17, 0.022, 6, 24), new THREE.MeshBasicNodeMaterial(), 12);
  private readonly cloths = new Map<Awning | Street, { mesh: THREE.Mesh; still: boolean; wave: number }>();
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3(); private readonly d = new THREE.Vector3();
  private t = 0; private rumble = 0; private slabs: THREE.Object3D[] | null = null; private fellT = 0; private readonly thrown: { to: Vec; t: number }[] = [];
  constructor(private readonly o: Shown, private readonly scene: Scene, private readonly to: THREE.Scene) {
    to.add(this.solid.mesh, this.bright.mesh);
    const heard = (id: Parameters<Sounds['play']>[0], pos: Vec, volume: number, pitch: number): void => Sounds.now?.play(id, { pos, volume, pitch });
    for (const l of [o.rail, o.homes, o.rope]) l?.onEvent((e) => {
      if (e.type === 'taut') { heard('grapple_hit', e.at, 1.1, 0.55); heard('hit_metal', e.at, 0.7, 0.6); }
      if (e.type === 'climbs') heard('grapple_zip', e.at, 0.5, 0.6);
      if (e.type === 'up') heard('land', e.at, 0.7, 0.8);
      if (e.type === 'home') heard('land_heavy', e.at, 0.7, 0.9);
      if (e.type === 'over') heard('wind_rush', e.at, 0.8, 1.1);
    });
    if (!o.brought) return;
    o.brought.onFell((e) => {
      if (e.how === 'loose') { heard('lever', e.at, 1, 0.8); if (e.what !== 'sandbag') this.thrown.push({ to: e.at, t: 0 }); if (e.what !== 'cart') heard('wind_rush', e.at, 0.9, e.what === 'sandbag' ? 1.4 : 0.7); }
      if (e.how === 'down') heard(e.what === 'street' ? 'step_wood' : 'land_heavy', e.at, e.what === 'awning' ? 0.5 : 1.2, e.what === 'cart' ? 0.5 : e.what === 'sandbag' ? 0.6 : 0.8);
      if (e.how === 'struck' && e.what === 'cart') heard('land_heavy', e.at, 1, 1.1);
    });
    for (const t of o.brought.all) if (t instanceof Awning || t instanceof Street) {
      const [w, h] = t instanceof Awning ? [t.o.hx * 2, t.o.hz * 2] : [t.o.half * 2, t.o.high], geo = new THREE.PlaneGeometry(w, h, COLS, ROWS);
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardNodeMaterial({ map: t instanceof Awning ? striped() : painted(), roughness: 0.92, side: THREE.DoubleSide }));
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; to.add(mesh); this.cloths.set(t, { mesh, still: false, wave: 0 });
    }
  }
  private box(x: number, y: number, z: number, sx: number, sy: number, sz: number, c: THREE.Color, q?: THREE.Quaternion): void { this.solid.add(this.m.compose(this.p.set(x, y, z), q ?? this.q.identity(), this.s.set(sx, sy, sz)), c); }
  private beam(a: Vec, b: Vec, thick: number, c: THREE.Color): void {
    this.d.set(b.x - a.x, b.y - a.y, b.z - a.z); const l = this.d.length(); if (l < 1e-3) return;
    this.q.setFromUnitVectors(X, this.d.multiplyScalar(1 / l));
    this.solid.add(this.m.compose(this.p.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), this.q, this.s.set(l + thick * 0.5, thick, thick)), c);
  }
  /** a line that hangs down between its ends by `sag` (m) */
  private line(a: Vec, b: Vec, sag: number, thick = 0.028, c = STEEL): void {
    const n = sag > 0.02 ? 7 : 1; let was = a;
    for (let i = 1; i <= n; i++) { const k = i / n, now = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - sag * 4 * k * (1 - k), z: lerp(a.z, b.z, k) }; this.beam(was, now, thick, c); was = now; }
  }
  /**
   * Whoever hangs, hangs: both hands on the straps over his head, his face to the wall, and hand over hand while he climbs.
   * (The pose is the one he has on a ledge, src/hero/anim/city-moves.ts; the ledge is the ring of his harness.)
   */
  wears(foe: Foe | null, body: Hero): void {
    const { rail, rope, homes } = this.o, h = this.scene.hero, update = body.update.bind(body);
    if (!rail && !rope && !homes) return;
    let was = 0; const armed = { was: true, off: false };
    body.update = (dt: number, st: HeroState | null = null) => {
      const on = foe ? foe.alive && !!foe.line?.held : !!rope?.has;
      if (st && on) {
        const p = st.pos, up = foe ? p.y - was > 0.6 * M.tick : (rope?.up ?? 0) > 0;
        const s = Math.sin(st.facing), c = Math.cos(st.facing);
        st.mode = 'hang'; st.grounded = false; st.down = null; st.action = null; st.clip = null; st.blow = null;
        st.lip = { x: p.x + s * 0.2, y: p.y + 1.96, z: p.z + c * 0.2, over: 0 };
        // (both hands are on the straps: what he had in them is put away until he stands)
        if (!armed.off) { armed.was = !!st.armed; armed.off = true; } st.armed = false;
        st.vel.x = up ? c * 0.9 : 0; st.vel.z = up ? -s * 0.9 : 0; st.vel.y = 0;
        was = p.y;
      } else if (st) { if (st.lip) st.lip = null; if (armed.off) { st.armed = armed.was; armed.off = false; } }
      update(dt, st);
    };
  }
  /** the ring over his head, and a strap from it to either hand and on to his hips */
  private harness(p: Vec, facing: number): Vec {
    const ring = { x: p.x, y: p.y + 2.2, z: p.z }, c = Math.cos(facing), s = Math.sin(facing);
    this.box(ring.x, ring.y, ring.z, 0.07, 0.07, 0.07, STEEL);
    for (const k of [-1, 1]) { const hand = { x: p.x + c * 0.22 * k + s * 0.16, y: p.y + 1.92, z: p.z - s * 0.22 * k + c * 0.16 }; this.beam(ring, hand, 0.026, HEMP); this.beam(hand, { x: p.x + c * 0.17 * k + s * 0.08, y: p.y + 1.02, z: p.z - s * 0.17 * k + c * 0.08 }, 0.026, HEMP); }
    return ring;
  }
  private belt(p: Vec): Vec { return { x: p.x, y: p.y + 1.02, z: p.z }; }
  private sag(a: Vec, b: Vec, long: number): number { const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); return clamp(Math.sqrt(Math.max(0, long * long - d * d)) * 0.42, 0.03, Math.max(0.03, Math.min(a.y, b.y) - 0.0)); }

  draw(dt: number, feet: Vec, eye: THREE.Camera): void {
    const { solid, bright, o } = this, h = this.scene.hero;
    this.t += dt; solid.begin(); bright.begin();
    // the floor goes in pieces, the far ones first, each tipping as it leaves
    if (o.falls?.gone && this.fellT < 4) {
      if (!this.slabs) { this.slabs = this.to.getObjectsByProperty('name', o.falls.of); Sounds.now?.play('land_heavy', { volume: 1.4, pitch: 0.35 }); Sounds.now?.play('hit_metal', { volume: 0.8, pitch: 0.4 }); }
      this.fellT += dt;
      this.slabs.forEach((m, i) => { const t = Math.max(0, this.fellT - (this.slabs!.length - 1 - i) * 0.05), k = i % 2 ? 1 : -1; m.position.y = -0.2 - 9 * t * t; m.rotation.set(0.35 * k * t, 0.1 * k * t, -0.4 * t); m.visible = m.position.y > -40; });
    }
    if (o.rail) {
      const { roof, on } = o.rail;
      this.beam({ ...roof.point(0, -roof.hz + 0.3), y: roof.point(0, 0).y + 0.34 }, { ...roof.point(0, roof.hz - 0.3), y: roof.point(0, 0).y + 0.34 }, 0.05, IRON);
      for (let z = -roof.hz + 0.3; z <= roof.hz; z += 2.35) { const p = roof.point(0, z); this.box(p.x, p.y + 0.17, p.z, 0.05, 0.34, 0.05, IRON); }
      for (const { foe, side } of on) if (foe.line) {
        const l = roof.local(foe.pos), ring = { ...roof.point(0, clamp(l.z, 0.3 - roof.hz, roof.hz - 0.3)) }; ring.y += 0.34;
        this.box(ring.x, ring.y, ring.z, 0.12, 0.12, 0.12, STEEL);
        if (foe.pos.y > ring.y - 1) this.line(ring, this.belt(foe.pos), 0.2);
        else { const e = roof.point(side * (roof.hx + 0.03), l.z * 0.6 + roof.local(foe.line.at).z * 0.4); e.y += 0.03; this.line(ring, e, 0); this.line(e, this.harness(foe.pos, foe.facing), 0); }
      }
    }
    if (o.homes) for (const { foe, frame, home } of o.homes.on) if (!home && foe.alive) {
      const at = { x: frame.x - 0.62, y: frame.y + 2.45, z: frame.z }, b = this.belt(foe.pos);
      this.box(at.x, at.y, at.z, 0.12, 0.16, 0.16, IRON); if (foe.line?.held) this.line(at, this.harness(foe.pos, foe.facing), 0); else this.line(at, b, this.sag(at, b, 6.4));
    }
    if (o.rope) this.shared(o.rope, feet);
    if (o.brought) this.brought(o.brought, dt, eye);
    // his hook, out to what it takes and gone again
    for (const w of this.thrown) { w.t += dt; const k = w.t < 0.09 ? w.t / 0.09 : 1 - clamp((w.t - 0.16) / 0.14, 0, 1), a = { x: feet.x, y: feet.y + 1.25, z: feet.z }; if (k > 0) this.beam(a, { x: lerp(a.x, w.to.x, k), y: lerp(a.y, w.to.y, k), z: lerp(a.z, w.to.z, k) }, 0.022, STEEL); }
    if (this.thrown[0]?.t > 0.4) this.thrown.shift();
    if (h.st === 'zip' && h.zip) this.beam({ x: feet.x, y: feet.y + 1.4, z: feet.z }, h.zip.a, 0.022, STEEL);
    solid.end(); bright.end();
  }
  private ring(at: Vec, near: boolean, eye: THREE.Camera): void { const k = near ? 1.35 + 0.12 * Math.sin(this.t * 7) : 0.8; this.bright.add(this.m.compose(this.p.set(at.x, at.y, at.z), eye.quaternion, this.s.set(k, k, k)), GOLD); }

  /** One steel line along the rock through iron eyes, and both of them on it */
  private shared(r: Shared, feet: Vec): void {
    const { half, wide } = r.path, high = 1.15, EYE = 0.09, eye = (s: number): number => Math.round((s + half) / 1.75) * 1.75 - half;
    let was: Vec | null = null;
    for (let s = -half; s <= half + 0.01; s += 1.75) { const e = r.spot(s, EYE, high); this.box(e.x, e.y, e.z, 0.13, 0.13, 0.05, IRON); if (was) this.line(was, e, r.has || r.over ? 0 : 0.05, 0.03); was = e; }
    const ends = [{ p: feet, over: r.has, edge: r.bends }, ...(r.foe ? [{ p: r.foe.pos, over: r.over && !!r.foe.line?.held, edge: r.foe.line ? r.spot(r.rel(r.foe.line.at).s, wide) : r.bends }] : [])];
    for (const { p, over, edge } of ends) {
      const s = r.rel(p).s, e = r.spot(eye(over ? r.rel(edge).s : s), EYE, high);
      if (over) { const lip = { ...edge, y: edge.y + 0.03 }; this.line(e, lip, 0, 0.034); this.line(lip, this.harness(p, this.scene.hero.facing), 0, 0.034); }
      else this.line(e, this.belt(p), r.has || r.over ? 0 : 0.22, 0.034);
    }
  }

  private brought(all: Brought, dt: number, eye: THREE.Camera): void {
    const h = this.scene.hero;
    for (const t of all.all) {
      if (t.ring && t.state === 'up') this.ring(t.ring, h.hook?.id === t.ring.id, eye);
      if (t instanceof Awning) this.awning(t);
      else if (t instanceof Street) this.street(t, dt);
      else if (t instanceof Cart) this.cart(t, dt);
      else if (t instanceof Sandbag) {
        const { bag, rope, hook, up } = t.o, y = t.height, top = Math.max(bag.y, hook.y) + 0.9;
        this.box(bag.x, y + 0.22, bag.z, 0.5, 0.34, 0.5, SACK); this.box(bag.x, y - 0.06, bag.z, 0.58, 0.36, 0.58, SACK); this.box(bag.x, y + 0.45, bag.z, 0.14, 0.2, 0.14, HEMP);
        this.box(bag.x, top, bag.z, 0.2, 0.26, 0.2, IRON); this.box(rope.x, top, rope.z, 0.2, 0.26, 0.2, IRON); this.beam({ x: bag.x, y: top, z: bag.z }, { x: rope.x, y: top, z: rope.z }, 0.035, HEMP);
        if (t.state !== 'down') this.beam({ x: bag.x, y: top, z: bag.z }, { x: bag.x, y: y + 0.5, z: bag.z }, 0.035, HEMP);
        // made fast to a pin at hand height; when it is cut its end runs up, and hangs there for him
        const low = t.state === 'up' ? rope.y - 0.5 : lerp(rope.y, hook.y, t.state === 'down' ? 1 : clamp(t.t / 0.4, 0, 1));
        if (t.state === 'up') { this.beam({ x: rope.x, y: top, z: rope.z }, { x: rope.x, y: low, z: rope.z }, 0.05, HEMP); this.box(rope.x, low, rope.z, 0.34, 0.07, 0.07, WOOD); this.box(rope.x, low / 2, rope.z, 0.09, low, 0.09, WOOD); }
        else this.beam({ x: rope.x, y: top, z: rope.z }, { x: hook.x, y: low, z: hook.z }, 0.045, HEMP);
        if (t.state === 'down' && h.pos.y < up.y - 1) this.ring(hook, h.hook?.id === `${t.id}-rope`, eye);
      }
    }
  }
  /** the cloth over whoever is under it: his height where he is, and down to the floor round him */
  private awning(t: Awning): void {
    const c = this.cloths.get(t)!, { at, hx, hz, high, pole } = t.o;
    if (t.state === 'up') { const y = at.y + high; for (const s of [-1, 1]) this.beam({ x: at.x + s * hx, y: at.y, z: at.z - hz }, { x: at.x + s * hx, y: y - 0.35, z: at.z - hz }, 0.07, WOOD); }
    else { const k = t.state === 'down' ? 1 : clamp(t.t / 0.42, 0, 1); for (const s of [-1, 1]) { const x = at.x + s * hx, a = k * 1.45; this.beam({ x, y: at.y + 0.04, z: at.z - hz }, { x: x + s * 0.2 * k, y: at.y + 0.04 + (high - 0.35) * Math.cos(a), z: at.z - hz - (high - 0.35) * Math.sin(a) }, 0.07, WOOD); } }
    void pole;
    if (c.still && t.state !== 'falling' && !t.under.size) return;
    const pos = c.mesh.geometry.getAttribute('position') as THREE.BufferAttribute, men: Foe[] = [...t.under.keys()], k = t.state === 'up' ? 0 : t.state === 'down' ? 1 : clamp(t.t / 0.42, 0, 1);
    for (let i = 0; i < pos.count; i++) {
      const u = (i % (COLS + 1)) / COLS, v = Math.floor(i / (COLS + 1)) / ROWS, x = at.x + (u - 0.5) * 2 * hx, z = at.z + (v - 0.5) * 2 * hz;
      // hung from the back, lower in front, with a belly; coming down, the middle hangs back in the air under it
      const hung = high - 0.35 + 0.35 * v - 0.1 * Math.sin(u * Math.PI * 4) ** 2, late = clamp(k * 1.35 - 0.35 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0, 1) ** 2;
      let y = 0.03 + 0.05 * Math.abs(Math.sin(u * 23 + v * 9)) * k;
      for (const f of men) { const d = Math.hypot(x - f.pos.x, z - f.pos.z), top = f.st === 'down' ? 0.5 : 1.25 + 0.06 * Math.sin(this.t * 9 + f.id); y = Math.max(y, top * clamp(1.28 - d / 0.62, 0, 1) ** 0.8 + 0.02 * Math.sin(d * 30)); }
      pos.setXYZ(i, x, at.y + lerp(hung, y, late), z);
    }
    pos.needsUpdate = true; c.mesh.geometry.computeVertexNormals(); c.still = t.state !== 'falling';
  }
  private street(t: Street, dt: number): void {
    const c = this.cloths.get(t)!, { at, yaw, half, high, cleat } = t.o, low = at.y + t.bottom, sn = Math.sin(yaw), cs = Math.cos(yaw);
    if (t.state === 'falling') c.wave = 1; else c.wave = Math.max(0, c.wave - dt * 0.7);
    for (const s of [-1, 1]) this.beam({ x: at.x + cs * half * s * 0.8, y: low + high, z: at.z - sn * half * s * 0.8 }, { x: at.x + cs * half * s * 0.8, y: at.y + high * 2 + 1.7, z: at.z - sn * half * s * 0.8 }, 0.03, HEMP);
    for (const y of [low, low + high]) this.beam({ x: at.x - cs * half, y, z: at.z + sn * half }, { x: at.x + cs * half, y, z: at.z - sn * half }, 0.09, WOOD);
    if (t.state === 'up') this.beam(cleat, { x: cleat.x, y: at.y + high * 2 + 1.6, z: cleat.z }, 0.04, HEMP);
    this.box(cleat.x, cleat.y, cleat.z, 0.3, 0.07, 0.07, WOOD);
    const pos = c.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    c.mesh.position.set(at.x, low + high / 2, at.z); c.mesh.rotation.y = yaw;
    if (c.still && c.wave <= 0) return;
    for (let i = 0; i < pos.count; i++) { const v = Math.floor(i / (COLS + 1)) / ROWS; pos.setZ(i, (0.05 + 0.2 * c.wave) * Math.sin(pos.getX(i) * 2.1 + v * 3 + this.t * 6 * c.wave) * Math.sin(v * Math.PI)); }
    pos.needsUpdate = true; c.mesh.geometry.computeVertexNormals(); c.still = c.wave <= 0;
  }
  private cart(t: Cart, dt: number): void {
    const { hx, hy, hz } = t.size, q = new THREE.Quaternion().setFromAxisAngle(UP, t.yaw).multiply(new THREE.Quaternion().setFromAxisAngle(X, t.dips)), shake = t.state === 'falling' ? 0.03 * Math.sin(this.t * 61) : 0;
    const put = (x: number, y: number, z: number, sx: number, sy: number, sz: number, c: THREE.Color): void => { const v = this.d.set(x, y + shake, z).applyQuaternion(q); this.box(t.pos.x + v.x, t.pos.y + v.y, t.pos.z + v.z, sx, sy, sz, c, q); };
    put(0, 0.5, 0, hx * 1.9, 0.09, hz * 2, WOOD);
    for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) { for (const a of [0, Math.PI / 4]) { const w = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X, a + t.far / 0.3)), v = this.d.set(s * hx, 0.3, z * hz).applyQuaternion(q); this.box(t.pos.x + v.x, t.pos.y + v.y, t.pos.z + v.z, 0.08, 0.52, 0.52, IRON, w); } }
    for (const [x, y, z, a] of [[-0.3, 0.78, -0.55, 0.52], [0.32, 0.76, -0.5, 0.46], [-0.28, 0.79, 0.12, 0.54], [0.33, 0.76, 0.2, 0.46], [0, 0.78, 0.72, 0.5], [0, 1.2, -0.3, 0.42]]) put(x, y, z, a, a, a, CRATE);
    if (t.state === 'up') { const { brake } = t.o; this.beam({ x: brake.x, y: t.pos.y + 0.4, z: brake.z }, brake, 0.05, IRON); }
    if (t.state === 'falling' && (this.rumble -= dt) <= 0) { this.rumble = 0.11; Sounds.now?.play('cart', { pos: t.pos, volume: 0.6 + t.speed * 0.05, pitch: 0.6 + t.speed * 0.03 }); }
    void hy;
  }
}
