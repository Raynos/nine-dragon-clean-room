// Enemies: one class, many archetypes. Humanoids use the procedural rig; sweepers and drones are little machines.
// Every attack is telegraphed (a glint + a windup you can read on a phone) and every hit reacts.
import * as THREE from 'three';
import type { Game, Target, Hit } from '../core/game';
import { G_ENEMY, G_WORLD, G_PLATFORM, groups, type Capsule } from '../core/physics';
import { Rig, type RigSpec, type RGB } from './rig';
import { Animator, type BaseMode, type Clip, type Stance } from './anim';
import * as C from './clips';
import * as W from './weapons';
import { GeoBuilder, rgb } from '../world/geo';
import { inkMaterial } from '../render/materials';
import { clamp, damp, angDiff } from '../core/rng';
import type { EnemyArchetype, EnemySpec } from '../game/types';

const hx = (h: number): RGB => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

interface Attack {
  clip: Clip;
  /** start the attack when the player is within this distance */
  range: number;
  reach: number;
  arc: number;
  mul: number;
  cd: number;
  knock: number;
  heavy?: boolean;
  /** lunge distance during the strike */
  lunge?: number;
  kind?: 'melee' | 'shoot' | 'cast' | 'flame' | 'grab' | 'shock';
}
interface Cfg {
  rig?: (tint: RGB | null, spec: EnemySpec) => RigSpec;
  weapon?: (color: number) => W.WeaponMesh;
  offhand?: (color: number) => W.WeaponMesh;
  stance: Stance;
  speed: number;
  /** preferred fighting distance (ranged keep away) */
  keep: number;
  aggro: number;
  attacks: Attack[];
  color: number;
  radius: number;
  height: number;
  hop?: boolean;
  fly?: number;
  /** chance to sidestep when the player swings */
  evade?: number;
  /** blocks frontal light hits */
  block?: number;
  bot?: 'sweeper' | 'drone';
  /** telegraph time scale: bigger = slower, heavier */
  tempo?: number;
}

const TRIAD = (visor: number, robe: RigSpec['robe'] = 'jacket'): Cfg['rig'] => (tint) => ({
  top: hx(0x15171f), bottom: hx(0x1b1e28), trim: tint ?? hx(visor), accent: hx(0xc9a24e), visor: tint ?? hx(visor), robe, sleeves: 'tight', hat: 'none', hair: hx(0x0c0d12), glow: 1.2, cyberArm: 'R',
});

