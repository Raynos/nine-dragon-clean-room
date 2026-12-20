// Game: owns every system and the frame loop. Systems reach each other through this object.
import * as THREE from 'three';
import { Pipeline } from '../render/pipeline';
import { shared } from '../render/shared';
import { City } from '../world/city';
import type { LevelBuild } from '../world/ctx';
import { Physics } from './physics';
import { Input } from './input';
import { Fx } from '../fx/fx';
import { CameraRig } from '../actors/camera';
import { Player, WEAPON_COLOR, type Move } from '../actors/player';
import { Enemies } from '../actors/enemies';
import type { Enemy } from '../actors/enemy';
import { Shots } from '../combat/shots';
import { Gun } from '../combat/gun';
import { Hud } from '../ui/hud';
import { Menus, type MenuSettings } from '../ui/menus';
import { Dialogue } from '../ui/dialogue';
import { World } from './world';
import { Rides } from './rides';
import { Dungeons } from './dungeons';
import { Dragon } from './dragon';
import { Weather, Happenings } from './weather';
import { Minimap } from '../ui/minimap';
import { Title } from '../ui/title';
import { Crowd } from './crowd';
import { createRpg } from '../game/content';
import type { Rpg } from '../game/rpg';
import type { EnemySpec, WeaponId, RpgEvent } from '../game/types';
import { audio, type SfxId, SFX_IDS } from './audio';
import { START_LEVEL, SPAWN, WELLS, floorY, levelAt, wellTouches, WORLD_HALF, LEVELS } from './constants';
import { damp } from './rng';
import { Unstuck, type LevelSpot } from './unstuck';
import { GateSolids, addBootSolids } from './gates';
import { chooseLoadSpot, designedSpot, findOpenGround, settle, spotFault } from './safe-ground';
import type { Checkpoint } from '../game/types';
import { PLACES } from '../game/data/places';

const PLACE_LEVEL = new Map(PLACES.map((p) => [p.id, p.level]));

export interface Hit {
  amount: number; crit: boolean; dir: THREE.Vector3; knock: number; lift?: number; heavy?: boolean; stagger: number;
  by: WeaponId | 'grapple' | 'fall' | 'other'; blocked?: boolean;
}
/** anything the player can hit */
export interface Target {
  pos: THREE.Vector3;
  radius: number;
  height: number;
  alive: boolean;
  untargetable?: boolean;
  spec: EnemySpec;
  takeHit(h: Hit): void;
  grab?(to: THREE.Vector3, dur: number): boolean;
  launch?(vx: number, vy: number, vz: number, thrown?: boolean): void;
  yank?(x: number, y: number, z: number): void;
}

const SFX_ALIAS: Record<string, SfxId> = {
  step: 'step_wet', jump2: 'jump', slam: 'land_heavy', grapple: 'grapple_fire', zipEnd: 'grapple_release', umbrella: 'umbrella_open', umbrellaClose: 'umbrella_close',
  dive: 'wind_rush', perfect: 'parry', throw: 'guandao_hook', gulp: 'heal', swing: 'jian_swing', swingHeavy: 'jian_heavy',
};
const SFX_SET = new Set<string>(SFX_IDS);
const _d = new THREE.Vector3();
const _p = new THREE.Vector3();

