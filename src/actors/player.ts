// The Courier: movement, jumps, dodge, melee combos and skills, grapple, umbrella glide, dives.
import * as THREE from 'three';
import type { Game, Target } from '../core/game';
import { G_PLAYER, G_WORLD, G_PLATFORM, type Capsule } from '../core/physics';
import { Rig } from './rig';
import { Animator, type BaseMode, type Clip, type Stance } from './anim';
import * as C from './clips';
import { makeJian, makeGuandao, makeRopeDart, makeUmbrella, makeCrossbow, makeFirework, makeTalismans, type WeaponMesh } from './weapons';
import type { Trail, Beam } from '../fx/fx';
import { clamp, damp, angDiff } from '../core/rng';
import { SPAWN, floorY } from '../core/constants';
import type { WeaponId } from '../game/types';

const CAP_R = 0.32, CAP_HH = 0.55, CAP_C = CAP_R + CAP_HH;
const GRAV_UP = 27, GRAV_DOWN = 40;
const RUN = 6.3, SPRINT = 9.6, WALK = 2.3;

export interface Move {
  clip: Clip;
  mul: number;
  reach: number;
  /** cos of half arc */
  arc: number;
  knock: number;
  lift?: number;
  lunge: number;
  stop: number;
  shake: number;
  heavy?: boolean;
  /** 0..1 poise damage */
  stagger: number;
}
const JIAN: Move[] = [
  { clip: C.JIAN_1, mul: 1.0, reach: 2.5, arc: 0.1, knock: 2.5, lunge: 1.1, stop: 0.045, shake: 0.16, stagger: 0.5 },
  { clip: C.JIAN_2, mul: 1.0, reach: 2.6, arc: 0.0, knock: 2.5, lunge: 1.0, stop: 0.045, shake: 0.16, stagger: 0.5 },
  { clip: C.JIAN_3, mul: 1.3, reach: 2.8, arc: -1, knock: 3.5, lift: 3.5, lunge: 1.3, stop: 0.06, shake: 0.22, stagger: 0.7 },
  { clip: C.JIAN_4, mul: 2.1, reach: 3.0, arc: 0.2, knock: 8, lunge: 2.2, stop: 0.11, shake: 0.42, heavy: true, stagger: 1.2 },
];
const DAO: Move[] = [
  { clip: C.DAO_1, mul: 1.0, reach: 3.5, arc: -0.2, knock: 5, lunge: 1.2, stop: 0.07, shake: 0.26, stagger: 0.9, heavy: true },
  { clip: C.DAO_2, mul: 1.15, reach: 3.6, arc: -1, knock: 6, lunge: 1.2, stop: 0.07, shake: 0.28, stagger: 1.0, heavy: true },
  { clip: C.DAO_3, mul: 1.9, reach: 3.8, arc: 0.3, knock: 10, lunge: 1.8, stop: 0.13, shake: 0.5, stagger: 1.6, heavy: true },
];
const DART: Move[] = [
  { clip: C.DART_1, mul: 1.0, reach: 5.2, arc: -0.5, knock: 2, lunge: 0.4, stop: 0.03, shake: 0.12, stagger: 0.4 },
  { clip: C.DART_2, mul: 1.0, reach: 5.2, arc: -0.5, knock: 2, lunge: 0.4, stop: 0.03, shake: 0.12, stagger: 0.4 },
  { clip: C.DART_3, mul: 1.1, reach: 5.6, arc: -1, knock: 4, lunge: 0.2, stop: 0.04, shake: 0.2, stagger: 0.7 },
];
const SKILL: Record<string, Move> = {
  jian: { clip: C.JIAN_THRUST, mul: 2.8, reach: 3.2, arc: 0.55, knock: 9, lunge: 0, stop: 0.12, shake: 0.5, heavy: true, stagger: 1.5 },
  guandao: { clip: C.DAO_HOOK, mul: 1.2, reach: 4.2, arc: 0.5, knock: 0, lunge: 0.6, stop: 0.1, shake: 0.4, heavy: true, stagger: 2 },
  ropedart: { clip: C.DART_3, mul: 1.6, reach: 6.5, arc: -1, knock: 6, lunge: 0, stop: 0.05, shake: 0.3, stagger: 1 },
};
const PLUNGE: Move = { clip: C.JIAN_PLUNGE_LAND, mul: 2.2, reach: 3.6, arc: -1, knock: 7, lift: 4, lunge: 0, stop: 0.12, shake: 0.6, heavy: true, stagger: 1.6 };
export const WEAPON_COLOR: Record<WeaponId, number> = { jian: 0x4ff0ff, guandao: 0xff5a36, ropedart: 0xffd27a, crossbow: 0x39ff88, firework: 0xffb040, thunder: 0xb48cff };

type St = 'move' | 'dodge' | 'attack' | 'zip' | 'glide' | 'dive' | 'plunge' | 'stun' | 'dead' | 'busy';

const _w = new THREE.Vector3();
const _d = new THREE.Vector3();
const _o = { x: 0, y: 0, z: 0 };
const _p = new THREE.Vector3();

export class Player {
  pos = new THREE.Vector3(SPAWN.x, SPAWN.y, SPAWN.z);
  vel = new THREE.Vector3();
  /** model yaw: forward = (sin, 0, cos) */
  facing = Math.PI;
  grounded = true;
  st: St = 'move';
  rig: Rig;
  anim: Animator;
  cap: Capsule;
  stamina = 100;
  radius = CAP_R;
  iframes = 0;
  sprinting = false;
  /** which weapon set is out: melee always third person, ranged goes first person */
  drawn: 'melee' | 'ranged' = 'melee';
  private airJumps = 1;
  private coyote = 0;
  private stT = 0;
  private dodgeDir = new THREE.Vector3();
  private combo = 0;
  private comboT = 0;
  private atk: { move: Move; hitOpen: boolean; free: boolean; hit: Set<Target>; target: Target | null; lungeT: number; lungeV: number; skill: boolean; hooked: Target | null } | null = null;
  skillCd = 0;
  skillMax = 5;
  private weapons = new Map<string, WeaponMesh>();
  private umbrella: THREE.Group;
  private trail: Trail;
  private lastPhase = 0;
  private turn = 0;
  private fallStart = 0;
  private wasGrounded = true;
  private airT = 0;
  // grapple
  grappleTarget: { x: number; y: number; z: number; enemy?: Target } | null = null;
  private grappleScan = 0;
  private zip: { x: number; y: number; z: number; t: number; speed: number; stuck: number; enemy?: Target } | null = null;
  private rope: Beam | null = null;
  grappleCd = 0;
  /** set by the world: typhoon wind strips the glide */
  glideBlocked = false;
  /** world wind pushing the player (typhoon) */
  wind = new THREE.Vector3();
  private glideDist = 0;
  private diveDist = 0;
  private roofT = 0;
  /** eye height for the first-person camera */
  eyeH = 1.62;
  /** hides the body (first person) */
  bodyVisible = true;
  speedLines = 0;
  /** footing: the platform (monorail, lift, cable car) carrying the player this frame */
  carry = new THREE.Vector3();
  carryDebt = new THREE.Vector3();
  /** riding something that owns our position (cable car, lift): set each frame by the ride */
  mount: { pos: THREE.Vector3; pose: 'stand' | 'sit' | 'float' } | null = null;
  onHurt?: (amount: number) => void;

