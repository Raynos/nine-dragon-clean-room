// How the Courier moves: run, jump, dodge, umbrella, dive and hook, through the real character controller.
// Ported from V1's player.ts without its drawing or fighting; what carries them is core/rides.ts. Every number is in metrics.ts. No
// renderer: the tests, the reachability bot and the game drive the same class, one fixed tick at a time.
import { pickAnchor, type Anchor, type Vec } from '../core/hook';
import { G_PLATFORM, G_PLAYER, G_WORLD, groups, type Capsule } from '../core/physics';
import type { Place } from '../core/place';
import { angDiff, clamp, damp } from '../core/rng';
import type { LoadPose } from '../hero/anim/loads';
import { BODY_C, M } from '../metrics';

/** sprint: the stick pushed past its rim (touch). Keys and pads sprint out of a dodge; so can a thumb. */
export type MoveAction = 'jump' | 'dodge' | 'grapple' | 'sprint';
/** what the hero reads of the sticks and buttons (core/input.ts, or a bot) */
export interface Controls {
  /** x right, y forward, as the camera sees it */
  move: { x: number; y: number };
  isHeld(a: MoveAction): boolean;
  heldFor(a: MoveAction): number;
  consume(a: MoveAction, buffer?: number): boolean;
}
/** where the camera looks: forward is (-sin yaw, sin pitch, -cos yaw) */
export interface Look { yaw: number; pitch: number }

/** in steam that keeps an umbrella: how hard a thumb sways it (m/s), and how hard it is drawn back (1/s) */
const KEPT = { sway: 4, pull: 1.4 } as const;
/** the moves that need his hands free, or his weight his own */
export type Handful = 'lip' | 'holds' | 'wall' | 'airdash' | 'dive' | 'hook' | 'glide';
export type MoveState = 'move' | 'dodge' | 'zip' | 'vault' | 'glide' | 'dive' | 'stun' | CityState;
/** What only the hero of the new city does (src/move/climber.ts): a dash in the air, a run on a wall, hands on a lip, up over it, on holds, in water, dead. */
export type CityState = 'airdash' | 'wallrun' | 'hang' | 'mantle' | 'climb' | 'swim' | 'dead';

const DT = M.tick;
/** the fall a hero on the ground carries: what they step off an edge with */
const STICK = -2;

export class Mover {
  /** the feet */
  readonly pos: Vec;
  readonly vel: Vec = { x: 0, y: 0, z: 0 };
  /** model yaw: forward is (sin, 0, cos) */
  facing = Math.PI;
  grounded = true;
  st: MoveState = 'move';
  sprinting = false;
  /** how his body stands under what he carries, for whoever draws him; null: he carries nothing. Who can carry says so (src/kit/carry.ts) */
  get pose(): LoadPose | null { return null; }
  stamina: number = M.staminaMax;
  dodgeCost: number = M.dodgeCost;
  /** A heavier fitting shortens the step but keeps its timing. */
  dodgeScale = 1;
  /** what he wears: so much faster up a wall, and so much of what a fall takes. 1 without it */ climbs = 1; falls = 1;
  /** has he an umbrella at all? */
  umbrella = true;
  /** stamina a second under it */
  glideCost: number = M.glideCost;
  /** the stick in the world, 0 to 1 long (the rescue watches what the player wants) */
  readonly push = { x: 0, z: 0 };
  /** jumps made so far (the no-progress watch sees a dead jump by it) */
  jumps = 0;
  /** the anchor the next tap of the hook takes */
  hook: Anchor | null = null;
  canHook?: (a: Anchor) => boolean;
  /** May he do this now? Always; somebody with full arms (src/kit/) says no to what needs his hands. */
  protected may(_what: Handful): boolean { return true; }
  /** stamina back a second, now */
  protected get breath(): number { return M.staminaRegen; }
  /** eye to anchor: how far the hook reaches now */
  get hookReach(): number { return M.grappleRange; }
  /** the anchor the hero hangs on now */
  zip: { a: Anchor; t: number; speed: number; stuck: number; spring?: boolean } | null = null;
  readonly cap: Capsule;
  /** holds that are not built into the place (foes): the same rule picks among these and the anchors */
  moreHooks: (eye: Vec) => readonly Anchor[] = () => [];

