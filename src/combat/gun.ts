// Ranged weapons in first person: view model, firing, reloads, recoil, aim assist for thumbs.
// Crossbow: rapid from the hip; aimed shots are charged bolts that chain between foes.
// Firework launcher: weaving rockets that burst in gold and cinnabar. Thunder talismans: a fan of five.
import * as THREE from 'three';
import type { Game, Target } from '../core/game';
import type { Move } from '../actors/player';
import { WEAPON_COLOR } from '../actors/player';
import { makeCrossbow, makeFirework, makeTalismans } from '../actors/weapons';
import { GeoBuilder, rgb } from '../world/geo';
import { JIAN_1 } from '../actors/clips';
import { clamp, damp, lerp } from '../core/rng';
import type { WeaponId } from '../game/types';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

const SHOT: Record<string, Move> = {
  bolt: { clip: JIAN_1, mul: 1, reach: 0, arc: 0, knock: 1.2, lunge: 0, stop: 0.012, shake: 0.05, stagger: 0.22 },
  charged: { clip: JIAN_1, mul: 2.6, reach: 0, arc: 0, knock: 5, lunge: 0, stop: 0.07, shake: 0.26, stagger: 1.1, heavy: true },
  chain: { clip: JIAN_1, mul: 1.5, reach: 0, arc: 0, knock: 2, lunge: 0, stop: 0, shake: 0.06, stagger: 0.6 },
  rocket: { clip: JIAN_1, mul: 1, reach: 0, arc: 0, knock: 9, lift: 3.2, lunge: 0, stop: 0.05, shake: 0.2, stagger: 1.6, heavy: true },
  thunder: { clip: JIAN_1, mul: 1, reach: 0, arc: 0, knock: 3.5, lunge: 0, stop: 0.02, shake: 0.1, stagger: 0.5 },
};

export class Gun {
  vm = new THREE.Group();
  private hold = new THREE.Group();
  private models = new Map<string, THREE.Group>();
  private armR: THREE.Group; private armL: THREE.Group;
  ammo: Record<string, number> = {};
  private cool = 0;
  private reloadT = 0;
  private reloadDur = 1;
  private charge = 0;
  private kick = 0; private kickV = 0;
  private swayX = 0; private swayY = 0;
  private bobT = 0;
  private raise = 0;
  /** aim-assist target this frame */
  assist: Target | null = null;
  private lookX = 0; private lookY = 0;
  private spread = 0;
  private muzzle = new THREE.Vector3();
  private cur: WeaponId | null = null;
  private swapT = 0;
  private chargeSfx = false;
  private lastYaw = 0; private lastPitch = 0;