export class Game {
  pipe: Pipeline;
  city!: City;
  phys!: Physics;
  input: Input;
  fx!: Fx;
  cam!: CameraRig;
  player!: Player;
  enemies!: Enemies;
  shots!: Shots;
  gun!: Gun;
  hud!: Hud;
  menus!: Menus;
  dialogue!: Dialogue;
  world!: World;
  rides!: Rides;
  dungeons!: Dungeons;
  dragon!: Dragon;
  weather?: Weather;
  happenings!: Happenings;
  minimap!: Minimap;
  title!: Title;
  crowd!: Crowd;
  unstuck!: Unstuck;
  /** the closed quest gates' solids (World draws them) */
  gates!: GateSolids;
  /** how the loaded game was placed (docs/SAVES.md), for the debug handle */
  loadedAt: { via: string; reason: string } | null = null;
  /** told about every kill (happenings, dungeons) */
  onKill: ((e: Enemy) => void)[] = [];
  settings: MenuSettings = { sens: 1, invertY: false, music: 0.55, sfx: 0.9, quality: 'auto', gyro: false };
  /** set by the happenings system */
  startHappening?: (id: string) => void;
  rpg: Rpg;
  time = 0;
  /** active city level and its build */
  level = START_LEVEL;
  build: LevelBuild | null = null;
  anchors: { x: number; y: number; z: number }[] = [];
  /** extra targets (bosses, dummies) besides the pack */
  extraTargets: Target[] = [];
  targets: Target[] = [];
  private hitstop = 0;
  private slow = 1; private slowT = 0;
  /** no enemy aggro (cutscenes, dialogue) */
  peaceful = false;
  /** ranged HUD state, written by the gun system */
  spread = 0;
  ammoText = '';
  private audioOn = false;
  private look = { x: 0, y: 0 };
  private combatT = 0;
  private respawnT = -1;
  /** per-frame hooks for systems added by later modules */
  systems: { update(dt: number, real: number): void }[] = [];
  onRpg: ((e: RpgEvent) => void)[] = [];
  ready = false;

  constructor(canvas: HTMLCanvasElement) {
    this.pipe = new Pipeline(canvas);
    this.input = new Input(canvas);
    this.rpg = createRpg();
    this.input.onAnyInput = () => this.unlockAudio();
  }
  get levelFloor() {
    return floorY(this.level);
  }

  async init(city: City) {
    this.city = city;
    this.phys = await Physics.create();
    this.fx = new Fx(this.pipe.scene);
    this.cam = new CameraRig(this.pipe.camera, this.phys);
    this.hud = new Hud(this);
    this.player = new Player(this);
    this.enemies = new Enemies(this);
    this.shots = new Shots(this);
    this.gun = new Gun(this);
    this.menus = new Menus(this);
    this.dialogue = new Dialogue(this, this.menus);
    this.loadSettings();
    this.rpg.on((e) => this.onRpgEvent(e));
    city.onLevelBuilt = (b) => this.phys.addLevel(b);
    // every solid that can hold the Courier (the shafts, the closed quest gates) before the save places them
    this.gates = addBootSolids(this.phys, city.shafts, this.rpg.state.flags);
    await this.placeFromSave();
    this.world = new World(this);
    this.rides = new Rides(this);
    this.dungeons = new Dungeons(this);
    this.dragon = new Dragon(this);
    new Weather(this);
    this.happenings = new Happenings(this);
    this.minimap = new Minimap(this);
    this.crowd = new Crowd(this);
    this.title = new Title(this);
    this.unstuck = new Unstuck(this);
    this.ready = true;
  }

  /**
   * Puts the Courier where the save says, if that is still true (docs/SAVES.md): the checkpoint's level is
   * built and stamped (its stamp depends on the level alone, never on progress or the hero); the save's
   * stamp must match or the position is dropped for the level's designed respawn; a designed spot is
   * resolved again; the result must be open ground or it moves to the nearest open ground.
   */
  private async placeFromSave() {
    const rpg = this.rpg, saved = rpg.state.checkpoint;
    await this.enterLevel(saved.level, true);
    this.phys.refreshQueries();
    const got = chooseLoadSpot(this.phys, saved, rpg.posWorld, this.phys.stamp(saved.level), (c) => this.resolveSpot(c), (lv) => this.respawnPoint(lv));
    this.loadedAt = { via: got.via, reason: got.reason };
    if (got.via !== 'saved' && got.via !== 'resolved') console.info(`[save] placed by ${got.via}: ${got.reason}`);
    const cp = got.cp;
    if (cp.level !== this.level) { await this.enterLevel(cp.level, true); this.phys.refreshQueries(); }
    this.installGuard();
    rpg.setCheckpoint(cp.level, cp.x, cp.y, cp.z, cp.id);
    this.player.teleport(cp.x, cp.y + 0.05, cp.z);
  }