  protected driven: { x: number; z: number; y?: number } | null = null;
  protected stT = 0;
  protected airT = 0;
  protected coyote = 0;
  protected airJumps: number = M.airJumps;
  protected jumpCut = false;
  protected hookCd = 0;
  protected pendingHook: { anchor: Anchor; left: number } | null = null;
  protected dodgeX = 0; private dodgeZ = 0;
  protected vault: { land: Vec; left: number; /** he stands still there */ stands: boolean } | null = null;
  protected readonly out: Vec = { x: 0, y: 0, z: 0 };

  constructor(readonly place: Place, at: Vec, facing = Math.PI) {
    this.pos = { ...at };
    this.facing = facing;
    this.cap = place.phys.capsule(at.x, at.y + BODY_C, at.z, M.bodyHalfHeight, M.bodyRadius, G_PLAYER, G_WORLD | G_PLATFORM);
  }

  /** he is outside the world, or under it. True: how that ends is his own business, and the rescue leaves him */
  fallsOn(_kind: 'bounds' | 'fallen'): boolean { return false; }
  teleport(p: Vec, facing = this.facing): void {
    Object.assign(this.pos, { x: p.x, y: p.y, z: p.z });
    this.setVel(0, 0, 0);
    this.facing = facing;
    this.zip = this.vault = null;
    this.pendingHook = null;
    this.enter('move');
    this.sprinting = false;
    this.place.phys.teleport(this.cap, p.x, p.y + this.middle, p.z);
  }
  /** the middle of his body over his feet, as high as he is now: lying low in a slide it is less than BODY_C, and with that he would sink into the floor */
  protected get middle(): number { return this.cap.halfH + this.cap.radius; }

  /** the body his hands hold, when he hangs from it or climbs over it: a ride takes him along by it */
  get holdsOn(): number | null { return null; }
  /** a ride moves them: the place and the turn, nothing of what they were doing */
  carry(to: Vec, turned: number): void {
    Object.assign(this.pos, { x: to.x, y: to.y, z: to.z });
    this.facing += turned;
    this.place.phys.teleport(this.cap, to.x, to.y + this.middle, to.z);
  }

  /** where the rope leaves the hero */
  get eye(): Vec { return { x: this.pos.x, y: this.pos.y + M.grappleFrom, z: this.pos.z }; }
  get speed(): number { return Math.hypot(this.vel.x, this.vel.y, this.vel.z); }

  // ---------------------------------------------------------------- what a fight asks of the body
  /** for the next tick the hero goes at just this speed, whatever the stick says (a lunge, a shove, a drop) */
  drive(x: number, z: number, y?: number): void { this.driven = { x, z, y }; }
  /** the anchor the rope is on now */
  get ropeTo(): Anchor | null { return this.zip?.a ?? null; }
  /** throws the line at `a`, as a tap on a marked anchor does */
  hookTo(a: Anchor): void {
    if (this.canHook && !this.canHook(a)) return;
    this.pendingHook = null;
    // A standing throw across two guarded roofs begins with a jump in
    // place. An airborne resumption cannot buy another jump.
    const spring = !!a.rail && this.grounded && Math.abs(a.land.y - this.pos.y) < .4;
    this.zip = { a, t: 0, speed: M.zipSpeed, stuck: 0, spring };
    if (spring) this.setVel(0, M.jumpSpeed, 0);
    this.facing = Math.atan2(a.x - this.pos.x, a.z - this.pos.z);
    this.hook = null;
    this.grounded = false;
    this.sprinting = false;
    this.enter('zip');
  }
  /** the line goes slack: the hero falls on with a jump's speed at most */
  cutLine(): void {
    if (!this.zip) return;
    const v = this.vel, h = Math.hypot(v.x, v.z), k = h > M.airCarry ? M.airCarry / h : 1;
    this.setVel(v.x * k, Math.min(v.y, M.jumpSpeed), v.z * k);
    this.endHook('move');
  }
  /** something light hit them: a step lost, no more */
  stumble(): void { if (this.st === 'move' && this.grounded) this.enter('stun'); }
  /** out of the umbrella or the dive, into a plain fall */
  fold(): void { if (this.st === 'glide' || this.st === 'dive') this.enter('move'); }
  /** seconds into a dodge, or -1 */
  get dodging(): number { return this.st === 'dodge' ? this.stT : -1; }

