// Ren Tao with somebody on him (K7): on his back, a child on an arm or on each, or lying across both. And Yun, who carries
// people up the city for a living, with him on hers (M2).
//
//   const hero = new Carrier(place, at, facing, catches);   he is his plain self until he has somebody
//   hero.take(person)      up on to him: half a second on one spot. A second child on an arm makes it both arms
//   hero.giveBack()        sets them down in front of him; says where
//   hero.trade = YUN       the legs are hers
//
// The weight is in everything: he gets going late, stops late, turns wide, jumps lower, comes down on a knee, and runs out of
// breath and has to walk. No fall, blow or slip ever costs the person he carries anything: a miss costs him (M6, rule 7).
import type { Controls, Handful, Look, MoveAction } from '../actors/mover';
import type { Vec } from '../core/hook';
import type { Place } from '../core/place';
import { clamp, lerp } from '../core/rng';
import type { LoadHow, LoadPose } from '../hero/anim/loads';
import { M } from '../metrics';
import { under } from '../moves/ground';
import type { CatchGeo, Catches, HoldFace } from '../move/catches';
import { Climber } from '../move/climber';
import { N } from '../move/numbers';
import type { Tied } from './lines';
import { K } from './numbers';

/** how somebody is carried. 'arm' twice is a child on each */
export type Hold = 'back' | 'arm' | 'front';
export interface Person { id: string; kilos: number; how: Hold; /** it is a thing, flat on his back: a door, a board */ flat?: boolean }
/** whose legs they are */
export interface Trade { id: string; /** kilos on the back that weigh a full load */ bear: number; up: number; side: number; /** stamina a second on holds */ cost: number; /** from one set of holds to the next, by itself (m) */ leap: number; slow: number }
export const TAO: Trade = { id: 'tao', bear: K.bearBack, up: N.climbSpeed, side: N.climbSide, cost: N.climbCost, leap: 0, slow: K.loadSlow };
export const YUN: Trade = { id: 'yun', bear: 160, up: K.yunUp, side: K.yunSide, cost: 0, leap: K.yunLeap, slow: K.yunSlow };

export type CarryEvent =
  | { type: 'took'; who: Person } | { type: 'putDown'; who: Person; at: Vec }
  | { type: 'winded' } | { type: 'breathBack' } | { type: 'knee'; drop: number } | { type: 'leapt' } | { type: 'low' }
  /** he pressed for a move his arms cannot make: the game heard */
  | { type: 'cannot'; what: MoveAction };

const DT = M.tick;
/** going softly, and under a bed (m/s); the Slide with a child on each arm: how far at most (m), how fast (m/s), and half the straight part of him down there (m) */
const SOFT = { pace: 2.1, under: 1.5, far: 7, slides: 11, half: 0.1 } as const;
/** what each way of carrying leaves him. His sword needs a hand of its own: `sword` */
const LEAVES: Record<LoadHow, { may: readonly Handful[]; airJump: boolean; dodge: boolean; sword: boolean }> = {
  back: { may: ['lip', 'holds', 'hook', 'glide'], airJump: true, dodge: false, sword: false },
  arm: { may: [], airJump: true, dodge: true, sword: true },
  arms: { may: [], airJump: true, dodge: true, sword: false },
  front: { may: [], airJump: false, dodge: false, sword: false },
  corner: { may: [], airJump: false, dodge: false, sword: false },
};

export class Carrier extends Climber {
  trade: Trade = TAO;
  readonly people: Person[] = [];
  onCarry: ((e: CarryEvent) => void) | null = null;
  /** out of breath: he walks */
  winded = false;
  /** seconds he is still getting somebody up or down, and which */
  private busyT = 0; private busyFor = 1; private lifting = false;
  /** held where he is by whoever says so, this tick (a coffin's corner, a baby in his arms) */
  rooted = false;
  /** a corner of something heavier than anybody has on his shoulder: the coffin says how it is (coffin.ts) */
  corner: LoadPose | null = null;
  /** the line of his harness (lines.ts): when it has run out, it has him, and not his legs */
  tied: Tied | null = null;
  /** He goes softly here and runs only when told to; or he is down under something, on his toes and one hand (hush.ts) */
  soft: 'soft' | 'under' | null = null;
  /** The Slide with somebody on his arms (M6): low under a thing with no room to stand, and up on the other side */
  low: { yaw: number; far: number; t: number; secs: number } | null = null;
  private kneeT = 0;
  /** a bad leg, 0 to 1: slower, and every other step short (M2 to M3) */
  limp = 0; private limpT = 0;
  /** He goes there by himself, at so much of his run, and turns that way when he is there: null again (the pillar in M1) */
  walk: { to: Vec; pace: number; facing: number } | null = null;
  private readonly filter = new Filter();
  /** Yun, in the air between two sets of holds */
  leap: { from: Vec; to: Vec; t: number; hold: HoldFace } | null = null;