  /** lets the rpg layer check its checkpoint against the built world (it never saves a blocked spot) */
  private installGuard() {
    const ph = this.phys;
    this.rpg.guard = {
      stamp: (lv) => ph.stamp(lv),
      open: (cp) => (ph.hasLevel(cp.level) ? !spotFault(ph, cp.x, cp.y, cp.z) : null),
      respawn: (lv) => this.respawnPoint(lv),
    };
  }

  /** a designed spot (by place id) in the world as built today, settled on its ground */
  resolveSpot(cp: Checkpoint): Checkpoint | null {
    if (!cp.id) return null;
    const lv = PLACE_LEVEL.get(cp.id) ?? cp.level;
    const s = designedSpot(this.city.levels.get(lv)?.places, cp.id);
    if (!s) return null;
    const g = this.phys.hasLevel(lv) ? settle(this.phys, s.x, s.y, s.z) : null;
    return { level: lv, x: s.x, y: g ? g.y + 0.02 : s.y, z: s.z, id: cp.id };
  }

  /** the designed respawn of a city level: the Square on Taiping Ward, the Dragon Line dock elsewhere */
  respawnPoint(level: number): Checkpoint {
    const id = level === START_LEVEL ? 'square' : 'dock_' + level;
    return this.resolveSpot({ level, x: 0, y: 0, z: 0, id }) ?? { level: START_LEVEL, x: SPAWN.x, y: SPAWN.y, z: SPAWN.z, id: 'square' };
  }

  /** the checkpoint as a spot to stand on now: resolved, and moved to open ground if something closed over it */
  checkpointSpot(): LevelSpot {
    const cp = this.rpg.state.checkpoint;
    const c = (cp.id && this.resolveSpot(cp)) || cp;
    if (!this.phys.hasLevel(c.level) || !spotFault(this.phys, c.x, c.y, c.z)) return c;
    const near = findOpenGround(this.phys, c.x, c.y, c.z);
    return near ? { level: c.level, ...near } : c;
  }

  /** make `level` the active one: built, lit, collidable, populated */
  async enterLevel(level: number, instant = false) {
    this.level = level;
    this.city.setActive(level, instant);
    const b = await this.city.ensure(level, () => new Promise((r) => setTimeout(r, 0)));
    this.phys.addLevel(b);
    if (this.level !== level) return;
    this.city.setActive(level, instant);
    this.build = b;
    this.anchors = b.anchors.concat(this.city.shafts.anchors);
    this.enemies.setLevel(level);
    audio.setAmbience(level);
    this.rpg.dispatch({ type: 'level_entered', cityLevel: level });
    const info = LEVELS[level - 1];
    if (info && !instant) this.hud.banner(info.zh, info.name, `Level ${level} of 9`);
    // keep neighbours' colliders light: drop levels two or more away
    for (const l of this.phys.loadedLevels()) if (Math.abs(l - level) > 1) this.phys.removeLevel(l);
    // memory: forget levels far away; then quietly build the neighbours so a fall or a stair never outruns the city
    for (const l of this.city.builtLevels()) if (Math.abs(l - level) > 1) this.city.drop(l);
    const slow = () => new Promise<void>((r) => setTimeout(r, 30));
    for (const n of [level - 1, level + 1]) {
      if (n < 1 || n > 9 || this.level !== level) continue;
      await slow();
      await this.city.ensure(n, slow).catch(() => {});
    }
  }

  unlockAudio() {
    if (this.audioOn) return;
    this.audioOn = true;
    audio.unlock().then(() => { audio.setAmbience(this.level); audio.setMood('peace'); }).catch(() => (this.audioOn = false));
  }
  sfx(id: string, pos?: { x: number; y: number; z: number }, volume = 1) {
    let sid = SFX_ALIAS[id] ?? id;
    if (id === 'swing' || id === 'swingHeavy') { const m = this.rpg.state.melee; if (m === 'guandao') sid = 'guandao_swing'; else if (m === 'ropedart') sid = 'ropedart_swing'; }
    if (!SFX_SET.has(sid)) return;
    audio.play(sid as SfxId, { pos, volume });
  }