  protected setVel(x: number, y: number, z: number) { this.vel.x = x; this.vel.y = y; this.vel.z = z; }
  protected enter(st: MoveState) { this.st = st; this.stT = 0; }

  /** One tick of M.tick seconds. The caller steps the physics world after everyone has moved. */
  tick(c: Controls, look: Look): void {
    this.stT += DT;
    this.hookCd -= DT;
    if (this.pendingHook && (this.pendingHook.left -= DT) <= 0) this.pendingHook = null;
    if (this.st !== 'dodge' && this.st !== 'glide') this.stamina = Math.min(M.staminaMax, this.stamina + DT * this.breath);

    // the stick, turned by the camera
    const sy = Math.sin(look.yaw), cy = Math.cos(look.yaw);
    let wx = -sy * c.move.y + cy * c.move.x, wz = -cy * c.move.y - sy * c.move.x;
    const l = Math.hypot(wx, wz), wl = Math.min(1, l);
    if (l > 1e-3) { wx /= l; wz /= l; }
    this.push.x = wx * wl; this.push.z = wz * wl;

    this.aimHook(look);
    this.tickState(c, look, wx, wz, wl);
    if (this.driven) {
      if (this.st === 'move' || this.st === 'stun') this.setVel(this.driven.x, this.driven.y ?? this.vel.y, this.driven.z);
      this.driven = null;
    }
    // no move, in no direction, outruns what the streaming was built for
    const sp = this.speed;
    if (sp > M.topSpeed) { const k = M.topSpeed / sp; this.setVel(this.vel.x * k, this.vel.y * k, this.vel.z * k); }
    this.integrate();
  }

  protected tickState(c: Controls, look: Look, wx: number, wz: number, wl: number): void {
    switch (this.st) {
      case 'move': this.tickMove(c, wx, wz, wl); break;
      case 'dodge': this.tickDodge(c, wl); break;
      case 'zip': this.tickZip(c); break;
      case 'vault': this.tickVault(); break;
      case 'glide': this.tickGlide(c, look, wx, wz, wl); break;
      case 'dive': this.tickDive(c, wx, wz, wl); break;
      case 'stun':
        this.vel.x = damp(this.vel.x, 0, 7, DT); this.vel.z = damp(this.vel.z, 0, 7, DT);
        if (this.grounded) this.vel.y = STICK; else this.vel.y -= M.gravityDown * DT;
        if (this.stT >= M.hardLandingTime) this.enter('move');
        break;
    }
  }