  constructor(place: Place, at: Vec, facing = Math.PI, catches?: Catches | CatchGeo) { super(place, at, facing, catches); }

  // ---------------------------------------------------------------- who he has
  get how(): LoadHow | null {
    const p = this.people;
    if (this.corner) return 'corner';
    return !p.length ? null : p[0].how === 'arm' ? (p.length > 1 ? 'arms' : 'arm') : p[0].how;
  }
  get kilos(): number { return this.people.reduce((n, p) => n + p.kilos, 0); }
  /** 0 nothing, 1 as much as he can walk under */
  get heavy(): number {
    const h = this.how;
    if (h === 'corner') return this.corner!.heavy;
    return h ? clamp(this.kilos / (h === 'back' ? this.trade.bear : h === 'front' ? K.bearFront : K.bearArms), 0, 1.1) : 0;
  }
  get busy(): boolean { return this.busyT > 0; }
  get swordFree(): boolean { const h = this.how; return !this.busy && (!h || LEAVES[h].sword); }
  /** can he take this one now? */
  room(p: Person): boolean { const h = this.how; return !this.busy && this.grounded && this.st === 'move' && (!h || (h === 'arm' && p.how === 'arm')); }
  /** Up on to him. `now`: they are there already (a mission that starts so) */
  take(p: Person, now = false): boolean {
    if (!now && !this.room(p)) return false;
    this.people.push(p); this.sprinting = false;
    if (!now) this.begin(K.liftTime, true);
    this.onCarry?.({ type: 'took', who: p });
    return true;
  }
  /** Sets them down on clear floor in front of him, or beside him, both children in one go; null: he has nobody, or no floor for them here */
  giveBack(): { who: Person; at: Vec }[] | null {
    if (!this.people.length || this.busy || !this.grounded) return null;
    const at = this.floorBeside(this.people.length);
    if (!at) return null;
    const put = this.people.map((who, i) => ({ who, at: at[i] }));
    this.people.length = 0;
    this.begin(K.letDownTime, false);
    this.winded = false;
    for (const p of put) this.onCarry?.({ type: 'putDown', ...p });
    return put;
  }
  /** something got him and not whoever he carries: never the end of him by itself */
  hurt(pts: number): void { this.vital.hp = Math.max(1, this.vital.hp - pts); }
  /** on these holds, but there: she drops down them */
  teleportHold(y: number): void { this.pos.y = y; this.setVel(0, 0, 0); this.place.phys.teleport(this.cap, this.pos.x, y + M.bodyRadius + M.bodyHalfHeight, this.pos.z); }
  /** nobody on him, at once, with no word about it: a cutscene has them */
  empty(): void { this.people.length = 0; this.busyT = 0; this.winded = false; }
  private begin(t: number, lifting: boolean): void { this.busyT = this.busyFor = t; this.lifting = lifting; }
  private floorBeside(n: number): Vec[] | null {
    const p = this.pos, phys = this.place.phys, out: Vec[] = [];
    for (const a of n > 1 ? [0.45, -0.45, 1.3, -1.3, 2.2, -2.2] : [0, 0.8, -0.8, 1.6, -1.6, Math.PI]) {
      const x = p.x + Math.sin(this.facing + a) * 0.75, z = p.z + Math.cos(this.facing + a) * 0.75;
      if (phys.sweepBall(0.25, p.x, p.y + 0.9, p.z, x - p.x, 0, z - p.z, 1) < 0.95) continue;
      const f = phys.cast(x, p.y + 0.9, z, 0, -1, 0, 1.4);
      if (f && f.ny > 0.7) { out.push({ x, y: p.y + 0.9 - f.t, z }); if (out.length === n) return out; }
    }
    return null;
  }

