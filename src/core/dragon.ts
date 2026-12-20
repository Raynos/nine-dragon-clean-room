// The Dragon of Nine Coils: the city's guardian, wound into one raging body by the Abbot's wires.
// It is fought on the Dragon Crown in the typhoon: it circles in the storm, rakes the ring with its
// length, breathes lightning, and brings its head down on you. Then, for a few breaths, you can reach it.
import * as THREE from 'three';
import type { Game, Hit, Target } from './game';
import { GeoBuilder, mul, rgb, type RGB } from '../world/geo';
import { NEON } from '../world/theme';
import { PAGODA } from '../world/rail';
import { audio } from './audio';
import type { EnemySpec } from '../game/types';

const SEGS = 46, GAP = 1.85;
const CY = PAGODA.crownY, AR = PAGODA.crownR - 1;
type Mode = 'rise' | 'circle' | 'sweep' | 'slam' | 'rest' | 'breath' | 'dying';

function segMesh(kind: 'body' | 'leg' | 'tail' | 'head', fin = 1): THREE.Group {
  // built with +y forward, -z up (the back), +z down (the belly); turned to face +z below
  const b = new GeoBuilder(0);
  const ink: RGB = [0.06, 0.1, 0.19], ink2: RGB = [0.13, 0.2, 0.34], gold = rgb(0xc9a24e), red = rgb(0xa02a22), bone = rgb(0xd8ccb0), vein = NEON.cyan;
  const g4: [number, number, number, number] = [0.4, 0, 0, 0];
  if (kind === 'head') {
    b.cyl('solid', 0, -1.9, 0, 1.0, 1.35, 2.2, 8, ink, { cTop: ink2 });                 // skull
    b.cyl('solid', 0, 0.3, 0, 1.35, 0.85, 2.6, 8, ink2, { cTop: mul(ink2, 1.3) });      // snout
    b.box('solid', 0, 2.95, -0.1, 1.25, 0.5, 0.9, mul(ink2, 1.4));                       // nose
    b.box('solid', 0, 1.2, 0.95, 1.3, 3.4, 0.36, red);                                   // lower jaw
    b.box('neon', 0, 1.6, 0.66, 1.0, 2.4, 0.1, NEON.amber, { params: [3.2, 0, 0, 0.3] }); // the fire behind the teeth
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box('solid', s * 0.62, 0.4 + i * 0.46, 0.6, 0.12, 0.2, 0.42, bone);
    for (const s of [-1, 1]) {
      b.ball('neon', s * 0.98, 0.1, -0.5, 0.26, 0.42, 0.3, NEON.amber, { params: [6, 0, 0, 0.2], seg: 6, rings: 4 });
      b.box('solid', s * 0.95, 0.15, -0.86, 0.5, 1.1, 0.16, gold, { params: g4 });       // brow
      // antlers
      b.beam('solid', [s * 0.7, -0.9, -1.1], [s * 1.5, -2.6, -2.7], 0.24, 0.24, gold, undefined, g4);
      b.beam('solid', [s * 1.5, -2.6, -2.7], [s * 2.6, -3.3, -4.0], 0.17, 0.17, gold, undefined, g4);
      b.beam('solid', [s * 1.2, -2.0, -2.1], [s * 0.9, -3.8, -3.3], 0.15, 0.15, gold, undefined, g4);
      b.beam('solid', [s * 2.0, -2.9, -3.3], [s * 2.3, -4.4, -3.6], 0.12, 0.12, gold, undefined, g4);
      // whiskers of live wire, trailing
      b.beam('neon', [s * 0.8, 2.6, 0.2], [s * 2.8, 1.4, 0.5], 0.08, 0.08, vein, undefined, [3, 0, 0, 0.5]);
      b.beam('neon', [s * 2.8, 1.4, 0.5], [s * 3.6, -1.6, 0.2], 0.06, 0.06, vein, undefined, [3, 0, 0, 0.5]);
      b.beam('neon', [s * 3.6, -1.6, 0.2], [s * 3.3, -4.6, -0.4], 0.04, 0.04, vein, undefined, [3, 0, 0, 0.5]);
      // mane: flame tongues swept back along the jaw
      for (let k = 0; k < 4; k++) b.beam('solid', [s * 1.15, -1.4 - k * 0.2, 0.7 - k * 0.5], [s * (1.9 + k * 0.15), -3.6 - k * 0.5, 0.9 - k * 0.7], 0.5 - k * 0.07, 0.14, k % 2 ? gold : red, undefined, k % 2 ? g4 : undefined);
    }
    for (let k = 0; k < 4; k++) b.beam('solid', [0, -1.6 + k * 0.1, -1.2], [0, -3.4 - k * 0.5, -2.0 - k * 0.5], 0.16, 0.7 - k * 0.1, red);
    b.ball('neon', 0, -0.5, -1.22, 0.36, 0.36, 0.3, NEON.white, { params: [6, 0, 0, 0.2], seg: 6, rings: 4 }); // the pearl in its brow
  } else {
    const r1 = kind === 'tail' ? 0.4 : 1;
    b.cyl('solid', 0, -1.05, 0, 1, r1, 2.1, 8, ink, { cTop: ink2 });
    // belly plates
    b.box('solid', 0, 0, 0.84, 1.0, 2.0, 0.3, bone);
    b.box('solid', 0, -0.5, 0.92, 0.9, 0.12, 0.2, red);
    b.box('solid', 0, 0.5, 0.92, 0.9, 0.12, 0.2, red);
    // scale band and the vein that runs the length of the city
    b.cyl('solid', 0, -1.0, 0, 1.05, 1.05, 0.16, 8, gold, { caps: false, params: g4 });
    for (const s of [-1, 1]) b.box('neon', s * 0.72, 0, -0.74, 0.06, 1.9, 0.06, vein, { params: [1.5, 0, 0, 0.4] });
    // dorsal fin: a sawtooth down the whole back
    b.beam('solid', [0, 0.9, -0.9], [0, -0.9, -0.95 - 1.15 * fin], 0.14, 1.1 * fin, red);
    b.beam('solid', [0, 0.1, -1.0], [0, -1.0, -1.1 - 1.3 * fin], 0.08, 0.5 * fin, gold, undefined, g4);
    if (kind === 'leg') for (const s of [-1, 1]) {
      b.beam('solid', [s * 0.8, 0, 0.3], [s * 2.2, -0.9, 1.3], 0.5, 0.5, ink2);
      b.beam('solid', [s * 2.2, -0.9, 1.3], [s * 2.5, 0.9, 2.5], 0.36, 0.36, ink);
      for (const k of [-1, 0, 1]) b.beam('solid', [s * 2.5, 0.9, 2.5], [s * (2.6 + k * 0.4), 1.9, 2.9 + Math.abs(k) * -0.1], 0.12, 0.12, gold, undefined, g4);
    }
    if (kind === 'tail') for (let k = 0; k < 5; k++) b.beam('solid', [0, -0.6, 0], [(k - 2) * 0.7, -3.2, (k % 2) * 0.5 - 0.6], 0.5, 0.12, k % 2 ? gold : red, undefined, k % 2 ? g4 : undefined);
  }
  const inner = b.build();
  inner.rotation.x = Math.PI / 2;
  const g = new THREE.Group();
  g.add(inner);
  g.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; o.matrixAutoUpdate = true; });
  return g;
}

