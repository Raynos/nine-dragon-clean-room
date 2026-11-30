// The three mini dungeons (drowned fort, Golden Carp, server pagoda): rooms that wake as you reach
// them, gates that open when a room falls quiet, and a boss with phases at the end of each.
import * as THREE from 'three';
import type { Game } from './game';
import type { Enemy } from '../actors/enemy';
import * as C from '../actors/clips';
import { fxMaterial } from '../render/materials';
import { PAGODA } from '../world/rail';
import { floorY } from './constants';
import { audio } from './audio';
import type { DungeonId } from '../game/types';

type V3 = { x: number; y: number; z: number };
interface Room { x: number; y: number; z: number; r: number; packs: [string, number][]; gate?: string; mobs: Enemy[] | null; done: boolean; }
interface Def {
  id: DungeonId; door: string; place: string; name: string; zh: string;
  rooms: Room[];
  boss: { typeId: string; x: number; y: number; z: number; ax: number; az: number; r: number; lines: [string, string] };
}
const room = (x: number, y: number, z: number, r: number, packs: [string, number][], gate?: string): Room => ({ x, y, z, r, packs, gate, mobs: null, done: false });
const Y1 = floorY(1), T = PAGODA.tiers;

const DEFS: Def[] = [
  {
    id: 'fort', door: 'door_fort', place: 'fort_breach', name: 'The Drowned Fort', zh: '沉寨',
    rooms: [
      room(-170, Y1, -133, 13, [['ghost_soldier', 3], ['ghost_bannerman', 1]]),
      room(-134, Y1, -118, 11, [['drowned_one', 3], ['sump_jiangshi', 1]]),
      room(-98, Y1, -106, 9, [['ghost_soldier', 2], ['net_drowned', 2]]),
    ],
    boss: { typeId: 'drowned_general', x: -98, y: Y1, z: -170, ax: -98, az: -148, r: 15, lines: ['WHO WALKS MY WALL', 'The garrison never left its post'] },
  },
  {
    id: 'restaurant', door: 'door_restaurant', place: 'gangway', name: 'The Golden Carp', zh: '金鯉舫',
    rooms: [
      room(112, Y1 + 0.6, 172, 9, [['carp_waiter', 3], ['carp_croupier', 1]]),
      room(146, Y1 + 0.6, 174, 9, [['carp_bouncer', 2], ['carp_croupier', 2]]),
    ],
    boss: { typeId: 'madam_xu', x: 130, y: Y1 + 7.2, z: 178, ax: 130, az: 172, r: 12, lines: ['YOU WERE NOT ON THE LIST', 'The house always collects'] },
  },
  {
    id: 'pagoda', door: 'door_pagoda', place: 'pagoda_roof', name: 'The Server Pagoda', zh: '機塔',
    rooms: [
      room(0, T[0], 6, 5, [['pagoda_warden', 3]], 'pagoda_gate_1'),
      room(0, T[1], -6, 5, [['wire_acolyte', 2], ['crown_hornet', 2]], 'pagoda_gate_2'),
      room(6, T[2], 0, 5, [['pagoda_warden', 2], ['struck_elder', 1], ['wire_acolyte', 1]], 'pagoda_gate_3'),
    ],
    boss: { typeId: 'abbot_of_wires', x: 0, y: T[3], z: -7.5, ax: 0, az: 0, r: 12, lines: ['I AM THE PRAYER THAT RUNS FOREVER', 'Every wire in the Stack ends here'] },
  },
];

// ---------------------------------------------------------------- hazards bosses throw
interface Wave { x: number; y: number; z: number; r: number; max: number; speed: number; dmg: number; mesh: THREE.Mesh; hit: boolean; }
interface Sweep { e: Enemy; ang: number; rate: number; len: number; t: number; dmg: number; beam: ReturnType<Game['fx']['beam']>; cd: number; }