const CFG: Record<EnemyArchetype, Cfg> = {
  thug: {
    rig: (tint) => ({ top: tint ?? hx(0x4a5a3c), bottom: hx(0x2c2a28), trim: hx(0x8a2a1e), robe: 'vest', sleeves: 'bare', hat: 'cap', hatColor: hx(0x3a2a22), bulk: 1.12, skin: hx(0xc89c78) }),
    weapon: W.makePipe, stance: 'brute', speed: 4.2, keep: 1.7, aggro: 13, color: 0xffb060, radius: 0.42, height: 1.8,
    attacks: [
      { clip: C.E_SWING, range: 2.3, reach: 2.5, arc: 0.3, mul: 1, cd: 2.2, knock: 5, lunge: 1.0 },
      { clip: C.E_FLURRY, range: 2.1, reach: 2.3, arc: 0.2, mul: 0.6, cd: 3.0, knock: 3, lunge: 1.2 },
    ],
  },
  triad_blade: {
    rig: TRIAD(0xff4fa3), weapon: W.makeShiv, offhand: W.makeShiv, stance: 'jian', speed: 5.6, keep: 1.8, aggro: 16, color: 0xff4fa3, radius: 0.4, height: 1.8, evade: 0.35,
    attacks: [
      { clip: C.E_FLURRY, range: 2.4, reach: 2.5, arc: 0.2, mul: 0.65, cd: 2.0, knock: 3, lunge: 1.8 },
      { clip: C.E_THRUST, range: 4.5, reach: 2.8, arc: 0.6, mul: 1.2, cd: 4.5, knock: 6, lunge: 3.6 },
    ],
  },
  triad_gunner: {
    rig: TRIAD(0x39ff88), weapon: W.makePistol, stance: 'unarmed', speed: 4.6, keep: 11, aggro: 22, color: 0x39ff88, radius: 0.4, height: 1.8,
    attacks: [{ clip: C.E_SHOOT, range: 20, reach: 0, arc: 0, mul: 0.55, cd: 2.6, knock: 2, kind: 'shoot' }],
  },
  triad_brute: {
    rig: (tint) => ({ top: hx(0x1a1c24), bottom: hx(0x16181f), trim: tint ?? hx(0xff5a36), visor: tint ?? hx(0xff5a36), accent: hx(0xc9a24e), robe: 'armor', armor: hx(0x3a3f4c), sleeves: 'tight', hat: 'helmet', hatColor: hx(0x2a2e38), scale: 1.28, bulk: 1.4, shoulders: 1.25, glow: 1.2, cyberArm: 'both' }),
    weapon: W.makeHammer, stance: 'brute', speed: 3.3, keep: 2.4, aggro: 15, color: 0xff5a36, radius: 0.62, height: 2.3, tempo: 1.1,
    attacks: [
      { clip: C.E_SLAM, range: 3.3, reach: 4.0, arc: 0.2, mul: 1.5, cd: 3.4, knock: 10, heavy: true, lunge: 1.4, kind: 'shock' },
      { clip: C.E_SWING, range: 3.0, reach: 3.4, arc: 0.0, mul: 1.0, cd: 2.4, knock: 7, lunge: 1.2 },
    ],
  },
  jiangshi: {
    rig: (tint) => ({ top: tint ?? hx(0x1c2c5a), bottom: hx(0x141a30), trim: hx(0x9a1f1a), accent: hx(0xc9a24e), robe: 'long', sleeves: 'wide', hat: 'qing', hatColor: hx(0x141826), skin: hx(0x8fb0a0), eyes: hx(0x38f0ff), talisman: true, cyberArm: 'both', glow: 0.8, tail: 'braid' }),
    stance: 'jiangshi', speed: 5.4, keep: 1.6, aggro: 15, color: 0x38f0ff, radius: 0.42, height: 1.9, hop: true,
    attacks: [{ clip: C.E_RAKE, range: 3.6, reach: 2.4, arc: 0.3, mul: 1, cd: 2.4, knock: 5, lunge: 3.0 }],
  },
  jiangshi_elder: {
    rig: (tint) => ({ top: tint ?? hx(0x3a1450), bottom: hx(0x180a24), trim: hx(0xd0a030), accent: hx(0xd0a030), robe: 'long', sleeves: 'wide', hat: 'qing', hatColor: hx(0x180a24), skin: hx(0x86a898), eyes: hx(0xb070ff), talisman: true, cyberArm: 'both', glow: 1.2, scale: 1.5, bulk: 1.25, beard: hx(0xd8d8e0) }),
    stance: 'jiangshi', speed: 5.0, keep: 2.2, aggro: 18, color: 0xb070ff, radius: 0.66, height: 2.8, hop: true, tempo: 1.1,
    attacks: [
      { clip: C.E_RAKE, range: 5.0, reach: 3.6, arc: 0.2, mul: 1.1, cd: 2.6, knock: 8, lunge: 4.4, heavy: true },
      { clip: C.E_SLAM, range: 4.0, reach: 5.5, arc: -1, mul: 1.3, cd: 5.5, knock: 10, heavy: true, kind: 'shock' },
    ],
  },
  welder: {
    rig: (tint) => ({ top: tint ?? hx(0x6a4a2a), bottom: hx(0x2a2622), trim: hx(0xffa030), accent: hx(0x8a8f98), robe: 'armor', armor: hx(0x5a4a3a), sleeves: 'tight', hat: 'helmet', hatColor: hx(0x3a3632), visor: hx(0xffa030), pack: hx(0x4a4a50), bulk: 1.3, scale: 1.1, glow: 1 }),
    weapon: W.makePipe, stance: 'ranged', speed: 3.4, keep: 4.2, aggro: 14, color: 0xffa030, radius: 0.5, height: 2.0,
    attacks: [
      { clip: C.E_SHOOT, range: 6.5, reach: 7.5, arc: 0.8, mul: 0.4, cd: 3.2, knock: 1, kind: 'flame' },
      { clip: C.E_SWING, range: 2.4, reach: 2.6, arc: 0.2, mul: 1.0, cd: 2.6, knock: 6, lunge: 0.8 },
    ],
  },
  guard: {
    rig: (tint) => ({ top: tint ?? hx(0xdfe6ee), bottom: hx(0xc8d0dc), trim: hx(0x2a5ad0), accent: hx(0xd0a850), robe: 'armor', armor: hx(0xeef2f6), sleeves: 'tight', hat: 'helmet', hatColor: hx(0xeef2f6), skin: hx(0xf2f4f8), eyes: hx(0x6ab8ff), glow: 0.8, hair: hx(0xeef2f6) }),
    weapon: W.makeSpear, stance: 'spear', speed: 4.4, keep: 2.8, aggro: 16, color: 0x6ab8ff, radius: 0.44, height: 1.9, block: 0.5,
    attacks: [
      { clip: C.E_THRUST, range: 4.4, reach: 4.2, arc: 0.7, mul: 1.1, cd: 2.4, knock: 6, lunge: 2.2 },
      { clip: C.E_SWING, range: 3.0, reach: 3.6, arc: -0.2, mul: 0.9, cd: 3.2, knock: 6 },
    ],
  },
  drowned: {
    rig: (tint) => ({ top: tint ?? hx(0x2a4a48), bottom: hx(0x1a2a2c), trim: hx(0x4ac8a8), robe: 'tunic', sleeves: 'bare', hat: 'hood', hatColor: hx(0x1c3030), skin: hx(0x6a9a94), eyes: hx(0x8affd0), bulk: 1.1, glow: 0.6, tail: 'none' }),
    stance: 'unarmed', speed: 3.8, keep: 1.6, aggro: 14, color: 0x4ac8a8, radius: 0.44, height: 1.8,
    attacks: [
      { clip: C.E_RAKE, range: 2.8, reach: 2.5, arc: 0.3, mul: 1.0, cd: 2.2, knock: 4, lunge: 2.0 },
      { clip: C.E_FLURRY, range: 2.2, reach: 2.3, arc: 0.2, mul: 0.6, cd: 3.4, knock: 2, lunge: 1.0 },
    ],
  },
  monk: {
    rig: (tint) => ({ top: tint ?? hx(0x5a3a8a), bottom: hx(0x2a1c44), trim: hx(0xd0a030), accent: hx(0xd0a030), robe: 'long', sleeves: 'wide', hat: 'none', hair: hx(0xb89070), skin: hx(0xc8a080), eyes: hx(0xc8a0ff), glow: 1, tail: 'scarf', tailColor: hx(0xd0a030) }),
    weapon: W.makeStaff, stance: 'caster', speed: 3.8, keep: 12, aggro: 22, color: 0xb48cff, radius: 0.42, height: 1.85,
    attacks: [
      { clip: C.E_CAST, range: 20, reach: 0, arc: 0, mul: 1.1, cd: 3.6, knock: 6, kind: 'cast', heavy: true },
      { clip: C.E_SWING, range: 2.4, reach: 2.8, arc: 0.0, mul: 0.8, cd: 3.0, knock: 7 },
    ],
  },
  sweeper: {
    bot: 'sweeper', stance: 'unarmed', speed: 5.2, keep: 1.4, aggro: 12, color: 0xffb040, radius: 0.6, height: 1.2,
    attacks: [{ clip: C.E_SWING, range: 6.5, reach: 1.9, arc: -1, mul: 1, cd: 3.0, knock: 6, lunge: 7.5 }],
  },
  drone: {
    bot: 'drone', stance: 'unarmed', speed: 6.0, keep: 9, aggro: 24, color: 0xff4a4a, radius: 0.55, height: 0.8, fly: 3.4,
    attacks: [{ clip: C.E_SHOOT, range: 18, reach: 0, arc: 0, mul: 0.5, cd: 2.2, knock: 2, kind: 'shoot' }],
  },
  // bosses get their own brains in bosses.ts; these are fallbacks so a boss spec never crashes the spawner
  boss_general: { rig: (t) => ({ top: t ?? hx(0x2a4a48), robe: 'armor', armor: hx(0x3a5a58), hat: 'helmet', hatColor: hx(0x2a4040), scale: 1.9, bulk: 1.4, eyes: hx(0x8affd0), skin: hx(0x6a9a94), glow: 1 }), weapon: W.makeGuandao, stance: 'guandao', speed: 4, keep: 3.2, aggro: 40, color: 0x4ac8a8, radius: 0.9, height: 3.4, attacks: [{ clip: C.E_SLAM, range: 5, reach: 6, arc: 0, mul: 1.2, cd: 2.6, knock: 10, heavy: true, kind: 'shock' }] },
  boss_madam: { rig: (t) => ({ top: t ?? hx(0x9a1f3a), robe: 'long', trim: hx(0xd0a030), hat: 'bun', scale: 1.25, glow: 1, sleeves: 'wide' }), weapon: W.makeFan, offhand: W.makeFan, stance: 'jian', speed: 6.5, keep: 2, aggro: 40, color: 0xff4fa3, radius: 0.5, height: 2.2, attacks: [{ clip: C.E_FLURRY, range: 3, reach: 3, arc: 0, mul: 0.8, cd: 1.6, knock: 5, lunge: 2.5 }] },
  boss_abbot: { rig: (t) => ({ top: t ?? hx(0x5a3a8a), robe: 'long', trim: hx(0xd0a030), hat: 'crown', hatColor: hx(0xd0a030), scale: 1.7, glow: 1.4, eyes: hx(0xc8a0ff), sleeves: 'wide' }), weapon: W.makeStaff, stance: 'caster', speed: 3.5, keep: 10, aggro: 50, color: 0xb48cff, radius: 0.7, height: 3.0, attacks: [{ clip: C.E_CAST, range: 30, reach: 0, arc: 0, mul: 1, cd: 2.4, knock: 6, kind: 'cast' }] },
  boss_dragon: { rig: (t) => ({ top: t ?? hx(0x1a2a5a), robe: 'armor', armor: hx(0xd0a030), hat: 'crown', hatColor: hx(0xd0a030), scale: 2.2, glow: 2, eyes: hx(0xffd27a) }), stance: 'unarmed', speed: 5, keep: 3, aggro: 80, color: 0xffd27a, radius: 1.0, height: 4, attacks: [{ clip: C.E_SLAM, range: 6, reach: 7, arc: 0, mul: 1.2, cd: 2.4, knock: 10, heavy: true, kind: 'shock' }] },
};