export class Dragon {
  active = false;
  hp = 1; maxHp = 1;
  spec!: EnemySpec;
  phase = 1;
  private segs: THREE.Group[] = [];
  private hist: THREE.Vector3[] = [];
  private head = new THREE.Vector3(0, CY - 80, 0);
  private vel = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private mode: Mode = 'rise';
  private t = 0;
  private ang = 0;
  private n = 0;
  private a = new THREE.Vector3(); private b = new THREE.Vector3();
  private hitCd = 0;
  private storm = 0;
  private targets: Target[] = [];
  private engaged = false;
  private lastBy: Hit['by'] = 'other';
  private seq: { t: number; f: () => void }[] = [];
  private clock = 0;
  private want = new THREE.Vector3();

  constructor(private game: Game) {
    game.world.spawnHooks.push((quest, s) => {
      if (s.typeId !== 'dragon_of_nine_coils') return false;
      void quest;
      this.begin(s.level ?? 20);
      return true;
    });
  }

  private begin(level: number) {
    const g = this.game;
    if (this.active) return;
    this.active = true; this.engaged = false; this.phase = 1; this.n = 0;
    this.spec = g.rpg.rollEnemy('dragon_of_nine_coils', level);
    this.hp = this.maxHp = this.spec.maxHp;
    if (!this.segs.length) {
      for (let i = 0; i < SEGS; i++) {
        const m = segMesh(i === 0 ? 'head' : i === SEGS - 1 ? 'tail' : i === 7 || i === 24 ? 'leg' : 'body', i < 3 ? 1.5 : Math.max(0.35, 1.15 - i * 0.018) * (i % 2 ? 1 : 0.8));
        g.pipe.scene.add(m);
        this.segs.push(m);
      }
    }
    for (const s of this.segs) s.visible = true;
    this.head.set(0, CY - 70, 30);
    this.hist.length = 0;
    for (let i = 0; i < SEGS * 8; i++) this.hist.push(new THREE.Vector3(0, CY - 70 - i * 0.4, 30));
    this.mode = 'rise'; this.t = 0; this.ang = Math.PI / 2;
    // what can be struck: the head, and three coils of the body at reduced effect
    const mk = (idx: number, radius: number, k: number): Target => {
      const self = this;
      return {
        pos: new THREE.Vector3(), radius, height: radius * 1.6, spec: this.spec,
        get alive() { return self.active && self.hp > 0 && self.mode !== 'rise'; },
        takeHit(h: Hit) { self.hurt(h, k, idx); },
      } as Target;
    };
    this.targets = [mk(0, 2.4, 1), mk(9, 1.9, 0.5), mk(20, 1.9, 0.5), mk(31, 1.7, 0.5)];
    for (const t of this.targets) g.extraTargets.push(t);
  }