  /** for the drawn body: hero/anim/loads.ts */
  override get pose(): LoadPose | null {
    if (this.corner) return this.corner;
    const how = this.how, k = this.busyT / this.busyFor, bend = this.busy ? Math.sin(Math.PI * 1 - k) : 0;
    if (!how && !this.busy) return null;
    return { how: how ?? 'front', flat: this.people[0]?.flat, heavy: this.heavy * (this.busy && this.lifting ? 1 - k * 0.6 : 1), tired: this.trade.cost ? clamp((85 - this.stamina) / 85, 0, 1) : 0, brace: Math.max(bend, this.kneeT > 0 ? 0.9 : 0) };
  }

  // ---------------------------------------------------------------- what it does to him
  protected override may(what: Handful): boolean { const h = this.how; return !this.busy && !this.rooted && !this.tied && (!h || LEAVES[h].may.includes(what)); }
  protected override get climbPace(): { up: number; side: number; cost: number } {
    const t = this.trade, h = this.heavy;
    return t === TAO ? { up: t.up * (1 - K.loadClimbSlow * h), side: t.side * (1 - K.loadClimbSlow * h), cost: t.cost * (1 + K.loadClimbCost * h) } : t;
  }
  protected override get breath(): number {
    const b = super.breath;
    if (!this.heavy || this.trade !== TAO) return b;
    // on the move he gets none back; walking, a little
    const s = Math.hypot(this.vel.x, this.vel.z);
    return s > M.walkSpeed * 1.25 ? 0 : b * (1 - K.loadBreathBack * this.heavy) * (s > 0.5 ? 0.55 : 1);
  }
  protected override steer(wx: number, wz: number, speed: number, rate: number): void {
    const h = this.heavy;
    if (this.soft) speed = Math.min(speed, this.soft === 'under' ? SOFT.under : this.sprinting ? speed : SOFT.pace);
    if (this.limp) { this.limpT += DT * Math.min(1, speed / M.walkSpeed) * 1.55; speed *= (1 - K.limpSlow * this.limp) * (1 - 0.16 * this.limp * Math.max(0, Math.sin(this.limpT * Math.PI * 2))); }
    if (!h) return super.steer(wx, wz, speed, rate);
    let v = Math.min(speed, M.runSpeed * K.loadHurry) * (1 - this.trade.slow * h);
    if (this.winded) v = Math.min(v, M.walkSpeed * 0.8);
    if (this.kneeT > 0) v *= 0.12;
    super.steer(wx, wz, v, rate * (1 - (this.trade === TAO ? K.loadStart : 0.15) * h * (this.grounded ? 1 : 0.6)));
  }
  protected override face(x: number, z: number, rate: number): void { super.face(x, z, rate * (1 - (this.trade === TAO ? K.loadStart : 0.15) * this.heavy)); }
  protected override jump(speed: number, cut: boolean): void {
    const h = this.heavy;
    if (h && this.trade === TAO) this.stamina = Math.max(0, this.stamina - K.loadBreathJump * h);
    super.jump(speed * (1 - (this.trade === TAO ? K.loadJump : 0.04) * h), cut);
  }
  protected override land(): void {
    const drop = this.drop, h = this.heavy;
    super.land();
    if (!h || this.trade !== TAO || this.st !== 'move' || drop < K.loadKnee) return;
    this.kneeT = K.loadKneeTime * h * clamp(drop / 5, 0.6, 1.2);
    this.vel.x *= 0.3; this.vel.z *= 0.3;
    this.onCarry?.({ type: 'knee', drop });
  }