class Hazards {
  waves: Wave[] = [];
  sweeps: Sweep[] = [];
  private geo: THREE.BufferGeometry;
  constructor(private game: Game) {
    this.geo = new THREE.PlaneGeometry(2, 2);
    this.geo.rotateX(-Math.PI / 2);
  }
  /** a ring of force rolling out along the floor: jump it */
  wave(p: V3, max: number, speed: number, dmg: number, color: number) {
    const mat = fxMaterial(/* glsl */ `
      uniform vec3 uColor; uniform float uR; uniform float uFade;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float d = length(p);
        float w = 0.9 / max(uR, 1.0);
        float rim = smoothstep(w, 0.0, abs(d - 0.97 + w)) + 0.35 * smoothstep(w * 4.0, 0.0, 0.97 - d) * step(d, 0.97);
        float a = rim * uFade * (0.75 + 0.25 * sin(atan(p.y, p.x) * 24.0 - uTime * 9.0));
        gl_FragColor = vec4(uColor * a * 2.6, 0.0);
        gBuf = vec4(0.0);
      }`, { uColor: { value: new THREE.Color(color) }, uR: { value: 1 }, uFade: { value: 1 } });
    const mesh = new THREE.Mesh(this.geo, mat);
    mesh.position.set(p.x, p.y + 0.09, p.z);
    mesh.renderOrder = 17;
    mesh.frustumCulled = false;
    this.game.fx.group.add(mesh);
    this.waves.push({ x: p.x, y: p.y, z: p.z, r: 0.6, max, speed, dmg, mesh, hit: false });
  }
  /** a beam turning about its caster at knee height: jump it or outrun it */
  sweep(e: Enemy, ang: number, rate: number, len: number, dur: number, dmg: number, color: number) {
    const beam = this.game.fx.beam(color, 0.16, 'bolt');
    beam.jitter = 0.25;
    this.sweeps.push({ e, ang, rate, len, t: dur, dmg, beam, cd: 0 });
  }
  clear() {
    for (const w of this.waves) { this.game.fx.group.remove(w.mesh); (w.mesh.material as THREE.Material).dispose(); }
    for (const s of this.sweeps) this.game.fx.removeBeam(s.beam);
    this.waves.length = 0; this.sweeps.length = 0;
  }
  update(dt: number) {
    const g = this.game, pl = g.player;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      const r0 = w.r;
      w.r += w.speed * dt;
      w.mesh.scale.setScalar(w.r);
      const u = (w.mesh.material as THREE.ShaderMaterial).uniforms;
      u.uR.value = w.r; u.uFade.value = Math.min(1, (w.max - w.r) / 3);
      const d = Math.hypot(pl.pos.x - w.x, pl.pos.z - w.z);
      if (!w.hit && d >= r0 - 0.5 && d <= w.r + 0.5 && pl.pos.y - w.y < 0.7 && pl.pos.y - w.y > -1.5 && !pl.dead) {
        w.hit = true;
        if (pl.hurt(w.dmg, new THREE.Vector3(w.x, w.y, w.z), 7, true)) g.cam.shake(0.5);
      }
      if (w.r >= w.max) { g.fx.group.remove(w.mesh); (w.mesh.material as THREE.Material).dispose(); this.waves.splice(i, 1); }
    }
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = this.sweeps.length - 1; i >= 0; i--) {
      const s = this.sweeps[i];
      s.t -= dt; s.cd -= dt;
      s.ang += s.rate * dt;
      const e = s.e, dx = Math.cos(s.ang), dz = Math.sin(s.ang);
      const y = e.pos.y + 0.75;
      a.set(e.pos.x + dx * 1.2, y, e.pos.z + dz * 1.2);
      const hit = g.phys.cast(a.x, y, a.z, dx, 0, dz, s.len);
      const len = hit ? hit.t : s.len;
      b.set(a.x + dx * len, y, a.z + dz * len);
      s.beam.set(a, b);
      if (Math.random() < dt * 30) g.fx.one(1, b.x, y, b.z, (Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.4, 0.12, 0.02, 0xd8b8ff, 3, 6);
      // distance from the Courier to the beam
      const px = pl.pos.x - a.x, pz = pl.pos.z - a.z, along = px * dx + pz * dz, off = Math.abs(px * dz - pz * dx);
      if (s.cd <= 0 && along > 0 && along < len && off < 0.75 && pl.pos.y - e.pos.y < 1.15 && !pl.dead) {
        if (pl.hurt(s.dmg, a, 5, false)) s.cd = 0.7;
      }
      if (s.t <= 0 || !e.alive) { g.fx.removeBeam(s.beam); this.sweeps.splice(i, 1); }
    }
  }
}