  constructor(public game: Game) {
    const hx = (h: number): [number, number, number] => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
    this.rig = new Rig({
      top: hx(0x1f2c48), bottom: hx(0x2b3344), trim: hx(0xc2402c), accent: hx(0xd4aa50), boots: hx(0x14171f),
      robe: 'tunic', hat: 'douli', hatColor: hx(0xc9b684), tail: 'scarf', tailColor: hx(0xd8432e), sleeves: 'wide', bracer: true, glow: 0.5,
      skin: hx(0xe0b890),
    });
    this.anim = new Animator(this.rig);
    this.anim.onEvent = (n) => this.onAnim(n);
    game.pipe.scene.add(this.rig.group);
    this.cap = game.phys.capsule(this.pos.x, this.pos.y + CAP_C, this.pos.z, CAP_HH, CAP_R, G_PLAYER, G_WORLD | G_PLATFORM);
    this.weapons.set('jian', makeJian(WEAPON_COLOR.jian));
    this.weapons.set('guandao', makeGuandao(WEAPON_COLOR.guandao));
    this.weapons.set('ropedart', makeRopeDart(WEAPON_COLOR.ropedart));
    this.weapons.set('crossbow', makeCrossbow(WEAPON_COLOR.crossbow));
    this.weapons.set('firework', makeFirework(WEAPON_COLOR.firework));
    this.weapons.set('thunder', makeTalismans(WEAPON_COLOR.thunder));
    for (const w of this.weapons.values()) { this.rig.handR.add(w.group); w.group.visible = false; }
    this.umbrella = makeUmbrella();
    this.umbrella.visible = false;
    this.rig.handR.add(this.umbrella);
    // umbrella handle runs down the hand's -Z... the canopy opens along local +Y; the hand's +Z is the "blade" axis
    this.umbrella.rotation.x = Math.PI / 2;
    this.umbrella.position.set(0, 0, 0.95);
    this.trail = game.fx.trail(WEAPON_COLOR.jian, 1, 0.55);
  }

  get melee(): WeaponId {
    return this.game.rpg.state.melee;
  }
  get center(): THREE.Vector3 {
    return _p.set(this.pos.x, this.pos.y + 1.0, this.pos.z);
  }
  get forward(): THREE.Vector3 {
    return _d.set(Math.sin(this.facing), 0, Math.cos(this.facing));
  }
  get dead() {
    return this.st === 'dead';
  }
  get busy() {
    return this.st === 'busy';
  }
  setBusy(on: boolean) {
    if (on && this.st !== 'dead') { this.st = 'busy'; this.vel.set(0, 0, 0); this.endAttack(); }
    else if (!on && this.st === 'busy') this.st = 'move';
  }
  teleport(x: number, y: number, z: number, facing?: number) {
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    if (facing !== undefined) this.facing = facing;
    this.game.phys.teleport(this.cap, x, y + CAP_C, z);
    // (put somewhere new: the last safe spot and the trap watch start over from here)
    this.game.unstuck?.placed();
    this.endZip();
    if (this.st !== 'dead' && this.st !== 'busy') this.st = 'move';
  }

  private moves(): Move[] {
    return this.melee === 'guandao' ? DAO : this.melee === 'ropedart' ? DART : JIAN;
  }
  private stance(): Stance {
    if (this.drawn === 'ranged') return 'ranged';
    return this.melee === 'guandao' ? 'guandao' : this.melee === 'ropedart' ? 'ropedart' : 'jian';
  }