  private goes(f: Filter, look: Look): void {
    const w = this.walk!, x = w.to.x - this.pos.x, z = w.to.z - this.pos.z, d = Math.hypot(x, z);
    if (d < 0.2) { this.walk = null; this.facing = w.facing; return; }
    const k = w.pace * Math.min(1, 0.3 + d), s = Math.sin(look.yaw), c = Math.cos(look.yaw), a = (x / d) * k, b = (z / d) * k;
    f.move.x = c * a - s * b; f.move.y = -s * a - c * b;
  }
  override tick(c: Controls, look: Look): void {
    if (this.dead) return super.tick(c, look);
    this.busyT = Math.max(0, this.busyT - DT); this.kneeT = Math.max(0, this.kneeT - DT);
    if (this.leap) return this.tickLeap();
    if (this.tied?.has) { this.stT += DT; return this.tied.tick(this, c, look); }
    const how = this.how, f = this.filter, held = this.busy || this.rooted || this.walk !== null;
    if (this.low) return this.slides(f, c, look);
    if (!how && !held && this.soft !== 'under') return super.tick(c, look);
    if ((how === 'arm' || how === 'arms') && !held && !this.winded && this.goesLow(c, look)) return this.slides(f, c, look);
    f.of(c, held); if (this.walk) this.goes(f, look);
    f.no.clear();
    if (this.soft === 'under') { f.no.add('jump'); f.no.add('dodge'); f.no.add('grapple'); }
    if (held) { f.no.add('jump'); f.no.add('dodge'); f.no.add('grapple'); }
    else if (how) {
      if (!LEAVES[how].dodge || this.winded) f.no.add('dodge');
      if (!LEAVES[how].may.includes('hook')) f.no.add('grapple');
      if (this.kneeT > 0 || (this.winded && !this.onHolds) || (!this.grounded && !LEAVES[how].airJump && !this.onHolds)) f.no.add('jump');
    }
    for (const a of f.no) if (!f.held && c.consume(a)) this.onCarry?.({ type: 'cannot', what: a });
    if (this.trade.leap && this.st === 'climb' && this.tryLeap(c, look)) return;
    super.tick(f, look);
    // what the way cost him
    if (this.trade !== TAO || !how || how === 'corner') return;
    const s = Math.hypot(this.vel.x, this.vel.z), h = this.heavy;
    if (this.grounded && this.st === 'move' && s > M.walkSpeed * 1.25) this.stamina -= (this.sprinting ? K.loadBreathHurry : K.loadBreathRun) * h * DT;
    this.stamina = Math.max(0, this.stamina);
    if (!this.winded && this.stamina <= 0.5 && this.grounded) { this.winded = true; this.sprinting = false; this.onCarry?.({ type: 'winded' }); }
    else if (this.winded && this.stamina >= K.windedUntil) { this.winded = false; this.onCarry?.({ type: 'breathBack' }); }
  }
  private goesLow(c: Controls, look: Look): boolean {
    const l = Math.hypot(c.move.x, c.move.y), s = Math.sin(look.yaw), k = Math.cos(look.yaw);
    if (l < 0.3 || !this.grounded || this.st !== 'move' || this.stamina < this.dodgeCost) return false;
    const yaw = Math.atan2(k * c.move.x - s * c.move.y, -s * c.move.x - k * c.move.y), far = under(this.place.phys, this.pos, yaw, SOFT.far);
    if (far === null || !c.consume('dodge')) return false;
    this.stamina -= this.dodgeCost; this.sprinting = false;
    this.low = { yaw, far, t: 0, secs: Math.max(0.36, far / SOFT.slides) };
    this.tall(SOFT.half); this.onCarry?.({ type: 'low' });
    return true;
  }
  private slides(f: Filter, c: Controls, look: Look): void {
    const r = this.low!, n = Math.round(r.secs / DT), i = Math.round(r.t / DT);
    let v = 4;
    if (i < n) { let sum = 0; for (let k = 0; k < n; k++) sum += 1 - 0.7 * (k / n) ** 2; v = (r.far * (1 - 0.7 * (i / n) ** 2)) / (sum * DT); }
    // (still under it: on, until there is room over him)
    else if (!this.place.phys.cast(this.pos.x, this.pos.y + 0.4, this.pos.z, 0, 1, 0, 1.45)) { this.low = null; this.tall(M.bodyHalfHeight); return super.tick(c, look); }
    r.t += DT; this.facing = r.yaw; this.drive(Math.sin(r.yaw) * v, Math.cos(r.yaw) * v);
    f.of(c, true); f.no.clear(); for (const a of ['jump', 'dodge', 'grapple'] as const) f.no.add(a);
    super.tick(f, look);
  }
  /** how high he is: his feet stay where they are */
  private tall(half: number): void { const { cap, pos: p } = this; cap.halfH = half; cap.collider.setHalfHeight(half); this.place.phys.teleport(cap, p.x, p.y + half + cap.radius, p.z); }
  /** on the end of his line */
  hangs(): void { this.sprinting = this.grounded = false; this.hook = null; this.enter('hang'); }
  private get onHolds(): boolean { return this.st === 'climb' || this.st === 'hang'; }
  override teleport(p: Vec, facing = this.facing): void { this.leap = null; this.kneeT = 0; this.winded = false; this.busyT = 0; super.teleport(p, facing); }