  freeze(sec: number) {
    this.hitstop = Math.max(this.hitstop, sec);
  }
  slowmo(scale: number, sec: number) {
    this.slow = scale; this.slowT = sec;
  }

  /** ground height under (x, z), searching down from fromY */
  groundY(x: number, z: number, fromY: number): number {
    const h = this.phys.cast(x, fromY, z, 0, -1, 0, 60);
    return h ? fromY - h.t : fromY - 60;
  }
  /** the peaceful heart of Taiping Ward: no street spawns */
  isCalm(x: number, z: number): boolean {
    return this.level === 5 && Math.abs(x) < 80 && z > 20 && z < 190;
  }
  /** lift for the umbrella: steam rising up the wells */
  updraft(p: THREE.Vector3): number {
    for (const w of WELLS) {
      if (!wellTouches(w, this.level)) continue;
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (d < w.r * 0.45 && w.id !== 'throat') return 7;
    }
    return 0;
  }
  /** where to hurl a hooked foe: at the nearest drop if one is close */
  throwDir(p: THREE.Vector3, camYaw: number): THREE.Vector3 {
    let best = 1e9;
    _d.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    for (const w of WELLS) {
      if (!wellTouches(w, this.level)) continue;
      const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz) - w.r;
      if (d < 14 && d < best && d > -w.r) { best = d; _d.set(dx, 0, dz).normalize(); }
    }
    // the cube's edge
    const ex = WORLD_HALF - Math.abs(p.x), ez = WORLD_HALF - Math.abs(p.z);
    if (Math.min(ex, ez) < 12 && Math.min(ex, ez) < best) { if (ex < ez) _d.set(Math.sign(p.x), 0, 0); else _d.set(0, 0, Math.sign(p.z)); }
    return _d;
  }
  potionCount(): number {
    const inv = this.rpg.state.inventory;
    let n = 0;
    for (const it of this.rpg.content.items) if (it.kind === 'consumable' && it.heal && inv[it.id]) n += inv[it.id];
    return n;
  }
  usePotion() {
    const inv = this.rpg.state.inventory;
    const st = this.rpg.stats();
    if (this.rpg.state.hp >= st.maxHp || this.player.dead) return;
    const it = this.rpg.content.items.filter((i) => i.kind === 'consumable' && i.heal && inv[i.id]).sort((a, b) => (a.heal ?? 0) - (b.heal ?? 0))[0];
    if (!it) { this.sfx('ui_deny'); return; }
    if (this.rpg.useItem(it.id)) {
      this.sfx('heal', this.player.pos);
      this.fx.sparkle(this.player.pos, 0x7dffb0, 22, 2.2);
      this.hud.toast(`+ ${it.name}`, 0x7dffb0);
    }
  }

  // ---------------------------------------------------------------- combat glue
  playerStrike(t: Target, weapon: WeaponId | 'grapple', move: Move, opts: { charged?: boolean; point?: THREE.Vector3; dir?: THREE.Vector3; quiet?: boolean } = {}) {
    const pl = this.player;
    const w: WeaponId = weapon === 'grapple' ? this.rpg.state.melee : weapon;
    const back = Math.sin((t as any).facing ?? 0) * (t.pos.x - pl.pos.x) + Math.cos((t as any).facing ?? 0) * (t.pos.z - pl.pos.z) > 0.3;
    const res = this.rpg.playerHit(w, move.mul, t.spec, { backstab: back, airborne: !pl.grounded, charged: opts.charged });
    const dir = opts.dir ? _d.copy(opts.dir) : _d.set(t.pos.x - pl.pos.x, 0, t.pos.z - pl.pos.z);
    dir.y = 0;
    if (dir.lengthSq() < 1e-6) dir.set(Math.sin(pl.facing), 0, Math.cos(pl.facing));
    dir.normalize();
    const hit: Hit = { amount: res.amount, crit: res.crit, dir: dir.clone(), knock: move.knock, lift: move.lift, heavy: move.heavy, stagger: move.stagger, by: weapon };
    const wasAlive = t.alive;
    t.takeHit(hit);
    const p = opts.point ? _p.copy(opts.point) : _p.set(t.pos.x - dir.x * t.radius * 0.7, t.pos.y + Math.min(t.height * 0.62, 1.5), t.pos.z - dir.z * t.radius * 0.7);
    const color = WEAPON_COLOR[w];
    if (hit.blocked) { this.fx.clang(p, dir.clone().negate(), 0xcfe0ff); this.sfx('block', p, 0.9); }
    else {
      this.fx.hit(p, dir, color, !!move.heavy || res.crit);
      const hitSfx = w === 'guandao' ? 'guandao_hit' : w === 'ropedart' ? 'ropedart_hit' : w === 'jian' ? 'jian_hit' : 'hit_metal';
      this.sfx(hitSfx, p, opts.quiet ? 0.5 : 1);
      if (res.crit) this.sfx('crit', p, 0.8);
    }
    this.hud.damageNumber(p, hit.amount, res.crit, hit.blocked ? 0xaab4c8 : undefined);
    const killed = wasAlive && !t.alive;
    this.freeze(move.stop * (res.crit ? 1.35 : 1) + (killed ? 0.05 : 0));
    this.cam.shake(move.shake * (res.crit ? 1.3 : 1));
    if (killed) this.cam.punch(-2.5);
    const ls = this.rpg.charmValue('lifesteal');
    if (ls > 0) this.rpg.healPlayer(hit.amount * ls);
    this.combatT = 6;
    return { killed, crit: res.crit };
  }
  onEnemyKilled(e: Enemy, by: string) {
    _p.set(e.pos.x, e.pos.y + e.height * 0.5, e.pos.z);
    this.fx.death(_p, e.cfg.color, e.spec.elite || e.spec.boss);
    this.sfx('enemy_die', e.pos, 0.9);
    if (e.spec.elite || e.spec.boss) { this.slowmo(0.25, 0.7); this.cam.shake(0.6); }
    const b = by === 'grapple' || by === 'fall' || by === 'other' ? by : (by as WeaponId);
    for (const f of this.onKill) f(e);
    this.rpg.dispatch({ type: 'enemy_killed', spec: e.spec, cityLevel: this.level, place: e.place, pos: { x: e.pos.x, y: e.pos.y, z: e.pos.z }, by: b });
  }
  private onRpgEvent(e: RpgEvent) {
    const hud = this.hud;
    switch (e.type) {
      case 'xp': hud.feed(`+${e.amount} XP`, 'xp'); break;
      case 'cash': if (e.amount > 0) { hud.feed(`+${e.amount} 文 cash`); this.sfx('cash', undefined, 0.5); } break;
      case 'item': { const it = this.rpg.content.items.find((i) => i.id === e.item); if (it && e.count > 0) { hud.feed(`${it.name}${e.count > 1 ? ' ×' + e.count : ''}`, 'r' + it.rarity); this.sfx('pickup', undefined, 0.5); } break; }
      case 'level_up': {
        hud.banner('升', `Level ${e.level}`, 'The Stack feels smaller');
        this.sfx('level_up');
        this.fx.sparkle(this.player.pos, 0xffd27a, 60, 3.5);
        this.fx.slam(this.player.pos, 5, 0xffd27a);
        this.fx.light(this.player.center, 0xffd27a, 16, 1.2);
        break;
      }
      case 'banner': hud.banner('', e.text, e.sub ?? ''); break;
    }
    for (const f of this.onRpg) f(e);
  }
  onPlayerDied() {
    this.rpg.dispatch({ type: 'player_died' });
    this.sfx('death');
    this.slowmo(0.3, 1.2);
    this.hud.showDead(true);
    audio.setMood('silence');
    this.respawnT = 3.2;
  }
  /** move the Courier anywhere in the city: the destination level is built and solid before they arrive */
  async warp(level: number, x: number, y: number, z: number, facing?: number, to?: () => { x: number; y: number; z: number }) {
    this.warping = true;
    try {
      await this.enterLevel(level, true);
      this.phys.refreshQueries();
      // `to` picks the spot once the level is solid (a designed spot settles on today's ground)
      const at = this.openSpot(to ? to() : { x, y, z });
      this.player.teleport(at.x, at.y, at.z, facing);
      this.player.vel.set(0, 0, 0);
    } finally { this.warping = false; }
  }

  /**
   * Every teleport goes through open ground (docs/SAVES.md): `at` (feet) as given when the Courier may stand
   * there, else the nearest open ground within 10 m, else the checkpoint. The level must be solid.
   */
  openSpot(at: { x: number; y: number; z: number }): { x: number; y: number; z: number } {
    if (!spotFault(this.phys, at.x, at.y, at.z)) return at;
    const near = findOpenGround(this.phys, at.x, at.y, at.z);
    if (near) return { x: near.x, y: near.y + 0.05, z: near.z };
    const cp = this.checkpointSpot();
    return { x: cp.x, y: cp.y + 0.05, z: cp.z };
  }
  /** a teleport on the current level, through open ground (ride exits, scripted ends) */
  placeOpen(x: number, y: number, z: number, facing?: number) {
    this.phys.refreshQueries();
    const at = this.openSpot({ x, y, z });
    this.player.teleport(at.x, at.y, at.z, facing);
  }
  /** where the Dragon Line sets the Courier down on `level`: the dock's designed landing settled on today's ground, at teleport height */
  travelSpot(level: number): { x: number; y: number; z: number } {
    const r = this.resolveSpot({ level, x: 0, y: 0, z: 0, id: `dock_${level}` }) ?? this.respawnPoint(level);
    return { x: r.x, y: r.y + 0.05, z: r.z };
  }
  warping = false;

  fellOut() {
    // off the cube: back to the last checkpoint, bruised
    if (this.warping || this.respawning) return;
    void this.respawn(false);
  }
  private respawning = false;
  get respawningNow() { return this.respawning; }
  private async respawn(died: boolean) {
    if (this.respawning) return;
    this.respawning = true;
    const hud = this.hud;
    try {
      hud.fade(true);
      await new Promise((r) => setTimeout(r, 520));
      if (died) this.rpg.respawn();
      const cp = this.rpg.state.checkpoint;
      this.shots.clear();
      // the Courier hangs where they are while the checkpoint's level is drawn (see Player.update)
      if (cp.level !== this.level) { this.warping = true; try { await this.enterLevel(cp.level, true); } finally { this.warping = false; } }
      this.enemies.clear();
      this.phys.refreshQueries();
      const at = this.checkpointSpot();
      this.player.teleport(at.x, at.y + 0.05, at.z);
      this.player.revive();
    } finally {
      this.respawning = false;
      hud.showDead(false);
      hud.fade(false);
      audio.setMood('peace');
    }
  }

  // ---------------------------------------------------------------- frame
  update(real: number) {
    const inp = this.input, pl = this.player, cam = this.cam;
    this.time += real;
    inp.update(this.time);
    // time scale: hitstop freezes the world for a few frames; slow-mo eases back
    let dt = real;
    if (this.hitstop > 0) { this.hitstop -= real; dt = real * 0.04; }
    else if (this.slowT > 0) { this.slowT -= real; dt = real * (this.slowT > 0.2 ? this.slow : this.slow + (1 - this.slow) * (1 - this.slowT / 0.2)); }
    shared.uTime.value += real;

    // look
    inp.consumeLook(this.look);
    cam.look(this.look.x, this.look.y);
    if (inp.consume('heal')) this.usePotion();

    // level streaming by altitude
    const lv = levelAt(pl.pos.y + 1.2);
    if (lv !== this.level && lv >= 1 && lv <= 9 && this.ready && !this.warping) void this.enterLevel(lv);
    // the mist holds you for a breath if the street below is not solid yet
    if (!this.phys.hasLevel(lv) && pl.vel.y < -3 && pl.pos.y < floorY(lv) + 16) pl.vel.y = -3;

    this.targets.length = 0;
    for (const e of this.enemies.near) if (e.alive) this.targets.push(e);
    for (const t of this.extraTargets) if (t.alive) this.targets.push(t);

    this.rides.update(dt);
    pl.update(dt);
    this.enemies.update(dt);
    this.shots.update(dt);
    this.world.update(dt, real);
    this.dungeons.update(dt, real);
    this.dragon.update(dt);
    this.weather!.update(dt, real);
    this.happenings.update(dt, real);
    this.crowd.update(dt);
    for (const s of this.systems) s.update(dt, real);
    this.phys.step();

    // camera
    const aspect = window.innerWidth / window.innerHeight;
    const sp = Math.hypot(pl.vel.x, pl.vel.z);
    cam.speedFov = damp(cam.speedFov, pl.speedLines * 16 + (pl.sprinting ? 4 : 0), 5, real);
    cam.setFirstPerson(pl.drawn === 'ranged' && !pl.dead && !pl.busy);
    pl.bodyVisible = cam.fp < 0.72 && (cam.dist > 0.85 || cam.fp > 0.05) && !this.world.cineOn;
    cam.update(real, pl.pos, pl.eyeH, aspect, { yaw: Math.atan2(-pl.vel.x, -pl.vel.z), speed: inp.device === 'desktop' ? 0 : sp });
    this.gun.update(dt, real);
    shared.uCamPos.value.copy(cam.cam.position);
    this.pipe.comp.uniforms.uSpeed.value = pl.speedLines;

    // death → respawn
    if (this.respawnT > 0) { this.respawnT -= real; if (this.respawnT <= 0) void this.respawn(true); }
    // music follows the fight
    this.combatT -= real;
    if (this.enemies.inCombat()) this.combatT = Math.max(this.combatT, 2.5);
    if (this.audioOn && !pl.dead && !this.musicLock) audio.setMood(this.combatT > 0 ? 'combat' : this.level === 5 ? 'peace' : 'explore');
    audio.setListener(cam.cam.position, cam.fwd);
    audio.update(real);

    this.fx.update(dt, cam.cam.position);
    this.city.update(real);
    this.hud.update(real);
    this.menus.update(real); this.minimap.update(real); this.title.update(real);
    this.dialogue.update(real);
    this.rpg.dispatch({ type: 'tick', dt });
    this.pipe.render();
  }
  // ---------------------------------------------------------------- settings + fast travel
  private loadSettings() {
    try { Object.assign(this.settings, JSON.parse(localStorage.getItem('nds.settings') ?? '{}')); } catch { /* private mode */ }
    this.applySettings(false);
  }
  applySettings(save = true) {
    const s = this.settings, inp = this.input;
    inp.mouseSens = 0.0023 * s.sens;
    inp.touchSens = 0.0052 * s.sens;
    inp.invertY = s.invertY;
    audio.setVolumes({ music: s.music, sfx: s.sfx });
    this.pipe.setQuality(s.quality);
    if (save) try { localStorage.setItem('nds.settings', JSON.stringify(s)); } catch { /* private mode */ }
  }
  /** ride the Dragon Line to another level's dock */
  async travel(level: number) {
    if (this.warping || level === this.level) return;
    const hud = this.hud;
    this.menus.close();
    this.player.setBusy(true);
    this.sfx('dragon_line');
    this.fx.slam(this.player.pos, 6, 0x2dffa8);
    this.fx.sparkle(this.player.pos, 0x2dffa8, 80, 5);
    hud.fade(true);
    await new Promise((r) => setTimeout(r, 520));
    // the dock's designed landing, settled on today's ground (dock_1's raw place + 0.4 m stood 0.5 m inside a box)
    await this.warp(level, 40.5, floorY(level) + 0.4, -35.5, undefined, () => this.travelSpot(level));
    this.enemies.clear();
    this.player.setBusy(false);
    this.rpg.dispatch({ type: 'traversed', kind: 'dragonline', amount: 1 });
    hud.fade(false);
    const info = LEVELS[level - 1];
    hud.banner(info.zh, info.name, 'Dragon Line');
    this.fx.slam(this.player.pos, 6, 0x2dffa8);
  }
  /** set by boss fights / set pieces that pick their own music */
  musicLock = false;
}