// ---------------------------------------------------------------- a boss fight
class Fight {
  e: Enemy;
  phase = 1;
  private cd = 4;
  private hold = 0;
  private seq: { t: number; f: () => void }[] = [];
  private t = 0;
  private n = 0;
  dead = false;
  constructor(private game: Game, private hz: Hazards, public def: Def) {
    const b = def.boss, g = game;
    this.e = g.enemies.spawn(g.rpg.rollEnemy(b.typeId), b.x, b.y, b.z, 'boss', def.place);
    this.e.relentless = true; this.e.leash = 9999; this.e.aggro = true;
    this.e.facing = Math.atan2(g.player.pos.x - b.x, g.player.pos.z - b.z);
    this.e.brain = (dt) => this.brain(dt);
    // the entrance: hold the frame on them for a breath
    this.hold = 2.6;
    this.e.shielded = true;
    this.at(0.5, () => { g.sfx('boss_roar', this.e.pos); g.cam.shake(0.7); g.fx.slam(this.e.pos, 9, this.e.cfg.color); this.e.act(C.E_SLAM, { speed: 0.6 }); });
    this.at(2.5, () => { this.e.shielded = false; });
    g.hud.banner(this.e.spec.zh ?? '', this.e.spec.name, b.lines[0]);
  }
  private at(t: number, f: () => void) { this.seq.push({ t: this.t + t, f }); }
  private dmg(mul: number) { return Math.round(this.game.rpg.enemyHit(this.e.spec, mul)); }
  private rnd(r: number): V3 {
    const b = this.def.boss, a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r;
    return { x: b.ax + Math.cos(a) * d, y: b.y, z: b.az + Math.sin(a) * d };
  }
  private face() { const p = this.game.player.pos, e = this.e; e.facing = Math.atan2(p.x - e.pos.x, p.z - e.pos.z); }