  // ---------------------------------------------------------------- frame
  update(dt: number) {
    const g = this.game, inp = g.input, cam = g.cam;
    this.stT += dt;
    this.iframes = Math.max(0, this.iframes - dt);
    this.skillCd = Math.max(0, this.skillCd - dt);
    this.grappleCd = Math.max(0, this.grappleCd - dt);
    this.comboT -= dt;
    if (this.comboT <= 0 && this.st !== 'attack') this.combo = 0;
    const maxSt = g.rpg.stats().maxStamina;
    if (this.st !== 'dodge' && this.st !== 'glide') this.stamina = Math.min(maxSt, this.stamina + dt * (this.st === 'attack' ? 12 : 26));

    // camera-relative wish direction
    const mx = inp.move.x, my = inp.move.y;
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
    _w.set(-sy * my + cy * mx, 0, -cy * my - sy * mx);
    const wl = Math.min(1, _w.length());
    if (wl > 0.001) _w.normalize();
    const wish = _w;
    const prevFacing = this.facing;

    switch (this.st) {
      case 'move': this.tickMove(dt, wish, wl); break;
      case 'dodge': this.tickDodge(dt, wish, wl); break;
      case 'attack': this.tickAttack(dt, wish, wl); break;
      case 'zip': this.tickZip(dt); break;
      case 'glide': this.tickGlide(dt, wish, wl); break;
      case 'dive': this.tickDive(dt, wish, wl); break;
      case 'plunge': this.tickPlunge(dt); break;
      case 'stun': this.tickStun(dt); break;
      case 'dead': this.vel.x = damp(this.vel.x, 0, 6, dt); this.vel.z = damp(this.vel.z, 0, 6, dt); this.vel.y -= GRAV_DOWN * dt; break;
      case 'busy': this.vel.x = 0; this.vel.z = 0; this.vel.y -= GRAV_DOWN * dt; break;
    }

    // integrate through the character controller
    if (this.mount) {
      this.pos.copy(this.mount.pos);
      this.vel.set(0, 0, 0);
      this.carry.set(0, 0, 0);
      g.phys.teleport(this.cap, this.pos.x, this.pos.y + CAP_C, this.pos.z);
      this.grounded = this.wasGrounded = true;
      this.coyote = 0.12; this.airT = 0; this.fallStart = this.pos.y;
    } else if (g.warping) {
      // between levels: the street under us may already be gone, so hang in place until the warp lands
      this.vel.set(0, 0, 0);
      this.carry.set(0, 0, 0);
    } else if (this.st !== 'zip' || this.zip) {
      const windK = this.grounded ? 0.25 : 1;
      const dx = (this.vel.x + this.wind.x * windK) * dt + this.carry.x, dz = (this.vel.z + this.wind.z * windK) * dt + this.carry.z;
      // on the ground the controller's snap holds us down; pressing harder than this only eats
      // forward speed on stairs (the narrow wells' flights are 37 degrees)
      const dy = (this.grounded && this.vel.y <= 0 ? Math.max(this.vel.y, -0.5) : this.vel.y) * dt + this.carry.y;
      const cx = this.carry.x, cz = this.carry.z;
      this.carry.set(0, 0, 0);
      const gr = g.phys.move(this.cap, dx, dy, dz, _o);
      this.pos.x += _o.x; this.pos.y += _o.y; this.pos.z += _o.z;
      // what the ride meant to carry us and the controller refused: owed next frame
      const cl2 = cx * cx + cz * cz;
      if (cl2 > 1e-8) { const k = clamp(((dx - _o.x) * cx + (dz - _o.z) * cz) / cl2, 0, 1); this.carryDebt.set(cx * k, 0, cz * k); } else this.carryDebt.set(0, 0, 0);
      if (this.vel.y > 0 && _o.y < dy * 0.5 - 1e-4) this.vel.y = 0; // head bump
      this.wasGrounded = this.grounded;
      this.grounded = gr && this.vel.y <= 0.5;
      // blocked horizontally: bleed the velocity that did not happen
      if (dt > 0) {
        const want = Math.hypot(dx, dz), got = Math.hypot(_o.x, _o.z, Math.max(0, _o.y)); // a climb is not a wall
        if (want > 1e-5 && got < want * 0.5 && this.st !== 'dodge') { const k = clamp(got / want + 0.3, 0, 1); this.vel.x *= k; this.vel.z *= k; if (this.zip) this.zip.stuck += dt; }
      }
      if (this.grounded) {
        if (!this.wasGrounded) this.onLand();
        if (this.vel.y < 0) this.vel.y = -2;
        this.coyote = 0.12; this.airJumps = 1; this.airT = 0;
      } else {
        this.coyote -= dt; this.airT += dt;
        if (this.wasGrounded) this.fallStart = this.pos.y;
      }
    }
    // the void below the cube
    if (this.pos.y < floorY(1) - 40) g.fellOut();

    // rooftop running counts toward traversal quests
    if (this.grounded && wl > 0.5 && this.pos.y > floorY(g.level) + 9) { this.roofT += dt * Math.hypot(this.vel.x, this.vel.z); if (this.roofT > 10) { g.rpg.dispatch({ type: 'traversed', kind: 'rooftop', amount: this.roofT }); this.roofT = 0; } }

    // grapple target scan (for the reticle and the next press)
    this.grappleScan -= dt;
    if (this.grappleScan <= 0) { this.grappleScan = 0.12; this.grappleTarget = g.rpg.state.abilities.grapple && this.st !== 'zip' && this.st !== 'busy' && this.st !== 'dead' ? this.findGrapple() : null; }

    // ---- animation
    this.turn = damp(this.turn, angDiff(prevFacing, this.facing) / Math.max(dt, 1e-4), 10, dt);
    const sp = Math.hypot(this.vel.x, this.vel.z);
    const f = this.forward;
    const fwd = this.vel.x * f.x + this.vel.z * f.z;
    const side = this.vel.x * f.z - this.vel.z * f.x;
    let mode: BaseMode = this.grounded || this.coyote > 0.04 ? 'ground' : 'air';
    if (this.st === 'glide') mode = 'glide';
    else if (this.st === 'dive') mode = 'dive';
    else if (this.st === 'zip') mode = 'zip';
    else if (this.st === 'dead') mode = 'dead';
    else if (!this.grounded && this.vel.y < -26 && this.st === 'move') mode = 'dive';
    if (this.mount) mode = this.mount.pose === 'sit' ? 'sit' : this.mount.pose === 'float' ? 'air' : 'ground';
    const rg = this.rig.group;
    rg.position.copy(this.pos);
    rg.rotation.y = this.facing;
    this.anim.update(dt, {
      speed: this.st === 'attack' || this.st === 'dodge' || this.st === 'stun' ? 0 : sp, fwd, side, vy: this.vel.y, mode, stance: this.st === 'glide' ? 'unarmed' : this.stance(),
      turn: this.turn, pitch: this.drawn === 'ranged' ? cam.pitch : 0, vx: this.vel.x, vz: this.vel.z, facing: this.facing, wind: 0.2 + this.wind.length() * 0.2,
    });
    // weapon visibility
    const m = this.melee;
    const inHand = this.drawn === 'ranged' ? g.rpg.state.ranged : m;
    for (const [id, w] of this.weapons) w.group.visible = id === inHand && this.st !== 'glide';
    this.umbrella.visible = this.st === 'glide';
    this.rig.mesh.visible = this.bodyVisible;
    for (const w of this.weapons.values()) if (!this.bodyVisible) w.group.visible = false;
    rg.updateMatrixWorld(true);
    // blade trail
    const wm = this.weapons.get(m);
    if (wm && this.trailOn && this.drawn === 'melee') {
      this.rig.handR.updateWorldMatrix(true, false);
      const mw = this.rig.handR.matrixWorld;
      _p.set(0, 0, wm.base).applyMatrix4(mw);
      _d.set(0, 0, wm.len).applyMatrix4(mw);
      this.trail.feed(_p, _d);
    } else if (this.trail.active) this.trail.end();
    // weapon glow lights the Courier and the wet stone
    if (wm && wm.group.visible) { _p.set(0, 0, wm.len * 0.6).applyMatrix4(this.rig.handR.matrixWorld); g.fx.hold(_p, WEAPON_COLOR[m], 3.2, 0.55); }
    // footsteps
    if (mode === 'ground' && sp > 1.5 && this.st === 'move') {
      const ph = Math.floor(this.anim.phase / Math.PI);
      if (ph !== this.lastPhase) { this.lastPhase = ph; g.fx.step(this.pos, sp > 8 ? 1.5 : 1); g.sfx('step', this.pos, sp > 8 ? 0.5 : 0.32); }
    }
    this.speedLines = damp(this.speedLines, this.st === 'dive' ? 1 : this.st === 'zip' ? 0.7 : this.sprinting && sp > 8 ? 0.16 : this.vel.y < -26 ? 0.6 : 0, 6, dt);
    // rope
    if (this.rope) {
      this.rig.handL.updateWorldMatrix(true, false);
      _p.setFromMatrixPosition(this.rig.handL.matrixWorld);
      if (this.zip) {
        const k = clamp(this.zip.t / 0.12, 0, 1);
        _d.set(this.zip.x, this.zip.y, this.zip.z).sub(_p).multiplyScalar(k).add(_p);
        this.rope.set(_p, _d);
        this.rope.sag = (1 - k) * 0.8;
      }
    }
  }
  private trailOn = false;