  private hurt(h: Hit, k: number, idx: number) {
    const g = this.game;
    if (this.hp <= 0 || this.mode === 'dying') return;
    const rest = this.mode === 'rest' ? 1.6 : 1;
    const amt = Math.max(1, Math.round(h.amount * k * rest));
    this.hp -= amt;
    this.lastBy = h.by;
    const p = this.targets.find((t) => t.radius && this.segIndex(t) === idx)?.pos ?? this.head;
    g.hud.damageNumber({ x: p.x, y: p.y + 2.4, z: p.z }, amt, h.crit || rest > 1);
    g.fx.hit(new THREE.Vector3(p.x, p.y + 1.2, p.z), h.dir, 0xffd27a, h.heavy);
    if (this.hp <= 0) this.die();
  }
  private segIndex(t: Target) { return [0, 9, 20, 31][this.targets.indexOf(t)] ?? 0; }
  private at(t: number, f: () => void) { this.seq.push({ t: this.clock + t, f }); }
  private dmg(mul: number) { return Math.round(this.game.rpg.enemyHit(this.spec, mul)); }
  private rim(a: number, r: number, y: number, out: THREE.Vector3) { return out.set(Math.cos(a) * r, CY + y, Math.sin(a) * r); }

  private next() {
    const g = this.game, pl = g.player.pos, k = this.n++;
    const order: Mode[] = this.phase === 1 ? ['sweep', 'slam'] : this.phase === 2 ? ['breath', 'sweep', 'slam'] : ['sweep', 'breath', 'sweep', 'slam'];
    const m = order[k % order.length];
    this.t = 0;
    if (m === 'sweep') {
      // rake the ring with its whole length, low, along a line through where you stand
      const a = Math.atan2(pl.z, pl.x) + (Math.random() - 0.5) * 0.8 + Math.PI / 2;
      this.a.set(Math.cos(a) * 44, CY + 9, Math.sin(a) * 44);
      this.b.set(-Math.cos(a) * 44, CY + 9, -Math.sin(a) * 44);
      const off = new THREE.Vector3(pl.x, 0, pl.z).projectOnVector(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)));
      this.a.add(off); this.b.add(off);
      for (let i = -4; i <= 4; i++) { const u = 0.5 + i * 0.045; g.shots.strike(this.a.x + (this.b.x - this.a.x) * u, CY, this.a.z + (this.b.z - this.a.z) * u, 2.8, 1.7 + Math.abs(i) * 0.03, 0, 0xffd27a); }
      g.sfx('dragon_roar', this.head, 0.7);
    } else if (m === 'slam') {
      this.a.set(pl.x * 0.9, CY, pl.z * 0.9);
      g.shots.strike(this.a.x, CY, this.a.z, 6.5, 2.3, this.dmg(1.5), 0xff5a36);
      g.sfx('dragon_roar', this.head, 0.9);
    } else {
      // hang off the rim and breathe a line of lightning across the ring
      const a = Math.atan2(pl.z, pl.x) + Math.PI;
      this.rim(a, AR + 9, 7, this.a);
      const sw = (Math.random() < 0.5 ? 1 : -1) * 0.9, base = Math.atan2(pl.z - this.a.z, pl.x - this.a.x);
      const n = this.phase === 3 ? 16 : 12;
      for (let i = 0; i < n; i++) this.at(1.5 + i * 0.13, () => {
        const ang = base - sw + (2 * sw * i) / (n - 1);
        for (let d = 8; d < AR * 2 + 10; d += 5.2) { const x = this.a.x + Math.cos(ang) * d, z = this.a.z + Math.sin(ang) * d; if (Math.hypot(x, z) < AR + 1) g.shots.strike(x, CY, z, 2.5, 0.75, this.dmg(0.9), 0x8fd8ff); }
        if (i % 3 === 0) g.sfx('thunder_crack', this.head, 0.5);
      });
    }
    this.mode = m;
  }

  private die() {
    const g = this.game;
    this.mode = 'dying'; this.t = 0; this.hp = 0;
    g.slowmo(0.15, 2.6); g.cam.shake(1.2);
    g.sfx('dragon_roar', this.head);
    g.hud.banner('九龍歸一', 'Nine Dragons Return to One', 'The storm lets go');
    audio.setMood('victory');
    // what it called up goes with it
    for (const o of g.enemies.all) if (o.alive && o.place === 'dragon_crown') o.takeHit({ amount: o.spec.maxHp * 9, crit: false, dir: new THREE.Vector3(0, 1, 0), knock: 0, stagger: 1, by: 'other' });
    for (let i = 0; i < SEGS; i++) this.at(0.4 + i * 0.07, () => {
      const s = this.segs[i];
      if (!s.visible) return;
      s.visible = false;
      g.fx.firework(s.position, i === 0 ? 2.4 : 0.9);
      if (i % 5 === 0) g.sfx('firework_burst', s.position, 0.6);
    });
    this.at(0.4 + SEGS * 0.07 + 0.8, () => {
      this.active = false;
      for (const t of this.targets) { const k = g.extraTargets.indexOf(t); if (k >= 0) g.extraTargets.splice(k, 1); }
      g.dungeons.ext = null;
      g.cam.focus = null;
      g.musicLock = false;
      const p = g.player.pos;
      g.rpg.state.flags['cleared:dragon'] = true;
      g.rpg.dispatch({ type: 'enemy_killed', spec: this.spec, cityLevel: 9, place: 'dragon_crown', pos: { x: p.x, y: p.y, z: p.z }, by: this.lastBy });
      g.weather?.calm();
    });
  }

  /** the storm it brings: sideways rain, no umbrella, a push toward the rim */
  private typhoon(_dt: number, on: boolean) {
    // the weather system owns wind, rain and the umbrella; the dragon only asks for the storm
    if (on) this.game.weather?.force('typhoon');
    void this.storm;
  }

  update(dt: number) {
    if (!this.active) return;
    const g = this.game, pl = g.player, head = this.head;
    this.clock += dt; this.t += dt; this.hitCd -= dt;
    for (let i = this.seq.length - 1; i >= 0; i--) if (this.seq[i].t <= this.clock) { const f = this.seq[i].f; this.seq.splice(i, 1); f(); }
    const onCrown = g.level === 9 && pl.pos.y > CY - 3 && Math.hypot(pl.pos.x, pl.pos.z) < AR + 4;
    this.typhoon(dt, this.mode !== 'dying');
    for (const s of this.segs) s.visible = s.visible && g.level >= 8;

    // ---- phases
    const frac = this.hp / this.maxHp;
    const ph = frac < 0.34 ? 3 : frac < 0.67 ? 2 : 1;
    if (ph > this.phase && this.mode !== 'dying') {
      this.phase = ph;
      g.hud.banner(ph === 2 ? '雷' : '九', ph === 2 ? 'The storm answers it' : 'All nine coils', this.spec.name);
      g.sfx('dragon_roar', head); g.cam.shake(1); g.slowmo(0.4, 0.8);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; g.shots.strike(Math.cos(a) * (AR - 3), CY, Math.sin(a) * (AR - 3), 3, 1.2 + i * 0.1, this.dmg(1), 0xb48cff); }
      if (onCrown) for (const e of g.enemies.spawnPack(ph === 2 ? 'typhoon_monk' : 'coil_warden', 2, 0, CY, 0, { place: 'dragon_crown', radius: AR - 4, level: 19 })) e.aggro = true;
    }

    // ---- where the head wants to be
    let speed = 26, turn = 2.2;
    const aim = this.aim;
    switch (this.mode) {
      case 'rise': {
        // up out of the Throat, once around the ring, so you see all of it
        this.ang += dt * 0.9;
        this.rim(this.ang, 30, Math.min(8, -70 + this.t * 20), aim);
        speed = 30;
        if (this.t > 5.2) { this.mode = 'circle'; this.t = 0; }
        break;
      }
      case 'circle': {
        this.ang += dt * (0.42 + this.phase * 0.08);
        this.rim(this.ang, 31 + Math.sin(this.clock * 0.7) * 4, 7 + Math.sin(this.clock * 1.1) * 4, aim);
        // typhoon lightning while it circles
        if (this.engaged && Math.random() < dt * (0.5 + this.phase * 0.35)) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * AR, onYou = Math.random() < 0.4; g.shots.strike(onYou ? pl.pos.x : Math.cos(a) * r, CY, onYou ? pl.pos.z : Math.sin(a) * r, 3, 1.1, this.dmg(0.8), 0x8fd8ff); }
        if (this.engaged && this.t > (this.phase === 3 ? 2.6 : 4)) this.next();
        break;
      }
      case 'sweep': {
        const u = Math.min(1, this.t / 4.2);
        if (this.t < 1.6) aim.copy(this.a);
        else { const k = (this.t - 1.6) / 2.6; aim.lerpVectors(this.a, this.b, k); aim.y = CY + 1.5 + Math.abs(k - 0.5) * 12; }
        speed = this.t < 1.6 ? 34 : 38; turn = 4;
        if (u >= 1) { this.ang = Math.atan2(head.z, head.x); this.mode = 'circle'; this.t = 0; }
        break;
      }
      case 'slam': {
        if (this.t < 1.9) aim.set(this.a.x, CY + 22, this.a.z);
        else aim.set(this.a.x, CY + 1.4, this.a.z);
        speed = this.t < 1.9 ? 30 : 60; turn = 5;
        if (this.t > 1.9 && head.y < CY + 2.4) {
          this.mode = 'rest'; this.t = 0;
          g.cam.shake(1); g.sfx('boss_slam', head); g.fx.slam({ x: head.x, y: CY, z: head.z }, 9, 0xff5a36); g.freeze(0.06);
          if (this.phase > 1) g.dungeons.hz.wave({ x: head.x, y: CY, z: head.z }, AR * 2, 12, this.dmg(0.9), 0xff5a36);
          g.hud.toast('Its head is down: strike the pearl', 0xffd27a);
        }
        break;
      }
      case 'rest': {
        aim.set(this.a.x, CY + 1.3, this.a.z); speed = 4;
        if (Math.random() < dt * 14) g.fx.sparkle({ x: head.x, y: head.y + 1.5, z: head.z }, 0xffffff, 2, 1.5);
        if (this.t > (this.phase === 3 ? 4.2 : 5.5)) { this.ang = Math.atan2(head.z, head.x); this.mode = 'circle'; this.t = 0; g.sfx('dragon_roar', head, 0.6); }
        break;
      }
      case 'breath': {
        aim.copy(this.a); speed = 30; turn = 4;
        if (this.t > 1.2 && this.t < 3.6 && Math.random() < dt * 25) g.fx.one(1, head.x, head.y, head.z, (pl.pos.x - head.x) * 0.8, -4, (pl.pos.z - head.z) * 0.8, 0.5, 0.5, 0.05, 0x8fd8ff, 4);
        if (this.t > 4.2) { this.ang = Math.atan2(head.z, head.x); this.mode = 'circle'; this.t = 0; }
        break;
      }
      case 'dying': { aim.set(head.x, head.y + 6, head.z); speed = 5; break; }
    }
    // steer: a heavy thing that turns like a river
    const want = this.want;
    want.copy(aim).sub(head);
    const d = want.length();
    if (d > 0.01) want.multiplyScalar(Math.min(speed, d * 3) / d);
    this.vel.lerp(want, Math.min(1, dt * turn));
    head.addScaledVector(this.vel, dt);

    // ---- the body follows the road the head took
    const h = this.hist;
    if (head.distanceToSquared(h[0]) > 0.09) { const last = h.pop()!; last.copy(head); h.unshift(last); }
    let hi = 0, acc = 0;
    const p = new THREE.Vector3(), prev = new THREE.Vector3().copy(head);
    for (let i = 0; i < SEGS; i++) {
      const need = i * GAP;
      while (hi < h.length - 2 && acc + h[hi].distanceTo(h[hi + 1]) < need) { acc += h[hi].distanceTo(h[hi + 1]); hi++; }
      const sl = h[hi].distanceTo(h[hi + 1]) || 1;
      p.lerpVectors(h[hi], h[hi + 1], Math.min(1, (need - acc) / sl));
      const s = this.segs[i];
      const wob = i === 0 ? 0 : Math.sin(this.clock * 2.2 - i * 0.42) * Math.min(1.2, i * 0.12);
      p.y += wob;
      if (i === 0) { s.position.copy(head); s.lookAt(head.x + this.vel.x, head.y + this.vel.y, head.z + this.vel.z); }
      else { s.position.copy(p); s.lookAt(prev); }
      const taper = i === 0 ? 1.7 : i < 5 ? 0.92 + i * 0.07 : Math.max(0.22, 1.3 * Math.min(1, (SEGS - i) / 20));
      if (i > 0) s.scale.set(taper, taper, 1); else s.scale.setScalar(1.45);
      prev.copy(p);
      // being in the way of it
      if (this.hitCd <= 0 && !pl.dead && this.mode !== 'rest' && this.mode !== 'dying' && this.mode !== 'rise' && i % 2 === 0) {
        const dx = pl.pos.x - p.x, dy = pl.pos.y + 0.9 - p.y, dz = pl.pos.z - p.z;
        if (dx * dx + dy * dy + dz * dz < (taper + 0.9) * (taper + 0.9)) { this.hitCd = 1.1; if (pl.hurt(this.dmg(this.mode === 'sweep' ? 1.3 : 0.9), p, 11, true)) { g.cam.shake(0.8); g.freeze(0.05); } }
      }
    }
    // targets ride the body
    const idx = [0, 9, 20, 31];
    for (let k = 0; k < this.targets.length; k++) { const s = this.segs[idx[k]].position, t = this.targets[k]; t.pos.set(s.x, s.y - t.height * 0.5, s.z); }
    g.fx.hold({ x: head.x, y: head.y, z: head.z }, 0xffb060, 16, 1.2);

    // ---- the fight proper begins when you stand on the ring
    if (!this.engaged && onCrown && this.mode !== 'rise') {
      this.engaged = true;
      g.musicLock = true; audio.setMood('final_boss');
      g.hud.banner('九龍', this.spec.name, 'Cut it apart');
      g.sfx('dragon_roar', head);
      g.rpg.setCheckpoint(9, PAGODA.respawn.x, PAGODA.hubY + 0.02, PAGODA.respawn.z);
    }
    if (pl.dead && this.engaged) { this.engaged = false; this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.15); g.musicLock = false; }
    g.cam.focus = this.engaged && this.mode !== 'dying' ? this.head : null;
    if (this.active) g.dungeons.ext = this.mode === 'dying' ? { name: this.spec.name, zh: this.spec.zh ?? '九龍', frac: 0, phase: 3 } : this.engaged ? { name: this.spec.name, zh: this.spec.zh ?? '九龍', frac, phase: this.phase } : null;
  }
}