type St = 'idle' | 'chase' | 'attack' | 'stagger' | 'down' | 'air' | 'grab' | 'dead' | 'spawn' | 'script';
const _v = new THREE.Vector3();
const _o = { x: 0, y: 0, z: 0 };
const ENEMY_FILTER = groups(G_ENEMY, G_WORLD | G_PLATFORM);

export class Enemy implements Target {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  /** moving footing (train roof): metres to carry this frame, set by the ride */
  carry = new THREE.Vector3();
  carryDebt = new THREE.Vector3();
  /** boss scripts: return true to hold the body still for a scripted move this frame */
  brain?: (dt: number) => boolean;
  /** scripted moves cannot be hurt through (phase changes) */
  shielded = false;
  /** set by a ride: this enemy lives on it */
  riding = false;
  facing = 0;
  alive = true;
  untargetable = false;
  hp: number;
  radius: number;
  height: number;
  st: St = 'spawn';
  stT = 0;
  cfg: Cfg;
  rig: Rig | null = null;
  anim: Animator | null = null;
  group: THREE.Group;
  private mat: THREE.ShaderMaterial;
  private cap: Capsule;
  home = new THREE.Vector3();
  leash = 30;
  private cds: number[];
  private atk: { a: Attack; hitOpen: boolean; did: boolean; t: number; aimX: number; aimZ: number } | null = null;
  private globalCd = 0.6;
  private poise = 0;
  aggro = false;
  private strafe = Math.random() < 0.5 ? 1 : -1;
  private strafeT = 0;
  private grounded = true;
  private thrown = false;
  private thrownFrom = 0;
  private flash = 0;
  dissolve = 0;
  private wanderT = Math.random() * 3;
  private wander = new THREE.Vector3();
  private hopT = 0;
  private parts: THREE.Object3D[] = [];
  private grabT = 0;
  private grabTo = new THREE.Vector3();
  private yankT = 0;
  private flyY = 0;
  private bob = Math.random() * 6;
  private hasToken = false;
  /** spawn zone id / place for quest credit */
  zone = '';
  place: string | undefined;
  removed = false;
  /** shown above the bar when recently hit or targeted */
  lastHit = -10;
  onDeath?: (e: Enemy) => void;
  /** bosses and quest spawns never leash back home */
  relentless = false;