  constructor(private game: Game) {
    const cam = game.pipe.camera;
    game.pipe.scene.add(cam);
    cam.add(this.vm);
    this.vm.add(this.hold);
    this.hold.scale.setScalar(0.6);
    const add = (id: string, g: THREE.Group) => {
      // weapons are modelled along +Z; the camera looks down -Z
      const h = new THREE.Group();
      g.rotation.y = Math.PI;
      h.add(g);
      this.hold.add(h);
      this.models.set(id, h);
      h.visible = false;
    };
    add('crossbow', makeCrossbow(WEAPON_COLOR.crossbow).group);
    add('firework', makeFirework(WEAPON_COLOR.firework).group);
    add('thunder', makeTalismans(WEAPON_COLOR.thunder).group);
    // forearms: wide indigo sleeves with cinnabar cuffs; the brass grapple bracer on the left
    const arm = (left: boolean) => {
      const g = new GeoBuilder(0);
      const top = rgb(0x1f2c48), trim = rgb(0xc2402c), skin = rgb(0xe0b890);
      g.box('solid', 0, -0.02, 0.42, 0.13, 0.15, 0.7, top);
      g.box('solid', 0, -0.02, 0.06, 0.14, 0.16, 0.05, trim);
      g.box('solid', 0, 0, -0.03, 0.06, 0.07, 0.14, skin);
      g.box('solid', 0, 0.01, -0.11, 0.07, 0.05, 0.06, skin);
      if (left) { g.box('solid', 0, 0.02, 0.16, 0.14, 0.15, 0.16, rgb(0xd4aa50)); g.box('solid', 0, 0.1, 0.16, 0.05, 0.03, 0.08, rgb(0x2dffa8), { params: [3, 0, 0, 0] }); }
      const grp = g.build();
      grp.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; });
      this.hold.add(grp);
      return grp;
    };
    this.armR = arm(false); this.armL = arm(true);
    this.vm.visible = false;
    this.vm.traverse((o) => { o.renderOrder = 5; });
  }

  private def(w: WeaponId) {
    return this.game.rpg.content.weapons[w];
  }
  private mag(w: WeaponId): number {
    return this.def(w).magSize ?? 6;
  }
  get weapon(): WeaponId | null {
    return this.game.rpg.state.ranged;
  }
  startReload() {
    const w = this.weapon;
    if (!w || this.reloadT > 0 || (this.ammo[w] ?? this.mag(w)) >= this.mag(w)) return;
    this.reloadDur = this.reloadT = this.def(w).reloadSec ?? 1.6;
    this.game.sfx('crossbow_reload', this.game.player.pos, 0.8);
  }

  /** cycle to the next owned weapon of a kind */
  cycle(kind: 'melee' | 'ranged') {
    const g = this.game, st = g.rpg.state;
    const owned = (Object.keys(st.weapons) as WeaponId[]).filter((w) => st.weapons[w] > 0 && g.rpg.content.weapons[w].kind === kind);
    if (owned.length < 1) return;
    const cur = kind === 'melee' ? st.melee : st.ranged;
    const next = owned[(owned.indexOf(cur as WeaponId) + 1) % owned.length];
    if (next !== cur) { g.rpg.equip(next); g.sfx('weapon_swap', g.player.pos, 0.7); g.hud.toast(`${g.rpg.content.weapons[next].zh} · ${g.rpg.content.weapons[next].name}`, WEAPON_COLOR[next]); }
    g.player.drawn = kind;
    this.swapT = 0.25; this.reloadT = 0; this.charge = 0;
  }

  update(dt: number, real: number) {
    const g = this.game, pl = g.player, cam = g.cam, inp = g.input;
    // ---- holster / swap
    if (inp.consume('holster') && !pl.dead && !pl.busy) {
      if (g.rpg.state.ranged) { pl.drawn = pl.drawn === 'ranged' ? 'melee' : 'ranged'; g.sfx(pl.drawn === 'ranged' ? 'weapon_swap' : 'holster', pl.pos, 0.7); this.reloadT = 0; this.charge = 0; }
      else g.hud.toast('No ranged weapon yet', 0xaab4c8);
    }
    if (inp.consume('nextMelee')) this.cycle('melee');
    if (inp.consume('nextRanged') && g.rpg.state.ranged) this.cycle('ranged');
    if (!g.rpg.state.ranged && pl.drawn === 'ranged') pl.drawn = 'melee';
    const w = this.weapon;
    const active = pl.drawn === 'ranged' && !!w && !pl.dead && !pl.busy;
    inp.rangedMode = active;
    this.cool -= dt;
    this.swapT -= dt;
    if (w && this.ammo[w] === undefined) this.ammo[w] = this.mag(w);

    // ---- aim assist: find what the crosshair is near
    this.assist = null;
    if (active && cam.fp > 0.5) {
      let best = 0.16; // ~9 degrees
      const cp = cam.cam.position;
      for (const t of g.targets) {
        if (!t.alive || t.untargetable) continue;
        _a.set(t.pos.x - cp.x, t.pos.y + t.height * 0.6 - cp.y, t.pos.z - cp.z);
        const d = _a.length();
        if (d > 60) continue;
        const ang = Math.acos(clamp(_a.dot(cam.fwd) / d, -1, 1)) - Math.atan2(t.radius, d);
        if (ang < best) { best = ang; this.assist = t; }
      }
      const t = this.assist;
      if (t && inp.device !== 'desktop') {
        // friction: the crosshair slows over a target; magnetism: it leans in while you are steering
        cam.sens *= 0.6;
        const moving = Math.abs(inp.move.x) + Math.abs(inp.move.y) > 0.2 || Math.abs(cam.yaw - this.lastYaw) + Math.abs(cam.pitch - this.lastPitch) > 0.0004;
        if (moving) {
          _a.set(t.pos.x - cp.x, t.pos.y + t.height * 0.62 - cp.y, t.pos.z - cp.z).normalize();
          const wantYaw = Math.atan2(-_a.x, -_a.z), wantPitch = Math.asin(_a.y);
          let dy = wantYaw - cam.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          const k = Math.min(1, real * (cam.ads > 0.5 ? 5.5 : 3.2));
          cam.yaw += dy * k; cam.pitch += (wantPitch - cam.pitch) * k;
        }
      }
    }
    this.lastYaw = cam.yaw; this.lastPitch = cam.pitch;

    // ---- aiming
    const aiming = active && inp.isHeld('aim') && this.reloadT <= 0;
    cam.adsTarget = aiming ? 1 : 0;
    if (active && w) {
      if (inp.consume('reload')) this.startReload();
      if (this.reloadT > 0) {
        this.reloadT -= dt;
        if (this.reloadT <= 0) { this.ammo[w] = this.mag(w); g.sfx('ui_confirm', undefined, 0.4); }
      }
      // crossbow charge while aiming
      if (w === 'crossbow' && aiming && this.ammo[w] > 0) {
        this.charge = Math.min(1, this.charge + dt / 0.55);
        if (!this.chargeSfx && this.charge > 0.05) { this.chargeSfx = true; g.sfx('crossbow_charge', pl.pos, 0.6); }
      } else { this.charge = Math.max(0, this.charge - dt * 3); this.chargeSfx = false; }
      const firing = inp.isHeld('fire') || inp.consume('fire', 0.12);
      if (firing && this.cool <= 0 && this.reloadT <= 0 && this.swapT <= 0 && cam.fp > 0.85) {
        if (this.ammo[w] <= 0) { this.startReload(); if (this.reloadT <= 0) g.sfx('dry_fire', pl.pos, 0.6); this.cool = 0.25; }
        else this.fire(w, aiming);
      }
      if (this.ammo[w] <= 0 && this.reloadT <= 0 && this.cool <= 0) this.startReload();
    } else { this.charge = 0; cam.adsTarget = 0; }

    // ---- HUD numbers
    this.spread = damp(this.spread, (active ? 0.012 : 0) + Math.min(0.05, Math.hypot(pl.vel.x, pl.vel.z) * 0.003) * (aiming ? 0.3 : 1) + (pl.grounded ? 0 : 0.02), 12, dt);
    g.spread = this.spread + this.kick * 0.04;
    g.ammoText = active && w ? `<span class="w">${this.def(w).zh}</span>${this.reloadT > 0 ? '· · ·' : this.ammo[w]}<small>/ ${this.mag(w)}</small>` : '';

    this.updateView(dt, real, active, aiming, w);
  }

  private aimPoint(out: THREE.Vector3, spread: number): THREE.Vector3 {
    const g = this.game, cam = g.cam, cp = cam.cam.position;
    _a.copy(cam.fwd);
    if (spread > 0) { _a.x += (Math.random() - 0.5) * spread * 2; _a.y += (Math.random() - 0.5) * spread * 2; _a.z += (Math.random() - 0.5) * spread * 2; _a.normalize(); }
    // bullet magnetism: a near miss on a target becomes a hit
    const t = this.assist;
    if (t) {
      _b.set(t.pos.x - cp.x, t.pos.y + t.height * 0.62 - cp.y, t.pos.z - cp.z);
      const d = _b.length();
      _b.multiplyScalar(1 / d);
      const ang = Math.acos(clamp(_a.dot(_b), -1, 1));
      const lim = (g.input.device === 'desktop' ? 0.012 : 0.05) + Math.atan2(t.radius, d);
      if (ang < lim) _a.lerp(_b, g.input.device === 'desktop' ? 0.5 : 0.85).normalize();
    }
    const hit = g.phys.cast(cp.x, cp.y, cp.z, _a.x, _a.y, _a.z, 160);
    return out.copy(cp).addScaledVector(_a, hit ? hit.t : 160);
  }

  private fire(w: WeaponId, aiming: boolean) {
    const g = this.game, cam = g.cam, pl = g.player;
    const def = this.def(w);
    const from = this.muzzle.clone();
    const color = WEAPON_COLOR[w];
    this.ammo[w]--;
    if (w === 'crossbow') {
      const charged = aiming && this.charge >= 0.95 && this.ammo[w] >= 0;
      this.cool = charged ? 0.42 : def.fireInterval ?? 0.16;
      const tgt = this.aimPoint(_c, charged ? 0 : this.spread * 0.5);
      const dir = tgt.clone().sub(from).normalize();
      g.shots.playerBolt(from, dir, charged ? 150 : 110, color, (t, p, n) => {
        if (t) {
          const head = p.y > t.pos.y + t.height * 0.8;
          const r = g.playerStrike(t, 'crossbow', { ...(charged ? SHOT.charged : SHOT.bolt), mul: (charged ? SHOT.charged.mul : 1) * (head ? 1.5 : 1) }, { point: p, dir, charged, quiet: !charged });
          g.hud.hitMarker(r.killed);
          if (charged) this.chain(t, p);
        } else g.fx.clang(p, n, color);
      }, charged ? 0.12 : 0.05, charged ? 4 : 2.4);
      g.sfx('crossbow_shot', pl.pos, charged ? 1 : 0.75);
      cam.kick(charged ? 0.035 : 0.011, (Math.random() - 0.5) * 0.008);
      this.kickV += charged ? 9 : 4.5;
      if (charged) { cam.shake(0.18); cam.punch(2.5); this.charge = 0; this.chargeSfx = false; g.fx.light(from, color, 9, 0.2); }
      g.fx.one(4, from.x, from.y, from.z, 0, 0, 0, 0.07, 0.08, charged ? 0.5 : 0.22, color, 3);
    } else if (w === 'firework') {
      this.cool = def.fireInterval ?? 0.9;
      const tgt = this.aimPoint(_c, 0);
      const dir = tgt.clone().sub(from).normalize();
      g.shots.rocket(from, dir, aiming ? this.assist : null, (_t, p) => this.burst(p));
      g.sfx('firework_launch', pl.pos, 1);
      g.sfx('firework_whistle', pl.pos, 0.6);
      cam.kick(0.06, (Math.random() - 0.5) * 0.02); cam.shake(0.3); cam.punch(4);
      this.kickV += 14;
      g.fx.burst(from, { kind: 0, n: 14, v0: 3, v1: 10, dir, cone: 0.7, life0: 0.2, life1: 0.5, size0: 0.03, color: 0xffd27a, color2: 0xff5a36, grav: 8, drag: 2, glow: 4 });
      g.fx.puff(from, 0xa08a80, 4, 0.8);
      g.fx.light(from, 0xffb040, 12, 0.25);
    } else {
      // thunder talismans: five paper slips fan out and call lightning where they land
      this.cool = def.fireInterval ?? 0.7;
      const tgt = this.aimPoint(_c, 0);
      const base = tgt.clone().sub(from).normalize();
      for (let i = -2; i <= 2; i++) {
        const dir = base.clone().addScaledVector(cam.right, i * (aiming ? 0.03 : 0.075)).normalize();
        g.shots.playerBolt(from, dir, 70, color, (t, p, n) => {
          if (t) { const r = g.playerStrike(t, 'thunder', SHOT.thunder, { point: p, dir, quiet: true }); if (i === 0) g.hud.hitMarker(r.killed); }
          else g.fx.clang(p, n, color);
          const top = p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 9, (Math.random() - 0.5) * 2));
          const bm = g.fx.beam(color, 0.16, 'bolt'); bm.set(top, p); bm.jitter = 1.6; bm.autoRemove = true; bm.life = bm.max = 0.16;
          if (i === 0) { g.sfx('thunder_crack', p, 0.9); g.fx.light(p, color, 12, 0.2); }
        }, 0.07, 1.2);
      }
      g.sfx('thunder_shot', pl.pos, 1);
      cam.kick(0.04, 0); cam.shake(0.22);
      this.kickV += 10;
      g.fx.light(from, color, 10, 0.2);
    }
    this.spread += w === 'crossbow' ? 0.006 : 0.02;
  }

  /** charged bolt: lightning runs across the wet stone to nearby foes */
  private chain(first: Target, p: THREE.Vector3) {
    const g = this.game;
    const hit = new Set<Target>([first]);
    let from = new THREE.Vector3(first.pos.x, p.y, first.pos.z);
    let cur = first;
    for (let n = 0; n < 4; n++) {
      let best: Target | null = null, bd = 9.5;
      for (const t of g.targets) {
        if (!t.alive || hit.has(t)) continue;
        const d = Math.hypot(t.pos.x - cur.pos.x, t.pos.z - cur.pos.z);
        if (d < bd && Math.abs(t.pos.y - cur.pos.y) < 4) { bd = d; best = t; }
      }
      if (!best) break;
      hit.add(best);
      const to = new THREE.Vector3(best.pos.x, best.pos.y + best.height * 0.6, best.pos.z);
      for (let k = 0; k < 2; k++) { const bm = g.fx.beam(k ? 0xffffff : WEAPON_COLOR.crossbow, k ? 0.05 : 0.2, 'bolt'); bm.set(from, to); bm.jitter = 0.9; bm.autoRemove = true; bm.life = bm.max = 0.2 + n * 0.03; }
      // the arc skitters along the ground between them
      for (let s = 0; s < 6; s++) { const k = s / 6; g.fx.one(0, lerp(from.x, to.x, k), cur.pos.y + 0.1, lerp(from.z, to.z, k), (Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4, 0.3, 0.03, 0.03, WEAPON_COLOR.crossbow, 4, 12, 1); }
      g.playerStrike(best, 'crossbow', { ...SHOT.chain, mul: SHOT.chain.mul * Math.pow(0.8, n) }, { point: to, quiet: true, charged: true });
      from = to; cur = best;
    }
    if (hit.size > 1) g.sfx('crossbow_chain', p, 0.9);
  }

  /** firework burst: everything within the bloom is thrown */
  private burst(p: THREE.Vector3) {
    const g = this.game, pl = g.player;
    g.fx.firework(p, 1);
    g.sfx('firework_burst', p, 1);
    g.cam.shake(clamp(0.9 - pl.pos.distanceTo(p) * 0.035, 0.1, 0.8));
    const R = 5.2;
    let any = false, killed = false;
    for (const t of [...g.targets]) {
      if (!t.alive) continue;
      const d = _a.set(t.pos.x - p.x, t.pos.y + t.height * 0.5 - p.y, t.pos.z - p.z).length();
      if (d > R + t.radius) continue;
      const fall = 1 - 0.55 * clamp(d / R, 0, 1);
      const dir = _a.setY(0).lengthSq() > 0.01 ? _a.clone().normalize() : new THREE.Vector3(0, 0, 1);
      const r = g.playerStrike(t, 'firework', { ...SHOT.rocket, mul: fall, knock: 9 * fall }, { dir, quiet: true });
      any = true; killed = killed || r.killed;
      if (t.alive) t.launch?.(dir.x * 9 * fall, 7 * fall, dir.z * 9 * fall);
    }
    if (any) g.hud.hitMarker(killed);
    // rocket jump: your own blast throws you too (no damage: it is a festival)
    const dp = pl.pos.distanceTo(p);
    if (dp < 3.2) { pl.vel.y = Math.max(pl.vel.y, 11); const k = 6 / Math.max(0.5, dp); pl.vel.x += (pl.pos.x - p.x) * k; pl.vel.z += (pl.pos.z - p.z) * k; pl.grounded = false; }
  }

  private updateView(_dt: number, real: number, active: boolean, aiming: boolean, w: WeaponId | null) {
    const g = this.game, cam = g.cam, pl = g.player, inp = g.input;
    // the weapon comes up as the camera finishes moving into the Courier's eyes
    const want = active && cam.fp > 0.55 && this.swapT <= 0 ? 1 : 0;
    this.raise = clamp(this.raise + (want > this.raise ? 4.5 : -6) * real, 0, 1);
    this.vm.visible = this.raise > 0.01 && cam.fp > 0.5;
    if (this.cur !== w) { this.cur = w; for (const [id, m] of this.models) m.visible = id === w; }
    if (!this.vm.visible) { this.muzzle.copy(cam.cam.position).addScaledVector(cam.fwd, 0.6); return; }
    // spring
    this.kickV += (-this.kick * 190 - this.kickV * 17) * real;
    this.kick += this.kickV * real;
    // sway lags the look; bob follows the stride
    const lx = cam.yaw - this.lookX, ly = cam.pitch - this.lookY;
    this.lookX = cam.yaw; this.lookY = cam.pitch;
    this.swayX = damp(this.swayX, clamp(lx * 3.5, -0.08, 0.08), 9, real);
    this.swayY = damp(this.swayY, clamp(ly * 3.5, -0.08, 0.08), 9, real);
    const sp = Math.hypot(pl.vel.x, pl.vel.z);
    this.bobT += real * (pl.grounded ? sp * 1.9 : 0);
    const bobK = (pl.grounded ? Math.min(1, sp / 5) : 0) * (aiming ? 0.25 : 1);
    const bx = Math.sin(this.bobT * 0.5) * 0.012 * bobK, by = Math.abs(Math.cos(this.bobT * 0.5)) * 0.014 * bobK;
    cam.bob = -by * 0.9;
    const port = cam.portrait ? 1 : 0;
    const ads = cam.ads;
    const r = this.raise, rr = 1 - (1 - r) * (1 - r);
    const rl = this.reloadT > 0 ? Math.sin(Math.PI * clamp(1 - this.reloadT / this.reloadDur, 0, 1)) : 0;
    // hip pose (portrait keeps the weapon nearer the middle, where the narrow view can see it)
    const hx = lerp(lerp(0.2, 0.1, port), 0, ads), hy = lerp(lerp(-0.2, -0.24, port), -0.128, ads), hz = lerp(lerp(-0.5, -0.5, port), -0.4, ads);
    const m = this.models.get(w ?? '')!;
    const px = hx + bx - this.swayX * 0.5, py = hy + by - this.swayY * 0.4 - (1 - rr) * 0.45 - rl * 0.16 - (pl.vel.y < 0 && !pl.grounded ? 0.02 : 0), pz = hz + this.kick * 0.03;
    _e.set(this.swayY * 0.8 + this.kick * 0.045 + (1 - rr) * 0.9 + rl * 0.5, -this.swayX * 0.9 + lerp(0.05, 0, ads), -this.swayX * 0.6 + rl * 0.45 + lerp(-0.05, 0, ads), 'YXZ');
    const hold = this.hold;
    hold.position.set(px, py, pz);
    hold.rotation.copy(_e);
    if (this.charge > 0.2) { hold.position.x += (Math.random() - 0.5) * 0.002 * this.charge; hold.position.y += (Math.random() - 0.5) * 0.002 * this.charge; }
    // arms sit on the weapon: right hand on the grip, left under the fore-end
    const tal = w === 'thunder';
    this.armR.position.set(tal ? 0.02 : 0.005, tal ? -0.04 : -0.1, tal ? 0.1 : 0.1);
    this.armR.rotation.set(0.5, 0.3, 0, 'YXZ');
    this.armL.position.set(tal ? -0.26 : -0.03, tal ? -0.04 : -0.07, tal ? 0.0 : -0.22);
    this.armL.rotation.set(0.42, tal ? -0.3 : -0.85, 0, 'YXZ');
    if (m) {
      const ml = w === 'firework' ? 0.66 : w === 'crossbow' ? 0.5 : 0.3;
      m.updateWorldMatrix(true, false);
      this.muzzle.set(0, w === 'firework' ? 0.04 : 0.01, -ml).applyMatrix4(m.matrixWorld);
      if (this.charge > 0.05) g.fx.hold(this.muzzle, WEAPON_COLOR.crossbow, 2 + this.charge * 4, this.charge);
      if (this.charge > 0.3 && Math.random() < real * 40 * this.charge) g.fx.one(0, this.muzzle.x, this.muzzle.y, this.muzzle.z, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.2, 0.012, 0.012, WEAPON_COLOR.crossbow, 4, 0, 3);
    }
    void inp;
  }
}