  // ---------------------------------------------------------------- Yun: from one set of holds to the next
  /** At the end of her holds, going on: the nearest others she can reach that way. The gaps that are wider are his, with the hook */
  private tryLeap(c: Controls, look: Look): boolean {
    const h = this.hold, p = this.pos;
    if (!h || this.stT < 0.1) return false;
    const tx = h.nz, tz = -h.nx, right = Math.cos(look.yaw) * tx - Math.sin(look.yaw) * tz;
    const l = Math.hypot(c.move.x, c.move.y);
    if (l < 0.5) return false;
    const up = c.move.y / l, across = (c.move.x / l) * (right < 0 ? -1 : 1), side = (p.x - h.x) * tx + (p.z - h.z) * tz;
    // still room on these
    const ends = (up > 0.6 && p.y > h.y1 - 1.95) || (Math.abs(across) > 0.6 && side * Math.sign(across) > h.half - 0.45);
    if (!ends) return false;
    let best: { to: Vec; hold: HoldFace } | null = null, least = this.trade.leap;
    for (const o of this.catches.holds) {
      if (o === h || o.nx * h.nx + o.nz * h.nz < 0.9) continue;
      const mid = (p.x - o.x) * tx + (p.z - o.z) * tz, at = clamp(mid, -(o.half - 0.35), o.half - 0.35), y = clamp(p.y, o.y0 + 0.1, o.y1 - 1.8);
      const to = { x: o.x + tx * at + o.nx * (M.bodyRadius + M.bodySkin + 0.02), y, z: o.z + tz * at + o.nz * (M.bodyRadius + M.bodySkin + 0.02) };
      const dy = to.y - p.y, ds = at - mid, off = Math.abs((o.x - h.x) * h.nx + (o.z - h.z) * h.nz), d = Math.hypot(dy, ds, off);
      // the gap from the end of one to the start of the other, not from foot to foot
      const gap = Math.hypot(Math.max(0, Math.abs(dy) - 1.9), Math.max(0, Math.abs(ds) - 0.8), off);
      if (off > 1.2 || d < 0.3 || gap > least || (dy * up + ds * across) / d < 0.6) continue;
      least = gap; best = { to, hold: o };
    }
    if (!best) return false;
    this.leap = { from: { ...p }, to: best.to, hold: best.hold, t: 0 };
    this.onCarry?.({ type: 'leapt' });
    return true;
  }
  private tickLeap(): void {
    const l = this.leap!, p = this.pos, was = { ...p };
    l.t += DT / (K.yunLeapTime + 0.05 * Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y, l.to.z - l.from.z));
    // she gathers for the first quarter of it
    const k = clamp((l.t - 0.25) / 0.75, 0, 1), e = k * k * (3 - 2 * k), out = Math.sin(Math.PI * e) * 0.35;
    p.x = lerp(l.from.x, l.to.x, e) + l.hold.nx * out; p.y = lerp(l.from.y, l.to.y, e) + Math.sin(Math.PI * e) * 0.2 - (k ? 0 : 0.1 * Math.sin(Math.PI * l.t * 4)); p.z = lerp(l.from.z, l.to.z, e) + l.hold.nz * out;
    this.setVel((p.x - was.x) / DT, (p.y - was.y) / DT, (p.z - was.z) / DT);
    this.place.phys.teleport(this.cap, p.x, p.y + M.bodyRadius + M.bodyHalfHeight, p.z);
    if (l.t < 1) return;
    this.leap = null; this.hold = l.hold; this.setVel(0, 0, 0);
    this.facing = Math.atan2(-l.hold.nx, -l.hold.nz);
    this.fall.held(p.y); this.enter('climb');
  }
}

/** the player's own buttons, less what his arms cannot do; `held`: and he stands where he is */
class Filter implements Controls {
  private c!: Controls;
  held = false;
  readonly no = new Set<MoveAction>();
  private readonly still = { x: 0, y: 0 };
  of(c: Controls, held: boolean): void { this.c = c; this.held = held; this.still.x = this.still.y = 0; }
  get move() { return this.held ? this.still : this.c.move; }
  // (a jump he may not begin now, he may still be holding from before: letting go of it cuts it short)
  isHeld(a: MoveAction): boolean { return (a === 'jump' ? !this.held : !this.no.has(a)) && this.c.isHeld(a); }
  heldFor(a: MoveAction): number { return this.no.has(a) ? 0 : this.c.heldFor(a); }
  consume(a: MoveAction, buffer?: number): boolean { return !this.no.has(a) && this.c.consume(a, buffer); }
}