  constructor(public game: Game, public spec: EnemySpec, x: number, y: number, z: number) {
    this.cfg = CFG[spec.archetype] ?? CFG.thug;
    const cfg = this.cfg;
    this.hp = spec.maxHp;
    const sc = spec.elite && !cfg.bot ? 1.18 : 1;
    this.radius = cfg.radius * sc;
    this.height = cfg.height * sc;
    this.pos.set(x, y, z);
    this.home.set(x, y, z);
    this.facing = Math.random() * Math.PI * 2;
    this.cds = cfg.attacks.map(() => Math.random() * 1.5);
    const tint = spec.tint ? hx(new THREE.Color(spec.tint).getHex()) : null;
    const color = spec.tint ? new THREE.Color(spec.tint).getHex() : cfg.color;
    if (cfg.bot) {
      this.group = cfg.bot === 'sweeper' ? buildSweeper(color, this.parts) : buildDrone(color, this.parts);
      this.mat = inkMaterial({ kind: 'char', doubleSide: true });
      this.mat.uniforms.uNear.value = 1.5;
      this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = this.mat; m.frustumCulled = false; } });
      if (spec.elite) this.group.scale.setScalar(1.45);
    } else {
      const rs = cfg.rig!(tint, spec);
      rs.scale = (rs.scale ?? 1) * sc;
      this.rig = new Rig(rs);
      this.anim = new Animator(this.rig);
      this.anim.onEvent = (n) => this.onAnim(n);
      this.group = this.rig.group;
      this.mat = this.rig.material;
      this.mat.uniforms.uNear.value = 1.5;
      if (cfg.weapon) { const w = cfg.weapon(color); this.rig.handR.add(w.group); this.setMat(w.group); }
      if (cfg.offhand) { const w = cfg.offhand(color); this.rig.handL.add(w.group); this.setMat(w.group); }
    }
    game.pipe.scene.add(this.group);
    const r = Math.min(this.radius, 0.5), hh = Math.max(0.1, this.height / 2 - r);
    this.cap = game.phys.capsule(x, y + hh + r, z, hh, r, G_ENEMY, G_WORLD | G_PLATFORM);
    this.capC = hh + r;
    this.flyY = cfg.fly ?? 0;
    this.mat.uniforms.uDissolve.value = 1;
    this.dissolve = 1;
  }
  private capC: number;
  /** put this enemy somewhere else, feet at y */
  putAt(x: number, y: number, z: number) {
    this.pos.set(x, y, z); this.vel.set(0, 0, 0);
    this.game.phys.teleport(this.cap, x, y + this.capC, z);
    this.thrownFrom = y;
  }
  private setMat(g: THREE.Group) {
    g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.frustumCulled = false; });
  }

  /** scripted animation */
  act(c: Clip, o?: { speed?: number; fadeIn?: number; fadeOut?: number }) {
    this.anim?.play(c, { restart: true, ...o });
  }
  private play(c: Clip, o?: { speed?: number; fadeIn?: number; fadeOut?: number }) {
    this.anim?.play(c, { restart: true, ...o });
  }
  private setSt(s: St) {
    if (this.st === 'attack' && s !== 'attack') { this.atk = null; this.releaseToken(); }
    this.st = s; this.stT = 0;
  }
  private releaseToken() {
    if (this.hasToken) { this.hasToken = false; this.game.enemies.tokens++; }
  }

  // ---------------------------------------------------------------- Target
  takeHit(h: Hit) {
    if (!this.alive) return;
    if (this.shielded) { this.game.fx.clang(this.pos.clone().setY(this.pos.y + this.height * 0.6), h.dir.clone().negate(), 0xffffff); this.game.sfx('block', this.pos, 0.6); return; }
    const g = this.game;
    // guards turn frontal light hits
    if (this.cfg.block && !h.heavy && this.st !== 'stagger' && this.st !== 'down' && this.st !== 'attack' && Math.random() < this.cfg.block) {
      const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
      if (-(h.dir.x * fx + h.dir.z * fz) > 0.3) {
        h.amount = Math.max(1, Math.round(h.amount * 0.2)); h.blocked = true;
        this.vel.x += h.dir.x * 3; this.vel.z += h.dir.z * 3;
        this.hp -= h.amount; this.lastHit = g.time; this.flash = 0.5;
        if (this.hp <= 0) this.die(h);
        return;
      }
    }
    this.hp -= h.amount;
    this.lastHit = g.time;
    this.flash = 1;
    this.aggro = true;
    if (this.anim) { this.anim.flinch = 1; this.anim.flinchDir = Math.random() < 0.5 ? 1 : -1; }
    if (this.hp <= 0) return this.die(h);
    const boss = this.spec.boss;
    const res = this.spec.poise + (this.spec.elite ? 0.25 : 0);
    this.poise += h.stagger * (1 - clamp(res, 0, 0.92));
    const k = boss ? 0.15 : this.spec.elite ? 0.45 : 1;
    this.vel.x += h.dir.x * h.knock * k; this.vel.z += h.dir.z * h.knock * k;
    if (h.lift && !boss && !this.spec.elite && !this.cfg.fly) { this.vel.y = h.lift * 1.6; this.grounded = false; this.setSt('air'); this.play(C.FLAIL, { fadeIn: 0.05 }); this.poise = 0; return; }
    if (this.st === 'air' || this.st === 'grab') { if (this.st === 'air') this.vel.y = Math.max(this.vel.y, 2.5); return; } // juggle
    if (this.poise >= 1) {
      this.poise = 0;
      if (h.heavy && res < 0.45 && !this.cfg.bot) { this.setSt('down'); this.play(C.KNOCKDOWN, { fadeIn: 0.05 }); }
      else { this.setSt('stagger'); this.play(C.STAGGER, { fadeIn: 0.03 }); }
    } else if (this.st !== 'attack' && this.st !== 'stagger' && this.st !== 'down' && this.cfg.evade && Math.random() < this.cfg.evade * 0.5) {
      this.sidestep();
    }
  }
  /** held in place (hooked by the guandao). */
  grab(_to: THREE.Vector3, dur: number): boolean {
    if (this.spec.boss || !this.alive) return false;
    if (this.spec.elite && this.hp > this.spec.maxHp * 0.35) return false;
    this.setSt('grab'); this.grabT = dur + 0.25;
    const f = this.game.player.forward;
    this.grabTo.set(this.game.player.pos.x + f.x * 1.5, this.game.player.pos.y + 0.6, this.game.player.pos.z + f.z * 1.5);
    this.play(C.FLAIL, { fadeIn: 0.05 });
    return true;
  }
  /** thrown / blasted */
  launch(vx: number, vy: number, vz: number, thrown = false) {
    if (!this.alive || this.spec.boss) return;
    const k = this.spec.elite ? 0.6 : 1;
    this.vel.set(vx * k, vy * k, vz * k);
    this.grounded = false;
    this.thrown = thrown; this.thrownFrom = this.pos.y;
    this.setSt('air');
    this.play(C.FLAIL, { fadeIn: 0.05 });
  }
  /** dragged to a spot by the grapple */
  yank(x: number, y: number, z: number) {
    if (!this.alive || this.spec.boss) return;
    this.grabTo.set(x, y + 0.3, z);
    this.setSt('grab'); this.grabT = 0.34; this.yankT = 0.34;
    this.play(C.FLAIL, { fadeIn: 0.05 });
    this.aggro = true;
  }
  private sidestep() {
    const p = this.game.player.pos;
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z, l = Math.hypot(dx, dz) || 1;
    this.strafe = Math.random() < 0.5 ? 1 : -1;
    this.vel.x = (-dz / l) * 9 * this.strafe - (dx / l) * 3;
    this.vel.z = (dx / l) * 9 * this.strafe - (dz / l) * 3;
    this.game.fx.puff(this.pos, this.cfg.color, 3, 0.7);
  }

  private die(h: Hit | null, by: string = h?.by ?? 'other') {
    if (!this.alive) return;
    const g = this.game;
    this.alive = false;
    this.releaseToken();
    this.setSt('dead');
    this.atk = null;
    if (h) { this.vel.x = h.dir.x * (5 + h.knock * 0.6); this.vel.z = h.dir.z * (5 + h.knock * 0.6); this.vel.y = Math.max(this.vel.y, 4.5); this.grounded = false; }
    this.play(C.FLAIL, { fadeIn: 0.04 });
    g.onEnemyKilled(this, by);
    this.onDeath?.(this);
  }

  // ---------------------------------------------------------------- frame
  update(dt: number) {
    const g = this.game, pl = g.player, cfg = this.cfg;
    this.stT += dt;
    this.flash = Math.max(0, this.flash - dt * 7);
    this.poise = Math.max(0, this.poise - dt * 0.35);
    this.globalCd -= dt;
    for (let i = 0; i < this.cds.length; i++) this.cds[i] -= dt;
    const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z, dy = pl.pos.y - this.pos.y;
    const dist = Math.hypot(dx, dz);
    const nx = dx / (dist || 1), nz = dz / (dist || 1);
    let wantX = 0, wantZ = 0, speed = 0;
    const tempo = cfg.tempo ?? 1;
    if (this.brain && this.alive && this.st !== 'spawn') {
      const hold = this.brain(dt);
      if (hold && this.st !== 'script') this.setSt('script');
      else if (!hold && this.st === 'script') { this.aggro = true; this.setSt('chase'); }
    }

    switch (this.st) {
      case 'spawn': {
        // rise out of ink
        this.dissolve = Math.max(0, 1 - this.stT / 0.6);
        if (this.stT > 0.6) { this.dissolve = 0; this.setSt('idle'); }
        break;
      }
      case 'idle': {
        this.wanderT -= dt;
        if (this.wanderT <= 0) {
          this.wanderT = 2.5 + Math.random() * 4;
          if (Math.random() < 0.6) { const a = Math.random() * 6.283, r = 2 + Math.random() * 5; this.wander.set(this.home.x + Math.cos(a) * r, 0, this.home.z + Math.sin(a) * r); }
          else this.wander.set(this.pos.x, 0, this.pos.z);
        }
        const wx = this.wander.x - this.pos.x, wz = this.wander.z - this.pos.z, wl = Math.hypot(wx, wz);
        if (wl > 0.6) { wantX = wx / wl; wantZ = wz / wl; speed = cfg.speed * 0.3; }
        const see = dist < cfg.aggro && Math.abs(dy) < 6 && !pl.dead && !g.peaceful;
        if (this.aggro || (see && (dist < 5 || this.canSee()))) {
          this.aggro = true; this.setSt('chase');
          g.sfx('enemy_alert', this.pos, 0.5);
          g.fx.one(4, this.pos.x, this.pos.y + this.height + 0.5, this.pos.z, 0, 0, 0, 0.35, 0.2, 0.6, cfg.color, 3);
          g.enemies.alertNear(this);
        }
        break;
      }
      case 'chase': {
        const far = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
        if (pl.dead || g.peaceful || (!this.relentless && (far > this.leash + 14 || dist > 60 || Math.abs(dy) > 16))) { this.aggro = false; this.setSt('idle'); this.wander.copy(this.home); this.wanderT = 6; this.hp = Math.min(this.spec.maxHp, this.hp + this.spec.maxHp * 0.3); break; }
        // choose an attack that is off cooldown and in range
        let pick = -1;
        if (this.globalCd <= 0 && Math.abs(dy) < 3) {
          for (let i = 0; i < cfg.attacks.length; i++) {
            const a = cfg.attacks[i];
            if (this.cds[i] > 0 || dist - pl.radius > a.range) continue;
            if ((a.kind === 'shoot' || a.kind === 'cast') && dist < 3.5 && cfg.attacks.length > 1) continue;
            if (pick < 0 || Math.random() < 0.4) pick = i;
          }
        }
        if (pick >= 0) {
          const a = cfg.attacks[pick];
          const melee = !a.kind || a.kind === 'melee' || a.kind === 'grab' || a.kind === 'shock';
          // only a couple of melee attackers swing at once: the rest circle
          if (!melee || this.hasToken || g.enemies.tokens > 0 || this.spec.boss || this.spec.elite) {
            if (melee && !this.hasToken && !this.spec.boss && !this.spec.elite) { g.enemies.tokens--; this.hasToken = true; }
            this.cds[pick] = a.cd * (0.85 + Math.random() * 0.4);
            this.globalCd = 0.7 + Math.random() * 0.5;
            this.atk = { a, hitOpen: false, did: false, t: 0, aimX: nx, aimZ: nz };
            this.setSt('attack');
            this.facing = Math.atan2(nx, nz);
            if (this.anim) this.play(a.clip, { speed: 1 / tempo, fadeIn: 0.08 });
            break;
          }
        }
        // approach / keep distance / circle
        this.strafeT -= dt;
        if (this.strafeT <= 0) { this.strafeT = 1.2 + Math.random() * 2; if (Math.random() < 0.5) this.strafe = -this.strafe; }
        const keep = cfg.keep + (this.hasToken || cfg.keep > 4 ? 0 : g.enemies.tokens > 0 ? 0 : 2.2);
        if (dist > keep + 0.6) { wantX = nx; wantZ = nz; speed = cfg.speed; if (cfg.keep > 4 && dist < keep + 4) { wantX = nx * 0.5 - nz * this.strafe * 0.8; wantZ = nz * 0.5 + nx * this.strafe * 0.8; } }
        else if (dist < keep - 0.8) { wantX = -nx * 0.8 - nz * this.strafe * 0.5; wantZ = -nz * 0.8 + nx * this.strafe * 0.5; speed = cfg.speed * 0.7; }
        else { wantX = -nz * this.strafe; wantZ = nx * this.strafe; speed = cfg.speed * 0.38; }
        this.facing += angDiff(this.facing, Math.atan2(nx, nz)) * (1 - Math.exp(-9 * dt));
        break;
      }
      case 'attack': {
        const a = this.atk!;
        a.t += dt;
        const at = a.a;
        // track until just before the strike so a late dodge works
        const hitT = (at.clip.ev?.find((e) => e[1] === 'hit' || e[1] === 'shoot' || e[1] === 'cast')?.[0] ?? 0.5) * tempo;
        if (a.t < hitT - 0.16) { a.aimX = nx; a.aimZ = nz; this.facing += angDiff(this.facing, Math.atan2(nx, nz)) * (1 - Math.exp(-10 * dt)); }
        if (!this.anim) this.botAttack(a, dt, dist, hitT);
        else {
          if (at.lunge && a.t > hitT - 0.1 && a.t < hitT + 0.12) { const lv = at.lunge / 0.22; this.vel.x = a.aimX * lv; this.vel.z = a.aimZ * lv; }
          if (a.hitOpen && !a.did) this.tryHit(a, dist);
          if (at.kind === 'flame' && a.t > hitT && a.t < hitT + 0.9) this.flame(a, dt);
          if (!this.anim.playing) this.setSt('chase');
        }
        break;
      }
      case 'stagger': if (this.stT > 0.42) this.setSt(this.aggro ? 'chase' : 'idle'); break;
      case 'down': if (this.stT > 1.5) this.setSt('chase'); break;
      case 'air': {
        if (this.grounded && this.stT > 0.12) {
          if (this.thrown) {
            // thrown foes hit the ground hard
            const dmg = Math.round(this.spec.maxHp * 0.12);
            this.hp -= dmg; g.hud.damageNumber(this.pos, dmg, false, 0xffb060);
            g.fx.slam(this.pos, 1.8, 0xffb060); g.sfx('land_heavy', this.pos, 0.7);
            this.thrown = false;
            if (this.hp <= 0) { this.die(null, 'other'); break; }
          }
          this.setSt('down'); if (this.anim) { this.play(C.KNOCKDOWN, { fadeIn: 0.05 }); this.anim.time = 0.3; }
        }
        break;
      }
      case 'grab': {
        this.grabT -= dt;
        const k = 1 - Math.exp(-(this.yankT > 0 ? 16 : 12) * dt);
        this.vel.set((this.grabTo.x - this.pos.x) * k / Math.max(dt, 1e-3), (this.grabTo.y - this.pos.y) * k / Math.max(dt, 1e-3), (this.grabTo.z - this.pos.z) * k / Math.max(dt, 1e-3));
        if (this.grabT <= 0) { this.vel.set(0, 0, 0); if (this.yankT > 0) { this.yankT = 0; this.setSt('stagger'); this.play(C.STAGGER); this.poise = 0; } else { this.setSt('air'); } }
        break;
      }
      case 'dead': {
        this.dissolve = clamp((this.stT - 0.12) / 0.6, 0, 1);
        if (this.stT > 0.75 && !this.removed) { this.removed = true; }
        break;
      }
    }

    // ---- motion
    const flying = cfg.fly && this.alive && this.st !== 'air' && this.st !== 'grab';
    if (this.st !== 'grab') {
      if (speed > 0) {
        // jiangshi move in hops: bursts with pauses
        if (cfg.hop && this.grounded && this.alive) {
          this.hopT -= dt;
          if (this.hopT <= 0) { this.hopT = 0.52; this.vel.y = 6.2; this.vel.x = wantX * speed * 1.7; this.vel.z = wantZ * speed * 1.7; this.grounded = false; g.sfx('jiangshi_hop', this.pos, 0.35); }
          else { this.vel.x = damp(this.vel.x, 0, 14, dt); this.vel.z = damp(this.vel.z, 0, 14, dt); }
        } else if (!cfg.hop || this.grounded) {
          const k = 1 - Math.exp(-8 * dt);
          this.vel.x += (wantX * speed - this.vel.x) * k; this.vel.z += (wantZ * speed - this.vel.z) * k;
        }
        if (this.st === 'idle') this.facing += angDiff(this.facing, Math.atan2(wantX, wantZ)) * (1 - Math.exp(-5 * dt));
      } else if (this.grounded || flying) { const fr = this.st === 'dead' ? 2 : 9; this.vel.x = damp(this.vel.x, 0, fr, dt); this.vel.z = damp(this.vel.z, 0, fr, dt); }
      if (flying) {
        this.bob += dt;
        const floor = g.groundY(this.pos.x, this.pos.z, this.pos.y + 1);
        const ty = Math.max(floor, pl.pos.y) + this.flyY + Math.sin(this.bob * 1.7) * 0.4;
        this.vel.y = (ty - this.pos.y) * 3;
      } else if (this.grounded && this.vel.y <= 0) this.vel.y = -2; else this.vel.y -= 34 * dt;
    }
    // soft separation from the player and other enemies
    if (this.alive && this.st !== 'grab') {
      const minD = this.radius + pl.radius;
      if (dist < minD && Math.abs(dy) < 1.8 && !flying) { const push = (minD - dist) * 8; this.vel.x -= nx * push; this.vel.z -= nz * push; }
      for (const o of g.enemies.near) {
        if (o === this || !o.alive) continue;
        const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, od = Math.hypot(ox, oz), md = this.radius + o.radius + 0.25;
        if (od < md && od > 1e-3) { const push = (md - od) * 5; this.vel.x += (ox / od) * push; this.vel.z += (oz / od) * push; }
      }
    }
    const mx = this.vel.x * dt + this.carry.x, mz = this.vel.z * dt + this.carry.z;
    const gr = g.phys.move(this.cap, mx, this.vel.y * dt, mz, _o, ENEMY_FILTER);
    if (this.riding) { const cl2 = this.carry.x * this.carry.x + this.carry.z * this.carry.z; const k = cl2 > 1e-8 ? Math.min(1, Math.max(0, ((mx - _o.x) * this.carry.x + (mz - _o.z) * this.carry.z) / cl2)) : 0; this.carryDebt.set(this.carry.x * k, 0, this.carry.z * k); }
    this.carry.set(0, 0, 0);
    this.pos.x += _o.x; this.pos.y += _o.y; this.pos.z += _o.z;
    this.grounded = gr && this.vel.y <= 0.5;
    // over the rail: a long fall kills
    if (this.st === 'air' && this.alive && this.thrownFrom - this.pos.y > 9) { g.hud.toast('墜 · OVER THE RAIL', 0xffb060); this.die(null, 'fall'); }
    if (this.pos.y < g.levelFloor - 14 && this.alive) this.die(null, 'fall');
    if (this.pos.y < g.levelFloor - 60) this.removed = true;
    if (this.st !== 'air') this.thrownFrom = this.pos.y;

    // ---- visuals
    this.group.position.copy(this.pos);
    this.group.rotation.y = this.facing;
    const u = this.mat.uniforms;
    // attack tell: the whole body pulses in its colour during the windup
    let tell = 0;
    if (this.atk && this.st === 'attack') { const hitT = (this.atk.a.clip.ev?.find((e) => e[1] === 'hit' || e[1] === 'shoot' || e[1] === 'cast')?.[0] ?? 0.5) * tempo; tell = clamp(1 - Math.abs(this.atk.t - (hitT - 0.14)) / 0.2, 0, 1); }
    const fc = _c.set(this.cfg.color);
    (u.uFlash.value as THREE.Vector3).set(this.flash + fc.r * tell * 0.7, this.flash + fc.g * tell * 0.7, this.flash + fc.b * tell * 0.7);
    u.uDissolve.value = this.dissolve;
    if (this.anim) {
      const sp = Math.hypot(this.vel.x, this.vel.z);
      const mode: BaseMode = this.st === 'dead' && this.grounded ? 'dead' : cfg.hop && (this.st === 'chase' || this.st === 'idle') ? 'hop' : !this.grounded && this.st !== 'attack' ? 'air' : 'ground';
      const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
      this.anim.update(dt, { speed: this.st === 'attack' || this.st === 'stagger' || this.st === 'down' ? 0 : sp, fwd: this.vel.x * fx + this.vel.z * fz, side: this.vel.x * fz - this.vel.z * fx, vy: this.vel.y, mode, stance: cfg.stance, turn: 0, pitch: 0, vx: this.vel.x, vz: this.vel.z, facing: this.facing });
    } else this.botAnim(dt);
  }

  private canSee(): boolean {
    const g = this.game, p = g.player.pos;
    const dx = p.x - this.pos.x, dy = p.y + 1.2 - (this.pos.y + this.height * 0.8), dz = p.z - this.pos.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    return !g.phys.cast(this.pos.x, this.pos.y + this.height * 0.8, this.pos.z, dx / d, dy / d, dz / d, d - 0.5);
  }

  private onAnim(n: string) {
    const a = this.atk, g = this.game;
    if (n === 'thud') { g.fx.step(this.pos, 2); return; }
    if (!a) return;
    if (n === 'tell') { this.tellFx(); }
    else if (n === 'whoosh') g.sfx('enemy_swing', this.pos, 0.6);
    else if (n === 'hit') { a.hitOpen = true; a.did = false; }
    else if (n === 'hitEnd') a.hitOpen = false;
    else if (n === 'slam') this.shock(a.a);
    else if (n === 'shoot') this.shoot(a.a);
    else if (n === 'cast') this.cast(a.a);
  }
  private tellFx() {
    const g = this.game;
    // a glint at the weapon: the universal "dodge now" sign
    const y = this.pos.y + this.height * 0.85;
    g.fx.one(4, this.pos.x, y, this.pos.z, 0, 0, 0, 0.3, 0.15, 0.7, 0xffffff, 4);
    g.fx.one(3, this.pos.x, y, this.pos.z, 0, 0, 0, 0.3, 0.9, 0.1, this.cfg.color, 3, 0, 0, 0.9);
  }
  private tryHit(a: NonNullable<Enemy['atk']>, dist: number) {
    const g = this.game, pl = g.player, at = a.a;
    if (dist - pl.radius > at.reach || Math.abs(pl.pos.y - this.pos.y) > 2.2) return;
    const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
    const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z;
    if (dist > 0.5 && (dx * fx + dz * fz) / dist < at.arc) return;
    a.did = true;
    if (pl.hurt(Math.round(g.rpg.enemyHit(this.spec, at.mul)), this.pos, at.knock, !!at.heavy)) g.freeze(at.heavy ? 0.08 : 0.04);
  }
  /** ground shock ring: jump or dodge it */
  private shock(at: Attack) {
    const g = this.game, pl = g.player;
    const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
    const p = { x: this.pos.x + fx * 1.4, y: this.pos.y, z: this.pos.z + fz * 1.4 };
    g.fx.slam(p, at.reach, this.cfg.color);
    g.cam.shake(clamp(0.6 - pl.pos.distanceTo(this.pos) * 0.03, 0, 0.6));
    g.sfx('boss_slam', this.pos, 0.9);
    const d = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z);
    if (d < at.reach && pl.grounded && Math.abs(pl.pos.y - this.pos.y) < 1.5) pl.hurt(Math.round(g.rpg.enemyHit(this.spec, at.mul * 0.8)), this.pos, at.knock, true);
  }
  private muzzle(out: THREE.Vector3) {
    if (this.rig) { this.rig.handR.updateWorldMatrix(true, false); out.set(0, 0, 0.3).applyMatrix4(this.rig.handR.matrixWorld); }
    else out.set(this.pos.x + Math.sin(this.facing) * 0.5, this.pos.y + this.height * 0.4, this.pos.z + Math.cos(this.facing) * 0.5);
    return out;
  }
  private shoot(at: Attack) {
    const g = this.game, pl = g.player;
    const m = this.muzzle(_v);
    // lead the target a little; never perfectly
    const lead = 0.25 + Math.random() * 0.2;
    const tx = pl.pos.x + pl.vel.x * lead, ty = pl.pos.y + 1.1, tz = pl.pos.z + pl.vel.z * lead;
    const d = new THREE.Vector3(tx - m.x, ty - m.y, tz - m.z).normalize();
    g.shots.enemyBolt(m, d, 30, Math.round(g.rpg.enemyHit(this.spec, at.mul)), this.cfg.color, at.knock);
    g.sfx('enemy_shot', this.pos, 0.6);
    g.fx.one(4, m.x, m.y, m.z, 0, 0, 0, 0.1, 0.2, 0.5, this.cfg.color, 4);
  }
  /** lightning: a marked circle on the ground, then the strike */
  private cast(at: Attack) {
    const g = this.game, pl = g.player;
    const n = this.spec.elite || this.spec.boss ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const lead = i * 0.35;
      g.shots.strike(pl.pos.x + pl.vel.x * lead + (i ? (Math.random() - 0.5) * 5 : 0), pl.pos.y, pl.pos.z + pl.vel.z * lead + (i ? (Math.random() - 0.5) * 5 : 0), 2.6, 0.75 + i * 0.18, Math.round(g.rpg.enemyHit(this.spec, at.mul)), this.cfg.color);
    }
    g.sfx('thunder_shot', this.pos, 0.6);
  }
  private flame(a: NonNullable<Enemy['atk']>, dt: number) {
    const g = this.game, pl = g.player, at = a.a;
    const m = this.muzzle(_v);
    const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
    for (let i = 0; i < 3; i++) g.fx.one(1, m.x, m.y, m.z, fx * (9 + Math.random() * 5) + (Math.random() - 0.5) * 3, (Math.random() - 0.3) * 2.5, fz * (9 + Math.random() * 5) + (Math.random() - 0.5) * 3, 0.5, 0.18, 0.7, i ? 0xff7a2a : 0xffd27a, 3.5, -2, 1.5);
    g.fx.hold(m, 0xff7a2a, 7, 1);
    this.flameT -= dt;
    if (this.flameT > 0) return;
    this.flameT = 0.22;
    if (Math.random() < 0.5) g.sfx('flame_burst', this.pos, 0.5);
    const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d < at.reach && Math.abs(pl.pos.y - this.pos.y) < 2.2 && (dx * fx + dz * fz) / (d || 1) > at.arc) pl.hurt(Math.round(g.rpg.enemyHit(this.spec, at.mul)), this.pos, 1, false);
  }
  private flameT = 0;

  // ---- bots
  private botAttack(a: NonNullable<Enemy['atk']>, dt: number, dist: number, hitT: number) {
    const g = this.game, at = a.a;
    if (a.t < 0.02) this.tellFx();
    if (this.cfg.bot === 'sweeper') {
      // rev up (shaking, sparks), then a spinning charge in a straight line
      if (a.t < hitT) { this.vel.x = -a.aimX * 1.2; this.vel.z = -a.aimZ * 1.2; if (Math.random() < dt * 30) g.fx.one(0, this.pos.x, this.pos.y + 0.2, this.pos.z, (Math.random() - 0.5) * 6, 2 + Math.random() * 3, (Math.random() - 0.5) * 6, 0.3, 0.03, 0.03, this.cfg.color, 3, 14, 1); }
      else if (a.t < hitT + 0.55) {
        if (!a.hitOpen) { a.hitOpen = true; g.sfx('drone_zap', this.pos, 0.7); }
        const lv = (at.lunge ?? 6) / 0.5; this.vel.x = a.aimX * lv; this.vel.z = a.aimZ * lv;
        if (!a.did) this.tryHit(a, dist);
        if (Math.random() < dt * 60) g.fx.one(0, this.pos.x, this.pos.y + 0.15, this.pos.z, -a.aimX * 4 + (Math.random() - 0.5) * 5, 1 + Math.random() * 3, -a.aimZ * 4 + (Math.random() - 0.5) * 5, 0.35, 0.03, 0.03, 0xffe9a0, 3, 14, 1);
      } else if (a.t > hitT + 1.1) this.setSt('chase');
      else a.hitOpen = false;
    } else {
      // drone: aim laser, then a burst
      if (a.t > hitT && !a.did) { a.did = true; this.shoot(at); }
      if (a.t > hitT + 0.2 && !a.hitOpen) { a.hitOpen = true; this.shoot(at); }
      if (a.t > hitT + 0.7) this.setSt('chase');
    }
  }
  private spin = 0;
  private botAnim(dt: number) {
    const sp = Math.hypot(this.vel.x, this.vel.z);
    const charging = this.st === 'attack';
    this.spin += dt * (charging ? 34 : 4 + sp * 2.5);
    if (this.cfg.bot === 'sweeper') {
      for (const p of this.parts) p.rotation.y = this.spin * (p.userData.dir ?? 1);
      const shake = charging && this.atk && this.atk.t < 0.6 ? 0.04 : 0;
      this.group.position.x += (Math.random() - 0.5) * shake; this.group.position.z += (Math.random() - 0.5) * shake;
      this.group.rotation.z = this.st === 'stagger' ? Math.sin(this.stT * 30) * 0.2 : 0;
      this.group.rotation.x = this.st === 'dead' ? -this.stT * 4 : 0;
    } else {
      for (const p of this.parts) p.rotation.y = this.spin * 3 * (p.userData.dir ?? 1);
      const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
      this.group.rotation.x = clamp((this.vel.x * fx + this.vel.z * fz) * 0.05, -0.4, 0.4) + (this.st === 'dead' ? this.stT * 5 : 0);
      this.group.rotation.z = this.st === 'stagger' ? Math.sin(this.stT * 30) * 0.3 : 0;
    }
  }

  dispose() {
    const g = this.game;
    this.releaseToken();
    g.pipe.scene.remove(this.group);
    g.phys.removeCapsule(this.cap);
    if (this.rig) this.rig.dispose();
    else { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); this.mat.dispose(); }
  }
}
const _c = new THREE.Color();