  // ---------------------------------------------------------------- states
  private steer(dt: number, wish: THREE.Vector3, wl: number, speed: number, accel: number) {
    const tx = wish.x * speed * wl, tz = wish.z * speed * wl;
    const k = 1 - Math.exp(-accel * dt);
    this.vel.x += (tx - this.vel.x) * k;
    this.vel.z += (tz - this.vel.z) * k;
  }
  private faceDir(dt: number, x: number, z: number, rate: number) {
    const want = Math.atan2(x, z);
    const d = angDiff(this.facing, want);
    this.facing += d * (1 - Math.exp(-rate * dt));
  }

  private tickMove(dt: number, wish: THREE.Vector3, wl: number) {
    const g = this.game, inp = g.input;
    const ranged = this.drawn === 'ranged';
    // sprint latches after a dodge is held, or with the stick pinned; drops when you slow down
    if (wl < 0.6 || ranged) this.sprinting = false;
    const speed = ranged ? (g.cam.adsTarget > 0.5 ? 3.2 : 5.2) : this.sprinting ? SPRINT : wl < 0.45 ? WALK / Math.max(wl, 0.2) : RUN;
    if (this.grounded) {
      this.steer(dt, wish, wl, speed, wl > 0.01 ? 13 : 16);
      this.vel.y = -2;
    } else {
      this.steer(dt, wish, wl, Math.max(speed, Math.min(Math.hypot(this.vel.x, this.vel.z), 14)), wl > 0.01 ? 3.2 : 0.4);
      this.vel.y -= (this.vel.y > 0 ? GRAV_UP : GRAV_DOWN) * dt;
      // short hop when jump is released early
      if (this.vel.y > 4 && !inp.isHeld('jump') && this.airT < 0.35 && this.jumpCut) { this.vel.y *= 0.55; this.jumpCut = false; }
      this.vel.y = Math.max(this.vel.y, -62);
    }
    if (ranged) this.facing = g.cam.yaw + Math.PI;
    else if (wl > 0.05) this.faceDir(dt, wish.x, wish.z, this.grounded ? 14 : 8);

    // ---- actions
    if (inp.consume('jump')) {
      if (this.grounded || this.coyote > 0) {
        this.vel.y = 10.6; this.grounded = false; this.coyote = 0; this.jumpCut = true; this.fallStart = this.pos.y; this.jumps++;
        g.fx.step(this.pos, 1.6); g.sfx('jump', this.pos, 0.5);
      } else if (this.airJumps > 0) {
        this.airJumps--; this.vel.y = 9.8; this.jumpCut = false; this.jumps++;
        if (wl > 0.1) { this.vel.x = wish.x * Math.max(RUN, Math.hypot(this.vel.x, this.vel.z)); this.vel.z = wish.z * Math.max(RUN, Math.hypot(this.vel.x, this.vel.z)); }
        this.anim.play(C.FLIP, { restart: true, fadeIn: 0.04, fadeOut: 0.12 });
        g.fx.one(3, this.pos.x, this.pos.y + 0.1, this.pos.z, 0, 0, 0, 0.3, 0.2, 1.1, 0x9fd8ff, 2, 0, 0, 0.1);
        g.fx.puff(this.pos, 0x9fb4d8, 4, 0.7);
        g.sfx('jump2', this.pos, 0.5);
      }
    }
    // umbrella: hold jump while falling
    if (!this.grounded && g.rpg.state.abilities.glide && !this.glideBlocked && inp.heldFor('jump') > 0.2 && this.vel.y < 1.5 && this.airT > 0.25 && this.stamina > 5) return this.startGlide();
    if (inp.consume('dodge')) {
      if (!this.grounded && this.heightAbove() > 9) return this.startDive();
      if (this.stamina >= 18) return this.startDodge(wish, wl);
    }
    if (inp.consume('grapple') && this.grappleTarget && this.grappleCd <= 0) return this.startZip(this.grappleTarget);
    if (!ranged) {
      if (inp.consume('attack', 0.2) || (inp.isHeld('attack') && inp.heldFor('attack') > 0.25)) {
        if (!this.grounded && this.heightAbove() > 2.6) return this.startPlunge();
        return this.startAttack(wish, wl, false);
      }
      if (inp.consume('heavy', 0.2) && this.skillCd <= 0 && this.grounded) return this.startAttack(wish, wl, true);
    }
  }
  private jumpCut = false;
  /** jumps made so far (the unstuck facility's no-progress watch sees a dead jump by it) */
  jumps = 0;

  private heightAbove(): number {
    const h = this.game.phys.cast(this.pos.x, this.pos.y + 0.5, this.pos.z, 0, -1, 0, 80);
    return h ? h.t - 0.5 : 80;
  }

  private startDodge(wish: THREE.Vector3, wl: number) {
    const g = this.game;
    this.st = 'dodge'; this.stT = 0;
    this.stamina -= 18;
    this.endAttack();
    if (wl > 0.1) this.dodgeDir.copy(wish);
    else this.dodgeDir.set(-Math.sin(this.facing), 0, -Math.cos(this.facing));
    if (wl > 0.1) this.facing = Math.atan2(wish.x, wish.z);
    this.iframes = 0.34;
    this.anim.play(C.DODGE, { restart: true, fadeIn: 0.04, fadeOut: 0.14 });
    g.fx.puff(this.pos, 0x9fb4d8, 5, 0.9);
    g.sfx('dodge', this.pos, 0.6);
  }
  private tickDodge(dt: number, wish: THREE.Vector3, wl: number) {
    const t = this.stT / 0.4;
    const sp = 16.5 * (1 - t * t * 0.7);
    this.vel.x = this.dodgeDir.x * sp; this.vel.z = this.dodgeDir.z * sp;
    if (this.grounded) this.vel.y = -2; else this.vel.y -= GRAV_DOWN * 0.5 * dt;
    if (Math.random() < dt * 40) this.game.fx.one(1, this.pos.x, this.pos.y + 0.4 + Math.random() * 1.0, this.pos.z, 0, 0.3, 0, 0.3, 0.12, 0.02, 0x8fd8ff, 1.5);
    if (this.stT >= 0.4) {
      this.st = 'move';
      this.sprinting = (this.game.input.isHeld('dodge') || wl > 0.9) && wl > 0.5;
      void wish;
    }
  }