  /** runs inside the boss's own update; true = hold still for a scripted move */
  private brain(dt: number): boolean {
    const g = this.game, e = this.e, b = this.def.boss;
    this.t += dt;
    for (let i = this.seq.length - 1; i >= 0; i--) if (this.seq[i].t <= this.t) { const f = this.seq[i].f; this.seq.splice(i, 1); f(); }
    // phase change
    const frac = e.hp / e.spec.maxHp;
    if (this.phase === 1 && frac < 0.55) {
      this.phase = 2; this.hold = 2.4; this.cd = 2.6; e.shielded = true;
      g.hud.banner('怒', b.lines[1], e.spec.name);
      g.sfx('boss_roar', e.pos); g.cam.shake(0.9); g.slowmo(0.35, 0.9);
      g.fx.slam(e.pos, 12, e.cfg.color); g.fx.sparkle(e.pos, e.cfg.color, 80, 5);
      e.act(C.E_SLAM, { speed: 0.55 });
      this.at(2.3, () => { e.shielded = false; });
      this.adds();
    }
    // keep them in their hall
    const ox = e.pos.x - b.ax, oz = e.pos.z - b.az, od = Math.hypot(ox, oz);
    if (od > b.r + 3 || e.pos.y < b.y - 4) e.putAt(b.ax + (ox / od) * (b.r - 2), b.y + 0.1, b.az + (oz / od) * (b.r - 2));
    if (this.hold > 0) { this.hold -= dt; this.face(); return true; }
    this.cd -= dt;
    if (this.cd <= 0 && e.st !== 'attack' && e.st !== 'stagger' && e.st !== 'air') { this.special(); return true; }
    return false;
  }
  private adds() {
    const g = this.game, b = this.def.boss;
    const type = b.typeId === 'drowned_general' ? 'drowned_one' : b.typeId === 'madam_xu' ? 'carp_waiter' : 'crown_hornet';
    for (const e of g.enemies.spawnPack(type, b.typeId === 'abbot_of_wires' ? 3 : 2, b.ax, b.y, b.az, { place: this.def.place, radius: b.r * 0.7 })) e.aggro = true;
  }
  private special() {
    const g = this.game, e = this.e, pl = g.player, b = this.def.boss, hz = this.hz, p2 = this.phase === 2;
    const k = this.n++;
    const col = e.cfg.color;
    switch (b.typeId) {
      case 'drowned_general': {
        if (k % 3 === 0) {
          // the tide: rings of black water rolling out from the haft
          this.hold = p2 ? 2.6 : 2.2; this.cd = p2 ? 4.5 : 6;
          e.act(C.E_SLAM, { speed: 0.5 });
          g.sfx('boss_roar', e.pos, 0.6);
          const waves = p2 ? 3 : 2;
          for (let i = 0; i < waves; i++) this.at(1.0 + i * 0.7, () => { hz.wave(e.pos, b.r * 2 + 6, 11, this.dmg(0.9), 0x4ac8a8); g.fx.slam(e.pos, 5, col); g.cam.shake(0.5); g.sfx('boss_slam', e.pos); if (i === 0) e.act(C.E_SLAM, { speed: 1.2 }); });
        } else if (k % 3 === 1) {
          // the garrison's mortars: the ground remembers the siege
          this.hold = 1.4; this.cd = p2 ? 4 : 5.5;
          e.act(C.E_CAST);
          const n = p2 ? 8 : 5;
          for (let i = 0; i < n; i++) { const q = i < 2 ? { x: pl.pos.x + pl.vel.x * 0.5 * i, y: b.y, z: pl.pos.z + pl.vel.z * 0.5 * i } : this.rnd(b.r); g.shots.strike(q.x, q.y, q.z, 3.4, 1.0 + i * 0.22, this.dmg(1), 0x4ac8a8); }
        } else {
          // the charge: straight down the hall, haft first
          this.hold = 2.0; this.cd = p2 ? 3.6 : 5;
          this.face();
          const dx = pl.pos.x - e.pos.x, dz = pl.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, len = Math.min(26, d + 7);
          for (let i = 1; i <= 5; i++) g.shots.strike(e.pos.x + ux * (len * i) / 5, b.y, e.pos.z + uz * (len * i) / 5, 2.6, 0.9 + i * 0.05, this.dmg(1.1), 0xff5a36);
          e.act(C.E_THRUST, { speed: 0.5 });
          const from = e.pos.clone();
          for (let i = 1; i <= 12; i++) this.at(0.95 + i * 0.03, () => { e.putAt(from.x + ux * (len * i) / 12, b.y + 0.05, from.z + uz * (len * i) / 12); if (i % 3 === 0) g.fx.step(e.pos, 3); });
          this.at(1.35, () => { g.fx.slam(e.pos, 6, col); g.cam.shake(0.6); g.sfx('boss_slam', e.pos); });
        }
        break;
      }
      case 'madam_xu': {
        if (k % 3 === 0) {
          // a fan of gilded darts, then another, then another
          this.hold = p2 ? 1.9 : 1.5; this.cd = p2 ? 3 : 4.2;
          const volleys = p2 ? 4 : 3;
          for (let v = 0; v < volleys; v++) this.at(0.35 + v * 0.36, () => {
            this.face(); e.act(C.E_SWING, { speed: 2.2 });
            const from = new THREE.Vector3(e.pos.x, e.pos.y + 1.4, e.pos.z);
            const base = Math.atan2(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z);
            for (let i = -3; i <= 3; i++) { const a = base + i * 0.16 + (v % 2) * 0.08; g.shots.enemyBolt(from, new THREE.Vector3(Math.sin(a), -0.02, Math.cos(a)), 19, this.dmg(0.45), 0xffd060, 2); }
            g.sfx('enemy_shot', e.pos, 0.7);
          });
        } else if (k % 3 === 1) {
          // gone in a swirl of silk; back at your shoulder
          this.hold = 1.15; this.cd = p2 ? 2.6 : 3.8;
          g.fx.puff(e.pos, 0xff4fa3, 14, 1.6); g.sfx('dodge', e.pos);
          e.dissolve = 1;
          this.at(0.25, () => { e.shielded = true; });
          this.at(0.8, () => {
            const f = pl.forward;
            e.putAt(pl.pos.x - f.x * 2.6, pl.pos.y + 0.05, pl.pos.z - f.z * 2.6);
            e.dissolve = 0; e.shielded = false; this.face();
            g.fx.puff(e.pos, 0xff4fa3, 14, 1.6); g.fx.light(e.pos, 0xff4fa3, 9, 0.4); g.sfx('enemy_alert', e.pos);
          });
        } else {
          // the house lanterns come down
          this.hold = 1.3; this.cd = p2 ? 3.4 : 5;
          e.act(C.E_CAST);
          const n = p2 ? 10 : 6;
          for (let i = 0; i < n; i++) { const q = i === 0 ? pl.pos : this.rnd(b.r + 4); g.shots.strike(q.x, b.y, q.z, 2.8, 0.9 + i * 0.16, this.dmg(0.9), 0xffa630); }
        }
        break;
      }
      default: {
        // the Abbot of Wires
        if (k % 3 === 0) {
          // prayer wheels: beams that turn about him at knee height
          this.hold = p2 ? 6.2 : 5.2; this.cd = 3.2;
          e.act(C.E_CAST, { speed: 0.6 });
          const n = p2 ? 3 : 2, dir = k % 2 ? 1 : -1, a0 = Math.random() * 6.283;
          this.at(0.9, () => { for (let i = 0; i < n; i++) hz.sweep(e, a0 + (i * 6.283) / n, dir * (p2 ? 1.05 : 0.8), b.r * 2, p2 ? 5 : 4.2, this.dmg(0.8), 0xb48cff); g.sfx('lightning_strike', e.pos, 0.7); });
        } else if (k % 3 === 1) {
          // the cage: a ring closes on you, then the bolt comes down the middle
          this.hold = 1.5; this.cd = p2 ? 3 : 4.4;
          e.act(C.E_CAST);
          const c = { x: pl.pos.x, z: pl.pos.z };
          for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.shots.strike(c.x + Math.cos(a) * 4.6, b.y, c.z + Math.sin(a) * 4.6, 2.1, 0.8, this.dmg(0.8), 0xb48cff); }
          g.shots.strike(c.x, b.y, c.z, 3, 1.7, this.dmg(1.2), 0xffffff);
          if (p2) for (let i = 0; i < 4; i++) { const q = this.rnd(b.r); g.shots.strike(q.x, b.y, q.z, 3, 2.2 + i * 0.2, this.dmg(1), 0xb48cff); }
        } else {
          // he is a signal: he is simply elsewhere
          this.hold = 1.0; this.cd = p2 ? 2.2 : 3.2;
          g.fx.sparkle(e.pos, 0xb48cff, 40, 3); g.sfx('thunder_crack', e.pos, 0.6);
          e.dissolve = 1;
          this.at(0.5, () => {
            const a = Math.atan2(pl.pos.z - b.az, pl.pos.x - b.ax) + Math.PI + (Math.random() - 0.5);
            e.putAt(b.ax + Math.cos(a) * (b.r - 3), b.y + 0.05, b.az + Math.sin(a) * (b.r - 3));
            e.dissolve = 0; this.face();
            g.fx.sparkle(e.pos, 0xb48cff, 40, 3); g.fx.light(e.pos, 0xb48cff, 12, 0.5);
            const from = new THREE.Vector3(e.pos.x, e.pos.y + 2, e.pos.z);
            for (let i = -2; i <= 2; i++) { const d = new THREE.Vector3(pl.pos.x - from.x, pl.pos.y + 1 - from.y, pl.pos.z - from.z).normalize(); d.applyAxisAngle(new THREE.Vector3(0, 1, 0), i * 0.2); g.shots.enemyBolt(from, d, 17, this.dmg(0.5), 0xb48cff, 2); }
          });
        }
      }
    }
  }
}