  /** no unseen edge holds him, on foot either */ protected get unheld(): boolean { return false; }
  protected integrate(): void {
    const v = this.vel, o = this.out, was = this.grounded;
    // On the ground the controller's snap holds us down, and nothing else may: any press into the floor makes
    // the controller drop whole ticks of movement, on flat boxes too (V1 pressed 0.5 m/s and lost 1 to 3% of
    // its ticks; tests/physics.test.ts).
    const dx = v.x * DT, dz = v.z * DT, dy = was && v.y <= 0 ? 0 : v.y * DT;
    const want = Math.hypot(dx, dz);
    // (over a rail at a deadly drop he goes with the rope or the umbrella, and never by a jump)
    const st = this.st, by = st === 'zip' || st === 'vault' || st === 'glide' || st === 'dive' || this.unheld ? G_WORLD | G_PLATFORM : this.place.phys.edgesFor(this.pos);
    const touch = this.place.phys.move(this.cap, dx, dy, dz, o, groups(G_PLAYER, by));
    if (was && dy === 0 && want > 1e-4 && Math.hypot(o.x, o.z) < want * 0.5) this.place.phys.stepUp(this.cap, dx / want, dz / want, o, by);
    this.pos.x += o.x; this.pos.y += o.y; this.pos.z += o.z;
    if (v.y > 0 && o.y < dy * 0.5 - 1e-4) v.y = 0; // a ceiling
    // (a dodge is too quick for the controller's own hold on the floor: down a stair he left the treads, flew on level and went over the rail at the flight's end. What holds him at a run holds him here; off anything higher he goes as before)
    const steps = was && !touch && st === 'dodge' && v.y <= 0 && this.treads && this.steps();
    this.grounded = (touch || steps) && v.y <= 0.5;
    // blocked: let go of the speed that did not happen (a climb is not a wall)
    const got = Math.hypot(o.x, o.z, Math.max(0, o.y));
    if (want > 1e-5 && got < want * 0.5 && this.st !== 'dodge') {
      const k = clamp(got / want + 0.3, 0, 1);
      v.x *= k; v.z *= k;
      if (this.zip) this.zip.stuck += DT;
    }
    if (this.grounded) {
      if (!was) this.land();
      if (v.y < 0) v.y = STICK;
      this.coyote = M.coyoteTime; this.airJumps = M.airJumps; this.airT = 0;
    } else { this.coyote -= DT; this.airT += DT; }
  }

  /** a dodge follows the treads of a stair: the hero's alone */ protected get treads(): boolean { return false; }
  private steps(): boolean {
    const r = M.bodyRadius - 0.02, { pos, vel } = this, v = Math.hypot(vel.x, vel.z) || 1, under = (on: number, max: number): number => this.place.phys.sweepBall(r, pos.x + (vel.x / v) * on, pos.y + r + 0.02, pos.z + (vel.z / v) * on, 0, -1, 0, max + 0.02) - 0.02;
    // (a tread is one of several: a little further on it goes down again. A single edge as high as a step is a ledge, and there he goes on through the air)
    const down = under(0, M.stepHeight); if (!(down < M.stepHeight)) return false;
    if (down >= M.groundSnap) { const next = under(M.bodyRadius * 2, M.stepHeight * 3); if (!(next > down + 0.1 && next < M.stepHeight * 3)) return false; }
    pos.y -= Math.max(0, down); this.place.phys.teleport(this.cap, pos.x, pos.y + this.middle, pos.z); return true;
  }

  protected land(): void {
    if (this.vel.y < -M.hardLanding || this.st === 'dive') { this.setVel(0, STICK, 0); this.enter('stun'); }
    else if (this.st === 'glide' || this.st === 'vault') this.enter('move');
    if (this.vault?.stands) this.setVel(0, this.vel.y, 0); this.vault = null;
  }

  protected steer(wx: number, wz: number, speed: number, rate: number): void {
    const k = 1 - Math.exp(-rate * DT);
    this.vel.x += (wx * speed - this.vel.x) * k;
    this.vel.z += (wz * speed - this.vel.z) * k;
  }
  protected face(x: number, z: number, rate: number): void {
    this.facing += angDiff(this.facing, Math.atan2(x, z)) * (1 - Math.exp(-rate * DT));
  }
  /** metres of air under the feet, as far as anyone asks */
  protected airUnder(): number {
    const far = M.diveHeight + 1;
    const h = this.place.phys.cast(this.pos.x, this.pos.y + 0.5, this.pos.z, 0, -1, 0, far + 0.5);
    return h ? h.t - 0.5 : far;
  }