function buildSweeper(color: number, parts: THREE.Object3D[]): THREE.Group {
  const root = new THREE.Group();
  const g = new GeoBuilder(0);
  const body = rgb(0xc8a23a), dark = rgb(0x23262e), neon = rgb(color);
  g.cyl('solid', 0, 0.12, 0, 0.62, 0.56, 0.5, 10, body, { caps: true });
  g.cyl('solid', 0, 0.62, 0, 0.5, 0.34, 0.3, 10, rgb(0x8a7a3a), { caps: true });
  g.cyl('solid', 0, 0.02, 0, 0.66, 0.66, 0.12, 10, dark, { caps: true });
  g.box('solid', 0, 0.5, 0.56, 0.5, 0.2, 0.08, dark);
  g.box('solid', 0, 0.5, 0.6, 0.4, 0.06, 0.03, neon, { params: [3, 0, 0, 0] }); // eye slit
  g.cyl('solid', 0, 0.92, 0, 0.09, 0.09, 0.16, 6, neon, { caps: true, params: [3.5, 0, 0, 0] }); // beacon
  g.box('solid', -0.3, 1.05, -0.2, 0.03, 0.5, 0.03, dark);
  for (const z of [-0.2, 0.1]) g.box('solid', 0, 0.36, z, 1.3, 0.05, 0.05, rgb(0x2a2a2a));
  // hazard stripes
  for (let i = 0; i < 10; i += 2) { const a = (i / 10) * 6.283; g.box('solid', Math.cos(a) * 0.61, 0.2, Math.sin(a) * 0.61, 0.16, 0.1, 0.04, dark, { rotY: -a + Math.PI / 2 }); }
  root.add(g.build());
  for (const side of [-1, 1]) {
    const b = new GeoBuilder(0);
    b.cyl('solid', 0, 0, 0, 0.3, 0.3, 0.07, 8, dark, { caps: true });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; b.box('solid', Math.cos(a) * 0.34, 0.02, Math.sin(a) * 0.34, 0.2, 0.05, 0.05, i % 2 ? rgb(0xd8d0b0) : neon, { rotY: -a, params: [i % 2 ? 0 : 2.2, 0, 0, 0] }); }
    const br = b.build();
    br.position.set(side * 0.44, 0.04, 0.5);
    br.userData.dir = side;
    root.add(br);
    parts.push(br);
  }
  return root;
}
function buildDrone(color: number, parts: THREE.Object3D[]): THREE.Group {
  const root = new THREE.Group();
  const g = new GeoBuilder(0);
  const body = rgb(0x2c303a), neon = rgb(color);
  g.ball('solid', 0, 0.4, 0, 0.34, 0.24, 0.42, body, { seg: 8, rings: 5 });
  g.box('solid', 0, 0.36, 0.38, 0.2, 0.1, 0.12, rgb(0x15171d));
  g.ball('solid', 0, 0.36, 0.44, 0.07, 0.07, 0.05, neon, { params: [4, 0, 0, 0], seg: 6, rings: 4 }); // eye
  g.box('solid', 0, 0.2, 0.3, 0.06, 0.06, 0.5, rgb(0x15171d)); // gun
  for (const [x, z] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4]]) { g.beam('solid', [0, 0.44, 0], [x, 0.52, z], 0.05, 0.04, body); g.cyl('solid', x, 0.5, z, 0.06, 0.06, 0.1, 6, rgb(0x15171d), { caps: true }); }
  g.box('solid', 0, 0.58, -0.3, 0.3, 0.02, 0.1, neon, { params: [2.4, 0, 0, 0] });
  // paper talisman stuck on its shell: the city's machines are half haunted
  g.box('solid', 0.12, 0.6, 0.1, 0.1, 0.01, 0.24, rgb(0xe8d890), { params: [0.4, 0, 0, 0] });
  root.add(g.build());
  let i = 0;
  for (const [x, z] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4]]) {
    const b = new GeoBuilder(0);
    b.box('solid', 0, 0, 0, 0.56, 0.012, 0.06, rgb(0x9aa4b8));
    b.box('solid', 0, 0, 0, 0.06, 0.012, 0.56, rgb(0x9aa4b8));
    const r = b.build();
    r.position.set(x, 0.62, z);
    r.userData.dir = i++ % 2 ? 1 : -1;
    root.add(r);
    parts.push(r);
  }
  return root;
}