// ---------------------------------------------------------------- the dungeons themselves
export class Dungeons {
  hz: Hazards;
  fight: Fight | null = null;
  private bar: HTMLElement;
  private barFill: HTMLElement;
  private barLag: HTMLElement;
  private barName: HTMLElement;
  private lag = 1;
  private tick = 0;
  private cine = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, k: 4 };
  private cineT = 0;
  /** the final boss shares the bar */
  ext: { name: string; zh: string; frac: number; phase: number } | null = null;

  constructor(private game: Game) {
    this.hz = new Hazards(game);
    const el = document.createElement('div');
    el.className = 'bossbar';
    el.innerHTML = '<div class="bn"><b></b><span class="zh"></span></div><div class="bb"><i class="lag"></i><i class="fill"></i><u></u></div>';
    game.hud.layer.appendChild(el);
    this.bar = el;
    this.barName = el.firstChild as HTMLElement;
    this.barLag = el.querySelector('.lag')!;
    this.barFill = el.querySelector('.fill')!;
    game.world.onInteract.push((id, _d, ok) => {
      const def = DEFS.find((d) => d.door === id);
      if (!def || !ok) return;
      const g = this.game, p = g.player.pos;
      // the door stays usable, so the rpg layer does not mark it: this is what arms the rooms
      g.rpg.state.flags[`used:${def.door}`] = true;
      g.rpg.setCheckpoint(g.level, p.x, p.y, p.z);
      g.hud.banner(def.zh, def.name, 'Dungeon');
      g.sfx('gong');
    });
  }
  cleared(id: DungeonId) { return !!this.game.rpg.state.flags[`cleared:${id}`]; }

  private showBar(name: string, zh: string, frac: number, phase: number, dt: number) {
    if (!this.bar.classList.contains('on')) { this.bar.classList.add('on'); this.lag = frac; (this.barName.firstChild as HTMLElement).textContent = name; (this.barName.lastChild as HTMLElement).textContent = zh; }
    this.lag = Math.max(frac, this.lag - dt * 0.25);
    this.barFill.style.transform = `scaleX(${Math.max(0, frac).toFixed(4)})`;
    this.barLag.style.transform = `scaleX(${Math.max(0, this.lag).toFixed(4)})`;
    this.bar.classList.toggle('p2', phase > 1);
  }

  update(dt: number, real: number) {
    const g = this.game, pl = g.player, rpg = g.rpg;
    this.hz.update(dt);
    // ---- a running fight
    const f = this.fight;
    if (f) {
      const e = f.e;
      if (!g.enemies.all.includes(e) && e.alive) { this.endFight(false); }
      else if (!e.alive && !f.dead) {
        f.dead = true;
        this.hz.clear();
        g.slowmo(0.2, 1.8); g.cam.shake(1);
        g.fx.firework(new THREE.Vector3(e.pos.x, e.pos.y + 3, e.pos.z), 2);
        for (const o of g.enemies.all) if (o !== e && o.alive && o.place === f.def.place && o.aggro) o.takeHit({ amount: o.spec.maxHp * 9, crit: false, dir: new THREE.Vector3(0, 1, 0), knock: 0, stagger: 0, by: 'other' });
        rpg.state.flags[`cleared:${f.def.id}`] = true;
        rpg.dispatch({ type: 'dungeon_cleared', dungeon: f.def.id });
        g.hud.banner('勝', `${e.spec.name} falls`, f.def.name + ' cleared');
        audio.setMood('victory');
        setTimeout(() => { if (this.fight === f) this.endFight(true); }, 6000);
      }
      g.cam.focus = f.dead ? null : e.pos;
      if (this.fight && !f.dead) this.showBar(e.spec.name, e.spec.zh ?? '', e.hp / e.spec.maxHp, f.phase, real);
      else if (f.dead) this.showBar(e.spec.name, e.spec.zh ?? '', 0, f.phase, real);
    } else if (this.ext) this.showBar(this.ext.name, this.ext.zh, this.ext.frac, this.ext.phase, real);
    else this.bar.classList.remove('on');
    if (this.cineT > 0) { this.cineT -= real; if (this.cineT <= 0 && g.cam.cine === this.cine) g.cam.cine = null; }

    // ---- rooms and boss doors
    this.tick -= real;
    if (this.tick > 0 || pl.dead || !g.build || g.warping) return;
    this.tick = 0.3;
    for (const def of DEFS) {
      if (this.cleared(def.id) || !rpg.state.flags[`used:${def.door}`]) continue;
      const b = def.boss;
      if (Math.hypot(pl.pos.x - b.ax, pl.pos.z - b.az) > 220 || Math.abs(pl.pos.y - b.y) > 60) continue;
      let open = true;
      for (const r of def.rooms) {
        if (r.mobs && r.mobs.some((e) => e.alive && !g.enemies.all.includes(e))) { r.mobs = null; r.done = false; }
        if (!r.mobs && open && Math.hypot(pl.pos.x - r.x, pl.pos.z - r.z) < r.r + 14 && Math.abs(pl.pos.y - r.y) < 4.5) {
          r.mobs = [];
          for (const [type, n] of r.packs) r.mobs.push(...g.enemies.spawnPack(type, n, r.x, r.y, r.z, { place: def.place, radius: r.r }));
          for (const e of r.mobs) e.leash = 40;
        }
        if (r.mobs && !r.done && r.mobs.every((e) => !e.alive)) {
          r.done = true;
          if (r.gate) { g.world.openGate(r.gate); g.hud.toast('The gate below grinds open', 0xb48cff); g.sfx('door'); }
        }
        // gated dungeons are strictly in order
        if (r.gate && !r.done) open = false;
      }
      if (!this.fight && open && Math.hypot(pl.pos.x - b.ax, pl.pos.z - b.az) < b.r + 2 && Math.abs(pl.pos.y - b.y) < 3) this.startFight(def);
    }
  }

  private startFight(def: Def) {
    const g = this.game, b = def.boss, pl = g.player.pos;
    this.fight = new Fight(g, this.hz, def);
    g.rpg.setCheckpoint(g.level, pl.x, pl.y, pl.z);
    g.musicLock = true;
    audio.setMood('boss');
    // one held look at what is waiting in the hall
    const dx = pl.x - b.x, dz = pl.z - b.z, d = Math.hypot(dx, dz) || 1;
    const h = this.fight.e.height;
    this.cine.pos.set(b.x + (dx / d) * (4 + h * 1.6) - (dz / d) * 2, b.y + h * 0.55, b.z + (dz / d) * (4 + h * 1.6) + (dx / d) * 2);
    this.cine.look.set(b.x, b.y + h * 0.62, b.z);
    g.cam.cine = this.cine;
    this.cineT = 2.3;
  }
  private endFight(won: boolean) {
    const g = this.game;
    if (this.fight && !won) this.fight.e.brain = undefined;
    this.fight = null;
    g.cam.focus = null;
    this.hz.clear();
    g.musicLock = false;
    if (g.cam.cine === this.cine) g.cam.cine = null;
  }
}