  // ---------------------------------------------------------------- on foot and in the air
  protected tickMove(c: Controls, wx: number, wz: number, wl: number): void {
    const v = this.vel;
    if (wl < 0.6) this.sprinting = false;
    // (a dodge held down, too: pressed in the air or against the clock it gave no dodge, and the hand is still asking)
    else if (this.grounded && (c.isHeld('sprint') || c.isHeld('dodge'))) this.sprinting = true;
    const speed = this.sprinting ? M.sprintSpeed : wl < 0.45 ? M.walkSpeed / Math.max(wl, 0.2) : M.runSpeed;
    if (this.grounded) {
      this.steer(wx * wl, wz * wl, speed, wl > 0.01 ? M.groundAccel : M.groundStop);
      v.y = STICK;
    } else {
      const keep = Math.max(speed, Math.min(Math.hypot(v.x, v.z), M.airCarry));
      this.steer(wx * wl, wz * wl, keep, wl > 0.01 ? M.airSteer : M.airDrift);
      v.y -= (v.y > 0 ? M.gravityUp : M.gravityDown) * DT;
      // a short hop when jump is let go early
      if (this.jumpCut && v.y > 4 && this.airT < M.jumpCutTime && !c.isHeld('jump')) { v.y *= M.jumpCut; this.jumpCut = false; }
      v.y = Math.max(v.y, -M.freefallCap);
    }
    if (wl > 0.05) this.face(wx, wz, this.grounded ? M.turnGround : M.turnAir);

    if (c.consume('jump')) {
      if (this.grounded || this.coyote > 0) this.jump(M.jumpSpeed, true);
      else if (this.airJumps > 0) {
        this.airJumps--;
        this.jump(M.airJumpSpeed, false);
        if (wl > 0.1) { const s = Math.max(M.runSpeed, Math.hypot(v.x, v.z)); v.x = wx * s; v.z = wz * s; }
      }
    }
    // umbrella: hold jump while falling
    if (this.umbrella && this.may('glide') && !this.grounded && c.heldFor('jump') > M.glideHold && v.y < 1.5 && this.airT > M.glideAir && this.stamina > 5) return this.startGlide(c);
    if (c.consume('dodge')) {
      if (!this.grounded && this.dodgeInAir(wx, wz, wl)) return;
      if (this.stamina >= this.dodgeCost) {
        this.stamina -= this.dodgeCost;
        const back = wl <= 0.1;
        this.dodgeX = back ? -Math.sin(this.facing) : wx;
        this.dodgeZ = back ? -Math.cos(this.facing) : wz;
        if (!back) this.facing = Math.atan2(wx, wz);
        return this.enter('dodge');
      }
    }
    this.tapHook(c);
  }
  /** a dodge pressed off the ground; true when it was used up */
  protected dodgeInAir(_wx: number, _wz: number, _wl: number): boolean {
    if (this.airUnder() <= M.diveHeight) return false;
    if (this.may('dive')) this.startDive();
    return true;
  }
  protected jump(speed: number, cut: boolean): void {
    this.vel.y = speed; this.grounded = false; this.coyote = 0; this.jumpCut = cut; this.jumps++;
  }

  /** thrown up off the floor by something under it: no jump of theirs, and the fall is theirs to use */
  toss(speed: number): boolean { if (this.st !== 'move') return false; this.vel.y = speed; this.grounded = false; this.coyote = 0; this.jumpCut = false; return true; }

  protected tickDodge(c: Controls, wl: number): void {
    const t = this.stT / M.dodgeTime, sp = this.dodgeScale * M.dodgeSpeed * (1 - t * t * 0.7);
    this.vel.x = this.dodgeX * sp; this.vel.z = this.dodgeZ * sp;
    if (this.grounded) this.vel.y = STICK; else this.vel.y -= M.gravityDown * 0.5 * DT;
    if (this.stT < M.dodgeTime) return;
    // a dodge with the stick held over runs on as a sprint
    this.sprinting = wl > 0.5 && (wl > 0.9 || c.isHeld('dodge'));
    this.enter('move');
  }