  // ---- melee
  private pickTarget(wish: THREE.Vector3, wl: number, range: number): Target | null {
    const g = this.game;
    // prefer what the stick points at, else what the Courier faces, biased by the camera
    const dx = wl > 0.2 ? wish.x : Math.sin(this.facing) * 0.6 - Math.sin(g.cam.yaw) * 0.4;
    const dz = wl > 0.2 ? wish.z : Math.cos(this.facing) * 0.6 - Math.cos(g.cam.yaw) * 0.4;
    const dl = Math.hypot(dx, dz) || 1;
    let best: Target | null = null, bs = 1e9;
    for (const e of g.targets) {
      if (!e.alive || e.untargetable) continue;
      const ex = e.pos.x - this.pos.x, ez = e.pos.z - this.pos.z, ey = e.pos.y - this.pos.y;
      const d = Math.hypot(ex, ez) - e.radius;
      if (d > range || Math.abs(ey) > 3.5) continue;
      const dot = (ex * dx + ez * dz) / ((Math.hypot(ex, ez) || 1) * dl);
      if (dot < (d < 2 ? -0.4 : 0.2)) continue;
      const s = d - dot * 3.5;
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }

  private startAttack(wish: THREE.Vector3, wl: number, skill: boolean) {
    const g = this.game;
    const moves = this.moves();
    const move = skill ? SKILL[this.melee] ?? SKILL.jian : moves[this.combo % moves.length];
    const target = this.pickTarget(wish, wl, skill ? 9 : 6.5);
    if (target) this.facing = Math.atan2(target.pos.x - this.pos.x, target.pos.z - this.pos.z);
    else if (wl > 0.2) this.facing = Math.atan2(wish.x, wish.z);
    this.st = 'attack'; this.stT = 0; this.sprinting = false;
    let lungeV = move.lunge / 0.15;
    if (target) {
      const d = Math.hypot(target.pos.x - this.pos.x, target.pos.z - this.pos.z) - target.radius - move.reach * 0.55;
      lungeV = clamp(d / 0.15, -3, 24);
    }
    if (skill && this.melee === 'jian') lungeV = 34; // flying thrust
    this.atk = { move, hitOpen: false, free: false, hit: new Set(), target, lungeT: 0, lungeV, skill, hooked: null };
    this.anim.play(move.clip, { restart: true, fadeIn: 0.045, fadeOut: 0.18, speed: skill ? 1 : 1.08 });
    if (skill) {
      this.skillCd = this.skillMax;
      if (this.melee === 'jian') { this.iframes = Math.max(this.iframes, 0.3); g.fx.puff(this.pos, 0x4ff0ff, 6, 1.0); }
    } else { this.combo++; }
    this.comboT = 1.1;
    this.trail.setColor(WEAPON_COLOR[this.melee]);
  }
  private endAttack() {
    this.atk = null;
    this.trailOn = false;
  }
  private onAnim(name: string) {
    const g = this.game, a = this.atk;
    if (name === 'step') { g.fx.step(this.pos, 1.3); return; }
    if (name === 'gulp') { g.sfx('gulp', this.pos, 0.6); return; }
    if (name === 'slam') {
      const f = this.forward;
      const p = { x: this.pos.x + f.x * 1.2, y: this.pos.y, z: this.pos.z + f.z * 1.2 };
      g.fx.slam(p, a?.move.heavy ? 3.2 : 2.2, WEAPON_COLOR[this.melee]);
      g.cam.shake(0.35);
      g.sfx('slam', this.pos, 0.9);
      return;
    }
    if (!a) return;
    if (name === 'whoosh') { this.trailOn = true; g.sfx(a.move.heavy ? 'swingHeavy' : 'swing', this.pos, 0.7); }
    else if (name === 'hit') { a.hitOpen = true; a.hit.clear(); }
    else if (name === 'hitEnd') { a.hitOpen = false; this.trailOn = false; }
    else if (name === 'free') a.free = true;
    else if (name === 'hook') this.doHook();
    else if (name === 'throw') this.doThrow();
  }
  private tickAttack(dt: number, wish: THREE.Vector3, wl: number) {
    const g = this.game, inp = g.input, a = this.atk;
    if (!a) { this.st = 'move'; return; }
    // lunge toward the target in the first beat
    a.lungeT += dt;
    const f = this.forward;
    const thrust = a.skill && this.melee === 'jian';
    const lungeDur = thrust ? 0.2 : 0.16;
    const t0 = thrust ? 0.02 : 0.03;
    if (a.lungeT > t0 && a.lungeT < t0 + lungeDur) {
      this.vel.x = f.x * a.lungeV; this.vel.z = f.z * a.lungeV;
      if (thrust && Math.random() < dt * 90) g.fx.one(0, this.pos.x, this.pos.y + 1.2, this.pos.z, -f.x * 6, 0, -f.z * 6, 0.25, 0.04, 0.04, 0x4ff0ff, 4, 0, 2);
    } else { this.vel.x = damp(this.vel.x, 0, 16, dt); this.vel.z = damp(this.vel.z, 0, 16, dt); }
    if (this.grounded) this.vel.y = -2; else this.vel.y -= GRAV_DOWN * dt;
    // keep facing a living target during the windup
    if (a.target && a.target.alive && !a.hitOpen && a.lungeT < 0.12) this.faceDir(dt, a.target.pos.x - this.pos.x, a.target.pos.z - this.pos.z, 20);
    if (a.hitOpen) this.sweep(a.move, a.hit, thrust ? 1.2 : 0);
    // cancels
    if (inp.consume('dodge') && this.stamina >= 18 && a.lungeT > 0.1) { this.anim.stop(0.08); return this.startDodge(wish, wl); }
    if (a.free) {
      if (inp.consume('heavy', 0.3) && this.skillCd <= 0) return this.startAttack(wish, wl, true);
      if (inp.consume('attack', 0.35) || inp.isHeld('attack')) return this.startAttack(wish, wl, false);
      if (inp.consume('jump')) { this.anim.stop(0.08); this.endAttack(); this.st = 'move'; this.vel.y = 10.6; this.grounded = false; this.coyote = 0; return; }
      if (wl > 0.4 && a.lungeT > (a.move.clip.commit ?? 0.2) + 0.06) { this.anim.stop(0.16); this.endAttack(); this.st = 'move'; return; }
    }
    if (!this.anim.playing) { this.endAttack(); this.st = 'move'; }
  }
  /** damage everything inside the move's arc once */
  private sweep(move: Move, done: Set<Target>, extraReach = 0) {
    const g = this.game;
    const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
    for (const e of g.targets) {
      if (!e.alive || done.has(e)) continue;
      const ex = e.pos.x - this.pos.x, ez = e.pos.z - this.pos.z;
      const d = Math.hypot(ex, ez);
      if (d - e.radius > move.reach + extraReach) continue;
      if (e.pos.y - this.pos.y > 2.4 || this.pos.y - (e.pos.y + e.height) > 1.2) continue;
      if (d > 0.6 && (ex * fx + ez * fz) / d < move.arc) continue;
      done.add(e);
      g.playerStrike(e, this.melee, move);
    }
  }
  /** guandao hook: catch the first foe in front and reel them onto the blade */
  private doHook() {
    const a = this.atk; if (!a) return;
    const g = this.game;
    const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
    let best: Target | null = null, bd = 1e9;
    for (const e of g.targets) {
      if (!e.alive) continue;
      const ex = e.pos.x - this.pos.x, ez = e.pos.z - this.pos.z, d = Math.hypot(ex, ez);
      if (d - e.radius > a.move.reach || Math.abs(e.pos.y - this.pos.y) > 2.5 || (ex * fx + ez * fz) / (d || 1) < a.move.arc) continue;
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) return;
    g.playerStrike(best, this.melee, { ...a.move, mul: 0.6, knock: 0 });
    if (best.alive && best.grab?.(this.pos, 0.38)) a.hooked = best;
  }
  /** ...and hurl them over the Courier's shoulder: off the rail if there is one */
  private doThrow() {
    const a = this.atk; if (!a || !a.hooked) return;
    const g = this.game, e = a.hooked;
    a.hooked = null;
    if (!e.alive) return;
    // throw toward the nearest drop (a well or the level edge) if one is close, else where the camera looks
    const dir = g.throwDir(this.pos, g.cam.yaw);
    e.launch?.(dir.x * 15, 9.5, dir.z * 15, true);
    g.playerStrike(e, this.melee, { ...a.move, mul: 1.6, knock: 0 });
    g.cam.shake(0.5);
    g.freeze(0.1);
    g.sfx('throw', this.pos, 1);
  }

  private startPlunge() {
    this.st = 'plunge'; this.stT = 0;
    this.vel.x *= 0.3; this.vel.z *= 0.3; this.vel.y = 4;
    this.anim.play(C.JIAN_PLUNGE, { restart: true, fadeIn: 0.06 });
    this.trail.setColor(WEAPON_COLOR[this.melee]);
    this.game.sfx('swingHeavy', this.pos, 0.8);
  }
  private tickPlunge(dt: number) {
    this.vel.y -= (this.stT < 0.14 ? 20 : 150) * dt;
    this.vel.y = Math.max(this.vel.y, -48);
    this.trailOn = this.stT > 0.12;
    if (this.grounded && this.stT > 0.05) {
      const g = this.game;
      this.trailOn = false;
      this.anim.play(C.JIAN_PLUNGE_LAND, { restart: true, fadeIn: 0.02, fadeOut: 0.2 });
      const done = new Set<Target>();
      this.sweep(PLUNGE, done);
      g.fx.slam(this.pos, 3.6, WEAPON_COLOR[this.melee]);
      g.cam.shake(0.6); g.cam.roll = 0.3;
      g.sfx('slam', this.pos, 1);
      this.atk = { move: PLUNGE, hitOpen: false, free: false, hit: done, target: null, lungeT: 0, lungeV: 0, skill: false, hooked: null };
      this.st = 'attack'; this.stT = 0; this.vel.set(0, -2, 0);
    }
  }

  // ---- grapple
  private findGrapple(): { x: number; y: number; z: number; enemy?: Target } | null {
    const g = this.game, cam = g.cam;
    const cp = cam.cam.position, fw = cam.fwd;
    const ex = this.pos.x, ey = this.pos.y + 1.5, ez = this.pos.z;
    const R = 42 + g.rpg.charmValue('grapple');
    let cands: { a: { x: number; y: number; z: number; enemy?: Target }; s: number; d: number }[] = [];
    const consider = (a: { x: number; y: number; z: number; enemy?: Target }, bias: number) => {
      const dx = a.x - ex, dy = a.y - ey, dz = a.z - ez;
      const d = Math.hypot(dx, dy, dz);
      if (d < 5 || d > R) return;
      const cx = a.x - cp.x, cyy = a.y - cp.y, cz = a.z - cp.z;
      const cl = Math.hypot(cx, cyy, cz);
      const dot = (cx * fw.x + cyy * fw.y + cz * fw.z) / cl;
      if (dot < 0.9) return;
      // favour anchors near the crosshair, a little above, and not too close
      const s = (1 - dot) * 60 + d * 0.012 + bias - Math.min(dy, 12) * 0.01;
      cands.push({ a, s, d });
    };
    for (const a of g.anchors) consider(a, 0);
    for (const e of g.targets) if (e.alive && !e.untargetable) consider({ x: e.pos.x, y: e.pos.y + e.height * 0.6, z: e.pos.z, enemy: e }, -0.3);
    if (!cands.length) return null;
    cands.sort((p, q) => p.s - q.s);
    for (let i = 0; i < Math.min(4, cands.length); i++) {
      const c = cands[i];
      const dx = c.a.x - ex, dy = c.a.y - ey, dz = c.a.z - ez;
      const hit = g.phys.cast(ex, ey, ez, dx / c.d, dy / c.d, dz / c.d, c.d - 0.7);
      if (!hit) return c.a;
    }
    return null;
  }
  private startZip(t: { x: number; y: number; z: number; enemy?: Target }) {
    const g = this.game;
    // light foes are yanked to the Courier; everything else pulls the Courier in
    if (t.enemy && t.enemy.grab && !t.enemy.spec.elite && !t.enemy.spec.boss) {
      this.facing = Math.atan2(t.x - this.pos.x, t.z - this.pos.z);
      this.anim.play(C.GRAPPLE_FIRE, { restart: true });
      const f = this.forward;
      const rope = g.fx.beam(0x2dffa8, 0.035, 'tracer');
      this.rig.handL.updateWorldMatrix(true, false);
      rope.set(_p.setFromMatrixPosition(this.rig.handL.matrixWorld).clone(), new THREE.Vector3(t.x, t.y, t.z));
      rope.autoRemove = true; rope.life = rope.max = 0.35;
      t.enemy.yank?.(this.pos.x + f.x * 1.7, this.pos.y, this.pos.z + f.z * 1.7);
      g.rpg.dispatch({ type: 'traversed', kind: 'grapple', amount: 1 });
      g.sfx('grapple', this.pos, 0.9);
      g.cam.shake(0.15);
      this.grappleCd = 1.2;
      return;
    }
    this.st = 'zip'; this.stT = 0;
    this.endAttack();
    this.zip = { x: t.x, y: t.y, z: t.z, t: 0, speed: 14, stuck: 0, enemy: t.enemy };
    this.facing = Math.atan2(t.x - this.pos.x, t.z - this.pos.z);
    this.anim.play(C.GRAPPLE_FIRE, { restart: true });
    this.rope = g.fx.beam(0x2dffa8, 0.035, 'rope');
    g.sfx('grapple', this.pos, 0.9);
    g.fx.clang(new THREE.Vector3(t.x, t.y, t.z), new THREE.Vector3(0, 1, 0), 0x2dffa8);
    this.grounded = false;
  }
  private endZip() {
    if (this.rope) { this.game.fx.removeBeam(this.rope); this.rope = null; }
    this.zip = null;
  }
  private tickZip(dt: number) {
    const g = this.game, z = this.zip;
    if (!z) { this.st = 'move'; return; }
    z.t += dt;
    if (z.enemy && z.enemy.alive) { z.x = z.enemy.pos.x; z.y = z.enemy.pos.y + z.enemy.height * 0.6; z.z = z.enemy.pos.z; }
    const dx = z.x - this.pos.x, dy = z.y - (this.pos.y + 1.3), dz = z.z - this.pos.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    if (z.t < 0.12) { this.vel.multiplyScalar(Math.exp(-6 * dt)); this.vel.y -= 6 * dt; return; }
    z.speed = Math.min(40, z.speed + 95 * dt);
    this.vel.set((dx / d) * z.speed, (dy / d) * z.speed, (dz / d) * z.speed);
    this.faceDir(dt, dx, dz, 12);
    const release = (boost: number) => {
      const h = Math.hypot(dx, dz) || 1;
      const hs = Math.min(z.speed, 13) * boost;
      this.vel.set((dx / h) * hs, Math.max(9.5, (dy / d) * z.speed * 0.45) + (boost > 1 ? 3 : 0), (dz / h) * hs);
      this.endZip();
      this.st = 'move'; this.airJumps = 1; this.airT = 0.3; this.jumpCut = false; this.grappleCd = 0.25;
      this.fallStart = this.pos.y;
      g.rpg.dispatch({ type: 'traversed', kind: 'grapple', amount: 1 });
      g.sfx('zipEnd', this.pos, 0.6);
    };
    // arriving at a foe: flying kick
    if (z.enemy && d < 2.4) {
      if (z.enemy.alive) g.playerStrike(z.enemy, 'grapple', { clip: C.JIAN_1, mul: 1.5, reach: 3, arc: -1, knock: 9, lift: 3, lunge: 0, stop: 0.1, shake: 0.45, heavy: true, stagger: 1.5 });
      this.vel.set(-dx / d * 3, 8.5, -dz / d * 3);
      this.endZip(); this.st = 'move'; this.airJumps = 1; this.airT = 0.3; this.grappleCd = 0.3;
      g.rpg.dispatch({ type: 'traversed', kind: 'grapple', amount: 1 });
      return;
    }
    if (d < 2.0 || z.t > 3.5 || z.stuck > 0.22) return release(1);
    if (g.input.consume('jump') && z.t > 0.2) return release(1.35);
  }

  // ---- umbrella
  private startGlide() {
    this.st = 'glide'; this.stT = 0;
    this.game.input.consume('jump', 1); // the press that opened it must not fold it
    this.endAttack();
    this.vel.y = Math.max(this.vel.y, -6);
    this.game.sfx('umbrella', this.pos, 0.8);
    this.game.fx.puff(this.center, 0xd8e4ff, 5, 1.2);
  }
  private tickGlide(dt: number, wish: THREE.Vector3, wl: number) {
    const g = this.game, inp = g.input;
    // steer toward the stick, or drift where the camera looks
    const tx = wl > 0.1 ? wish.x : -Math.sin(g.cam.yaw), tz = wl > 0.1 ? wish.z : -Math.cos(g.cam.yaw);
    this.faceDir(dt, tx, tz, 2.6);
    const f = this.forward;
    const sp = 11.5 + g.rpg.charmValue('glide');
    const k = 1 - Math.exp(-2.4 * dt);
    this.vel.x += (f.x * sp - this.vel.x) * k;
    this.vel.z += (f.z * sp - this.vel.z) * k;
    // updrafts over the wells' steam vents lift the umbrella
    const lift = g.updraft(this.pos);
    this.vel.y = damp(this.vel.y, lift > 0 ? lift : -2.6, lift > 0 ? 2 : 5, dt);
    this.stamina -= dt * 2.5;
    const moved = Math.hypot(this.vel.x, this.vel.z) * dt;
    this.glideDist += moved;
    if (this.glideDist > 10) { g.rpg.dispatch({ type: 'traversed', kind: 'glide', amount: this.glideDist }); this.glideDist = 0; }
    if (Math.random() < dt * 14) g.fx.one(1, this.pos.x + (Math.random() - 0.5) * 2.2, this.pos.y + 2.5, this.pos.z + (Math.random() - 0.5) * 2.2, 0, -1, 0, 0.5, 0.03, 0.0, 0xcfe0ff, 1.2);
    if (this.grounded) { this.st = 'move'; return; }
    // the umbrella stays open on its own (a thumb has a camera to mind): another tap of jump folds it
    if ((this.stT > 0.25 && inp.consume('jump')) || this.glideBlocked || this.stamina <= 0) { this.st = 'move'; this.airT = 0; g.sfx('umbrellaClose', this.pos, 0.5); return; }
    if (inp.consume('dodge') && this.heightAbove() > 9) return this.startDive();
    if (inp.consume('grapple') && this.grappleTarget && this.grappleCd <= 0) return this.startZip(this.grappleTarget);
    if (inp.consume('attack') && this.drawn === 'melee' && this.heightAbove() > 2.6) return this.startPlunge();
  }

  // ---- dive
  private startDive() {
    this.st = 'dive'; this.stT = 0;
    this.endAttack();
    this.fallStart = Math.max(this.fallStart, this.pos.y);
    this.vel.y = Math.min(this.vel.y, -6);
    this.game.sfx('dive', this.pos, 0.9);
  }
  private tickDive(dt: number, wish: THREE.Vector3, wl: number) {
    const g = this.game, inp = g.input;
    this.vel.y = Math.max(-58, this.vel.y - 46 * dt);
    this.steer(dt, wish, wl, 13, 2.2);
    if (wl > 0.1) this.faceDir(dt, wish.x, wish.z, 4);
    this.diveDist += -this.vel.y * dt;
    if (this.grounded) { this.st = 'move'; return; }
    if (g.rpg.state.abilities.glide && !this.glideBlocked && inp.consume('jump')) {
      // snap the umbrella open: the classic pull-out
      this.flushDive();
      this.vel.y *= 0.35;
      g.cam.punch(-6);
      return this.startGlide();
    }
    if (inp.consume('grapple') && this.grappleTarget && this.grappleCd <= 0) { this.flushDive(); return this.startZip(this.grappleTarget); }
    if (inp.consume('attack') && this.drawn === 'melee') { this.flushDive(); return this.startPlunge(); }
  }
  private flushDive() {
    if (this.diveDist > 8) this.game.rpg.dispatch({ type: 'traversed', kind: 'freefall', amount: this.diveDist });
    this.diveDist = 0;
  }

  private onLand() {
    const g = this.game;
    const fell = this.fallStart - this.pos.y;
    const vy = this.vel.y;
    this.flushDive();
    if (fell > 10 && this.st === 'move' && !this.sprintingFall) g.rpg.dispatch({ type: 'traversed', kind: 'freefall', amount: fell });
    if (this.st === 'plunge' || this.st === 'dead') return;
    if (vy < -24 || this.st === 'dive') {
      // the Courier never takes fall damage: a hard landing is a hero landing
      this.anim.play(C.LAND_HARD, { restart: true, fadeIn: 0.03, fadeOut: 0.22 });
      g.fx.slam(this.pos, clamp(-vy * 0.09, 2, 5));
      g.cam.shake(clamp(-vy * 0.014, 0.3, 0.8)); g.cam.roll = 0.3; g.cam.punch(5);
      g.sfx('slam', this.pos, 1);
      // a dive that lands among enemies scatters them
      if (this.st === 'dive' || vy < -34) { const done = new Set<Target>(); this.sweep({ ...PLUNGE, mul: 1.6, reach: 4.2 }, done); }
      this.st = 'stun'; this.stT = 0; this.stunDur = 0.42; this.vel.set(0, -2, 0);
    } else if (vy < -9) {
      this.anim.play(C.LAND, { restart: true, fadeIn: 0.03, fadeOut: 0.16 });
      g.fx.step(this.pos, 2.2); g.cam.shake(0.12);
      g.sfx('land', this.pos, 0.6);
      if (this.st === 'glide') this.st = 'move';
    } else { g.fx.step(this.pos, 1.2); g.sfx('land', this.pos, 0.3); }
  }
  private sprintingFall = false;
  private stunDur = 0.3;
  private tickStun(dt: number) {
    this.vel.x = damp(this.vel.x, 0, 7, dt); this.vel.z = damp(this.vel.z, 0, 7, dt);
    if (this.grounded) this.vel.y = Math.min(this.vel.y, -2); else this.vel.y -= GRAV_DOWN * dt;
    if (this.stT >= this.stunDur) this.st = 'move';
  }

  // ---------------------------------------------------------------- damage
  /** @returns true if the hit landed */
  hurt(amount: number, from: THREE.Vector3 | null, knock = 4, heavy = false): boolean {
    const g = this.game;
    if (this.st === 'dead' || this.st === 'busy') return false;
    if (this.iframes > 0) {
      // a dodge at the last instant slows the world
      if (this.st === 'dodge' && this.stT < 0.22 && !this.perfect) { this.perfect = true; g.slowmo(0.3, 0.55); g.hud.toast('閃 · PERFECT DODGE', 0x9fe8ff); g.sfx('perfect', this.pos, 1); this.stamina = Math.min(g.rpg.stats().maxStamina, this.stamina + 30); setTimeout(() => (this.perfect = false), 900); }
      return false;
    }
    const r = g.rpg.damagePlayer(amount);
    this.onHurt?.(amount);
    g.cam.shake(heavy ? 0.6 : 0.34);
    g.hud.damageFlash(heavy ? 1 : 0.6);
    g.sfx('hurt', this.pos, 0.9);
    this.anim.flinch = 1;
    if (from) {
      const dx = this.pos.x - from.x, dz = this.pos.z - from.z, l = Math.hypot(dx, dz) || 1;
      this.anim.flinchDir = Math.sign(dx * Math.cos(this.facing) - dz * Math.sin(this.facing)) || 1;
      if (this.st !== 'zip') { this.vel.x = (dx / l) * knock; this.vel.z = (dz / l) * knock; }
      g.fx.hit(this.center.clone(), new THREE.Vector3(dx / l, 0.4, dz / l), 0xff5a36, heavy);
    }
    if (r.dead) { this.die(); return true; }
    if (heavy || this.st === 'glide') {
      this.endAttack(); this.anim.stop(0.05);
      if (this.st === 'zip') this.endZip();
      this.st = 'stun'; this.stT = 0; this.stunDur = heavy ? 0.5 : 0.25;
      if (heavy) { this.vel.y = 5; this.anim.play(C.STAGGER, { restart: true }); }
    }
    this.iframes = Math.max(this.iframes, 0.35);
    return true;
  }
  private perfect = false;
  die() {
    if (this.st === 'dead') return;
    const g = this.game;
    this.endAttack(); this.endZip(); this.anim.stop(0.05);
    this.st = 'dead'; this.stT = 0;
    g.onPlayerDied();
  }
  revive() {
    this.st = 'move'; this.iframes = 2; this.stamina = this.game.rpg.stats().maxStamina;
  }
}