  // ---------------------------------------------------------------- the hook
  protected aimHook(look: Look): void {
    if (this.st === 'zip' || this.st === 'vault' || this.st === 'stun') { this.hook = null; return; }
    const eye = this.eye, cp = Math.cos(look.pitch);
    this.hook = pickAnchor(
      { eye, heading: this.facing, reach: this.hookReach, view: { x: -Math.sin(look.yaw) * cp, y: Math.sin(look.pitch), z: -Math.cos(look.yaw) * cp } },
      [...this.place.anchors.near(eye, this.hookReach), ...this.moreHooks(eye)], (a) => (!this.canHook || this.canHook(a)) && this.lineClear(eye, a), this.hook,
    );
  }
  protected lineClear(eye: Vec, a: Vec): boolean {
    const dx = a.x - eye.x, dy = a.y - eye.y, dz = a.z - eye.z, d = Math.hypot(dx, dy, dz);
    // (short of the anchor: it hangs on something solid)
    return d <= .5 || !this.place.phys.cast(eye.x, eye.y, eye.z, dx / d, dy / d, dz / d, d - 0.5);
  }
  protected tapHook(c: Controls): boolean {
    const pressed = c.consume('grapple');
    if (this.hookCd > 0) {
      if (pressed) this.pendingHook = this.hook ? { anchor: this.hook, left: .16 } : null;
      return false;
    }
    // The throw belongs to the marked ring the player tapped, even if another ring now scores higher.
    const buffered = pressed ? null : this.pendingHook?.anchor;
    this.pendingHook = null;
    const a = pressed ? this.hook : buffered;
    if (!a) return false;
    if (buffered) {
      const eye = this.eye;
      if ((this.canHook && !this.canHook(a)) || Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) > Math.max(this.hookReach, a.reach ?? 0) || !this.lineClear(eye, a)) return false;
    }
    if (!a.take) { this.hookTo(a); return true; }
    this.hook = null;
    this.hookCd = M.grappleCooldown;
    a.take();
    return true;
  }
  protected tickZip(c: Controls): void {
    const z = this.zip!, v = this.vel, eye = this.eye;
    z.t += DT;
    if (z.t < M.grappleWindup) {
      if (z.spring) v.y -= M.gravityUp * DT;
      else { const k = Math.exp(-6 * DT); this.setVel(v.x * k, v.y * k - 6 * DT, v.z * k); }
      return;
    }
    // The rope pulls at his extended arm. Coming to a lamp he has to
    // swing the feet above the rail before the short vault onto the roof.
    const dx = z.a.x - eye.x, dz = z.a.z - eye.z;
    const dy = z.a.rail ? z.a.land.y + z.a.rail + .2 - this.pos.y : z.a.y - eye.y;
    const d = Math.hypot(dx, dy, dz);
    if (d <= M.hookArrive) return this.startVault(z.a);
    // let go early, or the rope is caught on something
    if ((c.consume('jump') && z.t > 0.2) || z.stuck > 0.22 || z.t > 2) return this.cutLine();
    z.speed = Math.min(M.topSpeed, z.speed + M.zipAccel * DT);
    // never past the anchor in one tick
    const s = Math.min(z.speed, d / DT);
    const pull = (dy / d) * s;
    this.setVel((dx / d) * s, z.spring ? Math.max(v.y - M.gravityUp * DT, pull) : pull, (dz / d) * s);
  }
  protected endHook(st: MoveState): void {
    this.zip = null;
    this.hookCd = M.grappleCooldown;
    this.airJumps = M.airJumps;
    this.airT = 0; this.jumpCut = false;
    this.enter(st);
  }
  /** from the anchor an arc over the lip, down onto the spot the anchor names */
  protected startVault(a: Anchor): void {
    const y = this.pos.y, top = Math.max(y, a.land.y + (a.clears ?? M.hookClear));
    const up = Math.sqrt(2 * M.gravityUp * (top - y));
    this.vel.y = up;
    this.vault = { land: a.land, stands: a.faces !== undefined || this.narrow(a), left: up / M.gravityUp + Math.sqrt((2 * (top - a.land.y)) / M.gravityDown) };
    this.endHook('vault'); if (a.faces !== undefined) this.facing = a.faces;
  }
  /** Hardly any floor goes on where the anchor sets him down, the way it carries him: a ledge, a beam. There he comes to stand, or the swing's speed takes him over its far edge */
  private narrow({ x, z, land }: Anchor): boolean {
    const l = Math.hypot(land.x - x, land.z - z); if (l < 0.05) return false; const { phys } = this.place;
    return [0.7, 1.4].some((m) => !phys.cast(land.x + (land.x - x) / l * m, land.y + 0.5, land.z + (land.z - z) / l * m, 0, -1, 0, 1.5));
  }
  protected tickVault(): void {
    const a = this.vault!, v = this.vel;
    a.left -= DT;
    v.y = Math.max(v.y - (v.y > 0 ? M.gravityUp : M.gravityDown) * DT, -M.freefallCap);
    // aimed again every tick: a lip that holds the body back on the way up costs nothing
    const dx = a.land.x - this.pos.x, dz = a.land.z - this.pos.z, d = Math.hypot(dx, dz);
    const s = Math.min(M.airCarry, d / Math.max(a.left, 0.1));
    v.x = d > 1e-3 ? (dx / d) * s : 0; v.z = d > 1e-3 ? (dz / d) * s : 0;
    if (a.left < -0.3) { this.vault = null; if (a.stands) this.setVel(0, v.y, 0); this.enter('move'); }
  }

  // ---------------------------------------------------------------- umbrella
  protected startGlide(c: Controls): void {
    c.consume('jump', 1); // the press that opened it must not fold it
    this.vel.y = Math.max(this.vel.y, -M.glideOpen);
    this.sprinting = false;
    this.enter('glide');
  }
  protected tickGlide(c: Controls, look: Look, wx: number, wz: number, wl: number): void {
    // toward the stick, or drifting where the camera looks
    if (wl > 0.1) this.face(wx, wz, M.glideTurn); else this.face(-Math.sin(look.yaw), -Math.cos(look.yaw), M.glideTurn);
    const air = this.place.rising(this.pos), rests = air?.keeps !== undefined && wl <= 0.1;
    // (the stick at rest: a column that holds him does so up to its top. It carries him more and more gently there: at full lift he bobs out over its rim and slides up to 2.5 m aside)
    const lift = !air ? 0 : rests ? air.lift * clamp((air.y1 - 1 - this.pos.y) / air.keeps!, 0.001, 1) : air.lift;
    if (air?.keeps !== undefined && (rests || this.pos.y < air.y1 - air.keeps)) {
      // (held: the thumb sways it, and the steam brings it back; nor does it tire anybody)
      const x = wx * wl * KEPT.sway + (air.x - this.pos.x) * KEPT.pull, z = wz * wl * KEPT.sway + (air.z - this.pos.z) * KEPT.pull, v = Math.hypot(x, z);
      this.steer(x / (v || 1), z / (v || 1), Math.min(v, M.glideSpeed), M.glideSteer); this.stamina += DT * this.glideCost;
    } else this.steer(Math.sin(this.facing), Math.cos(this.facing), M.glideSpeed, M.glideSteer);
    this.vel.y = lift > 0 ? damp(this.vel.y, lift, M.updraftSettle, DT) : damp(this.vel.y, -M.glideSink, M.glideSettle, DT);
    this.stamina -= DT * this.glideCost;
    // it stays open on its own (a thumb has a camera to mind): another tap of jump folds it
    if ((this.stT > 0.25 && c.consume('jump')) || this.stamina <= 0) { this.airT = 0; return this.enter('move'); }
    if (c.consume('dodge') && this.airUnder() > M.diveHeight) return this.startDive();
    this.tapHook(c);
  }

  // ---------------------------------------------------------------- dive
  protected startDive(): void {
    this.vel.y = Math.min(this.vel.y, -M.diveStart);
    this.sprinting = false;
    this.enter('dive');
  }
  protected tickDive(c: Controls, wx: number, wz: number, wl: number): void {
    this.vel.y -= M.diveAccel * DT; // tick() holds it to M.topSpeed
    this.steer(wx * wl, wz * wl, M.diveDrift, M.diveSteer);
    if (wl > 0.1) this.face(wx, wz, M.diveTurn);
    // the umbrella snaps open and takes most of the fall
    if (c.consume('jump')) { this.vel.y *= M.divePullout; return this.startGlide(c); }
    this.tapHook(c);
  }
}
