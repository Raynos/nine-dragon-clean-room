// How Ren Tao moves in the new city. Everything src/actors/mover.ts does, and: hands that catch a lip, runs along and up
// walls, one dash in the air, marked holds, awnings, nets, deep water, and falls that hurt or kill. No renderer: tests,
// bots and the game drive this one class, one fixed tick at a time.
//
// Whoever ticks it must slow the whole world by `pace` (his last moment before a deadly landing).
import { Mover, type Controls, type Look, type MoveAction } from '../actors/mover';
import type { Anchor, Vec } from '../core/hook';
import type { Place } from '../core/place';
import { clamp, damp, lerp } from '../core/rng';
import { M } from '../metrics';
import { BALL, Catches, outOfWater, intoWater, type CatchGeo, type Ending, type HoldFace, type Soft, type Water } from './catches';
import { Fall, healthAfter, hurtBy, landing } from './falls';
import { findLip, findWall, fits, freeWay, OFF_WALL, type Lip, type Wall } from './feel-walls';
import { N } from './numbers';
import { openingArea } from './canopy';

const DT = M.tick;
const COS = (deg: number) => Math.cos((deg * Math.PI) / 180);
const KEYS: readonly MoveAction[] = ['jump', 'dodge', 'grapple', 'sprint'];
/** every way round him, for hands that take whatever goes by */
const ROUND = Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)] as const);

export type MoveEvent =
  | { type: 'land'; drop: number; hurt: number; on: 'ground' | 'net' }
  | { type: 'die'; drop: number; at: Vec }
  | { type: 'catch'; wrench: boolean } | { type: 'over' } | { type: 'wallrun'; up: boolean } | { type: 'leap' } | { type: 'airdash' }
  | { type: 'through'; soft: Soft } | { type: 'splash'; water: Water; drop: number } | { type: 'last' } | { type: 'slip' } | { type: 'grab' };

/** a run on a wall, for the body and the camera too */
export interface WallRun { nx: number; nz: number; x: number; z: number; up: boolean; /** the wall is on his left (1) or right (-1); 0 in front */ side: number; t: number; far: number; vy: number; ax: number; az: number }

/** the same pad, with a jump that has been held for no time */
class Kept implements Controls {
  constructor(private readonly c: Controls) {}
  get move(): Controls['move'] { return this.c.move; }
  isHeld(a: MoveAction): boolean { return this.c.isHeld(a); }
  heldFor(a: MoveAction): number { return a === 'jump' ? 0 : this.c.heldFor(a); }
  consume(a: MoveAction, buffer?: number): boolean { return this.c.consume(a, buffer); }
}

export class Climber extends Mover {
  protected override get treads(): boolean { return true; }
  readonly catches: Catches;
  readonly fall = new Fall();
  /** his health; the fight's own when there is one */
  vital: { hp: number; max: number } = { hp: 100, max: 100 };
  onMove: ((e: MoveEvent) => void) | null = null;
  /** 'easy': at the last moment the umbrella opens, or the hook flies, by itself */
  easy = false;

  wall: WallRun | null = null;
  /** the lip he hangs from or goes over */
  lip: Lip | null = null;
  /** 0 to 1 of the way over it */
  over = 0;
  hold: HoldFace | null = null;
  water: Water | null = null;
  /** the last moment, and how long he has had of it (his own seconds); null: not now */
  last: { t: number; pace: number } | null = null;
  /** where this fall ends if nothing saves him; null on the ground, or held */
  ending: Ending | null = null;
  /** he stands at a deadly edge that he walked up to: the way it drops. Null: he does not */
  edge: { x: number; z: number; t: number } | null = null;
  /** far down a fall: the lip a pressed jump takes, now or in a moment (N.ledgeSeen). While it is here, the press holds */
  near: Lip | null = null;
  /** what the water he stands in leaves of his level speed, 1 to 0 (src/kit/flood.ts sets it) */
  wade = 1;
  /** the umbrella was opened on an empty bar: only good for landing */
  late = false;

  private lastUsed = false;
  private dashLeft = 1;
  private dash = { x: 0, z: 0 };
  /** walls run on since he last stood or held on */
  private ran: { nx: number; nz: number; x: number; z: number }[] = [];
  private noHands = 0;
  /** seconds his middle has been out over an edge, with only the rim of him on it */
  private leans = 0;
  /** so long he is only just back from the dead (s) */
  private woke = 0;
  private noWall = 0;
  /** the jump that is held now took him off a wall or a hold: it opens no umbrella */
  private spent = false;
  private heldWas = 0;
  /** how often he had jumped when he last stood */ private stood = 0;
  /** how often he had jumped when that press began */
  private jumpsWas = 0;
  /** the marked lip he has pressed for: his hands go to it */
  private taking: Lip | null = null;
  /** he is to be out in front of it in so long (s): first out, then down to it */
  private takingT = 0;
  /** the look ahead is shared out over a few ticks */
  private turn = 0;
  /** how long some lip has been marked without a break (s) */
  private marked = 0;
  private asked = 0;
  private openingDive = false;
  private onFoot = 0;
  /** he brushes a rim in this tick: the way past it */
  private past: Vec | null = null;
  private wasDriven = false;
  private path: { a: Vec; b: Vec; c: Vec; d: Vec; time: number } | null = null;
  private ease: Vec | null = null;
  /** something stands in the straight way to his place under a lip: round it by here */
  private bend: Vec | null = null;
  /** the holds he is climbing down on to, from above */
  private down: HoldFace | null = null;
  /** the first part of it: back to the edge (s) */
  private downWalk = 0;
  private drift = 0;

  constructor(place: Place, at: Vec, facing = Math.PI, catches?: Catches | CatchGeo) {
    super(place, at, facing);
    this.catches = catches instanceof Catches ? catches : new Catches(place.phys, catches);
    this.glideCost = N.umbrellaCost;
    this.fall.held(at.y);
  }

  /** how fast the world goes: 1, or slower in his last moment */
  get pace(): number { return this.last?.pace ?? 1; }
  get dead(): boolean { return this.st === 'dead'; }
  get drop(): number { return this.fall.drop(this.pos.y); }
  /** has he legs to jump, dash or run on a wall with? */
  get legs(): boolean { return this.drop <= N.legsTo; }
  /** breath comes back on the ground, on a lip and in water; never in the air or on the holds */
  protected override get breath(): number { return this.grounded || this.st === 'hang' || this.st === 'swim' ? M.staminaRegen : 0; }
  override get hookReach(): number { return this.last || (!this.grounded && this.vel.y < -N.hookFallSpeed) ? N.hookFalling : M.grappleRange; }
  /** hands or feet on something that does not fall */
  get heldFast(): boolean { return this.grounded || this.st === 'hang' || this.st === 'mantle' || this.st === 'climb' || this.st === 'swim'; }

  override get holdsOn(): number | null { return this.st === 'climb' ? this.hold?.on ?? null : this.lip && (this.st === 'hang' || this.st === 'mantle') ? this.lip.collider.parent()?.handle ?? null : null; }
  /** for so long (s) his hands take hold of nothing: he lets himself down through an opening */
  dropsIn(secs: number): void { if (this.st === 'move') this.noHands = Math.max(this.noHands, secs); }
  /** a ride takes him along: what his hands hold, and his way over it, go with him */
  override carry(to: Vec, turned: number): void {
    const from = { ...this.pos }, c = Math.cos(turned), s = Math.sin(turned);
    const move = (p: { x: number; y?: number; z: number }) => { const x = p.x - from.x, z = p.z - from.z; p.x = to.x + c * x + s * z; p.z = to.z + c * z - s * x; if (p.y !== undefined) p.y += to.y - from.y; };
    const turnBy = (n: { nx: number; nz: number }) => { const { nx, nz } = n; n.nx = c * nx + s * nz; n.nz = c * nz - s * nx; };
    super.carry(to, turned);
    if (this.lip) { move(this.lip); turnBy(this.lip); if (this.lip.stand) move(this.lip.stand); }
    if (this.path) for (const p of [this.path.a, this.path.b, this.path.c, this.path.d]) move(p);
    if (this.ease) move(this.ease);
  }
  /** Over the outer edge he falls as from any other (and may steer back in under his umbrella), and under the world he is dead */
  override fallsOn(kind: 'bounds' | 'fallen'): boolean {
    if (this.grounded) return false;
    if (kind === 'fallen') this.die(this.drop);
    return true;
  }
  override teleport(p: Vec, facing = this.facing): void {
    super.teleport(p, facing);
    this.wall = null; this.lip = null; this.hold = null; this.water = null; this.path = null; this.down = null; this.ease = null; this.last = null; this.ending = null; this.edge = null; this.near = null; this.taking = null;
    this.late = this.spent = this.openingDive = false; this.noHands = this.noWall = this.asked = this.onFoot = this.marked = 0;
    this.grounded = true;
    this.rested(p.y);
  }
  /** alive again, here */
  revive(p: Vec, facing: number, hp: number): void { this.vital.hp = hp; this.teleport(p, facing); this.woke = N.backSteady; }
  /** alive again, hanging from this lip */
  reviveOn(lip: Lip, hp: number): void { this.revive(this.hangAt(lip), Math.atan2(-lip.nx, -lip.nz), hp); this.lip = lip; this.grounded = false; this.enter('hang'); }
  /** the rope has slammed him against this edge: he hangs from it, and it cost him so much of his health (a share) */
  slam(lip: Lip, cost: number): void { this.vital.hp = Math.max(1, this.vital.hp - cost * this.vital.max); this.zip = null; this.vault = null; this.catchLip(lip, true); }
  /** the nearest lip round `p`, where he brushed a strip too narrow to stand on, that he can hang from: on nothing that moves or gives way */
  lipNear(p: Vec): Lip | null {
    const { phys } = this.place;
    for (let r = 0.2; r <= 3; r += 0.4) for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8, x = Math.sin(a), z = Math.cos(a), feet = { x: p.x - x * (r + M.bodyRadius), y: p.y - N.hangDrop, z: p.z - z * (r + M.bodyRadius) };
      if (!fits(phys, feet.x, feet.y, feet.z)) continue;
      const lip = findLip(phys, feet, x, z, N.hangDrop - 0.5, N.hangDrop + 0.5, r + N.handOut);
      if (lip && lip.collider.parent()?.isFixed() !== false && !this.catches.softOf(lip.collider) && !this.noRoom(lip, true) && !this.floorUnder(lip)) return lip;
    }
    return null;
  }
  /** out of the fall and the slow time: he is held, and everything he has in the air is his again */
  private rested(y: number): void {
    this.fall.held(y);
    this.airJumps = M.airJumps; this.dashLeft = 1; this.ran.length = 0; this.lastUsed = false; this.last = null; this.asked = 0;
  }
  private tell(e: MoveEvent): void { this.onMove?.(e); }

  // ---------------------------------------------------------------- one tick
  override tick(c: Controls, look: Look): void {
    // (what he presses while he is dead is gone: he would leap off again the moment he stands)
    if (this.dead) { this.stT += DT; for (const a of KEYS) c.consume(a); return; }
    this.woke -= DT; this.noHands -= DT; this.noWall -= DT; this.asked -= DT;
    const held = c.heldFor('jump');
    if (!c.isHeld('jump') || held < this.heldWas || this.grounded || this.drop > N.ledgeByItself) this.spent = false;
    if (!c.isHeld('jump') || held < this.heldWas) this.jumpsWas = this.jumps;
    this.heldWas = held;
    super.tick(c, look); if (this.grounded) this.stood = this.jumps;
    if (this.flies || this.softly) this.stillFlies();
    this.watch(c);
  }
  override drive(x: number, z: number, y?: number): void { this.wasDriven = true; super.drive(x, z, y); }

  protected override tickState(c: Controls, look: Look, wx: number, wz: number, wl: number): void {
    switch (this.st) {
      case 'hang': return this.tickHang(c, wx, wz, wl);
      case 'mantle': return this.tickMantle(wl);
      case 'wallrun': return this.tickWall(c, wx, wz, wl);
      case 'airdash': return this.tickDash(c, wx, wz, wl);
      case 'climb': return this.tickClimb(c, look, wx, wz, wl);
      case 'swim': return this.tickSwim(wx, wz, wl);
      default:
    }
    const st = this.st;
    if (!this.grounded && (st === 'move' || st === 'dive' || st === 'dodge') && !this.stillWalks()) {
      if (this.takeLip(c, wx, wz, wl) || this.takeHolds(c, wx, wz, wl)) return;
      if (st === 'move' && this.takeWall(wx, wz, wl)) return;
      // far down a fall a jump has nothing to push on: it opens the umbrella, at once
      if (st === 'move' && !this.legs && this.asked > 0 && this.canOpen) { this.asked = 0; return this.startGlide(c); }
    } else if (this.grounded && st === 'move' && wl > 0.5 && this.may('holds')) {
      // on foot, up against marked holds and still pushing
      const h = this.catches.holdAt(this.pos, 0.3);
      if (h && -(wx * h.nx + wz * h.nz) > 0.6) return this.startClimb(h);
    }
    super.tickState(this.climbing(c) ? new Kept(c) : c, look, wx, wz, wl);
    if (st === 'dive' && this.st === 'dive') this.asked = 0;
  }

  /** Is the jump he still holds part of a climb, off a wall or up at one? Then it is not the umbrella's: not until he truly falls */
  private climbing(c: Controls): boolean {
    if (!this.umbrella || this.grounded || this.st !== 'move' || c.heldFor('jump') < M.glideHold || this.drop > N.ledgeByItself) return false;
    // in a wind that holds him up a held jump is always the umbrella's, whatever stands behind it
    if (this.place.rising(this.pos)?.keeps !== undefined) return false;
    if (this.spent) return true;
    // a press that has made him jump, with a wall where he wants to go, was for the wall. One that had nothing to push on was not
    const to = Math.hypot(this.push.x, this.push.z) > 0.1 ? this.push : this.vel, s = Math.hypot(to.x, to.z);
    return this.jumps > this.jumpsWas && s > 0.1 && findWall(this.place.phys, this.pos, to.x / s, to.z / s, N.wallNear) !== null;
  }

  /** after he moved: the count, the last moment, where this fall ends */
  private watch(c: Controls): void {
    const p = this.pos, st = this.st;
    if (this.dead) return;
    const w = this.catches.water(p);
    if (w && Catches.deep(w) && !this.outOf && st !== 'swim' && st !== 'hang' && st !== 'mantle' && st !== 'climb' && p.y < w.top - N.swimDeep * 0.75) this.startSwim(w);
    if (this.grounded || st === 'hang' || st === 'mantle' || st === 'climb' || st === 'swim') { this.rested(p.y); this.ending = null; this.near = null; this.late = false; return; }
    /* (under the city's bottom there is nothing he could land on: asked before the umbrella, which carried him down without end) */ if (this.roams && !this.flies && p.y < N.flyFloor) return this.fly(true);
    // the rope has bitten, or the umbrella holds
    if (st === 'zip' && this.zip && this.zip.t >= M.grappleWindup) { this.rested(p.y); this.ending = null; return; }
    // (it gives his legs nothing back: they have still nothing to push on)
    if (st === 'glide' && (this.flies || this.softly || this.vel.y > -N.umbrellaHeld)) { this.fall.held(p.y); this.last = null; this.lastUsed = false; this.ending = null; return; }
    this.fall.at(p.y);
    if (st === 'vault' || st === 'zip') { this.ending = null; this.last = null; return; }
    this.ending = this.catches.foresee(p, this.vel, this.drop);
    if (this.roams) {
      const to = this.ending;
      if (this.vel.y < 0 && (!to || to.what === 'dead') && (to ? p.y - to.at.y <= N.softFrom : this.drop > N.softDrop)) { this.softly = true; this.last = null; this.wall = null; this.enter('glide'); }
      return;
    }
    // (off the end of the world. By his height, and not by finding nothing under him: a city's ground comes in as he nears it)
    if (p.y < N.worldEnd) return this.die(this.drop);
    const e = this.ending, deadly = !e || e.what === 'dead', h = e ? p.y - e.at.y : Infinity;
    if (!this.last && !this.lastUsed && deadly && e && h <= N.lastHeight && this.vel.y < 0 && this.drop + h > N.fallDeadly && st !== 'glide') {
      this.lastUsed = true;
      this.last = { t: 0, pace: clamp(e.t / N.lastLeast, N.lastSlowest, N.lastSlow) };
      this.tell({ type: 'last' });
      if (this.easy) this.saveHim(c);
    } else if (this.last) {
      this.last.t += DT / this.last.pace;
      if (!deadly || st === 'glide') this.last = null;
    }
  }
  /** easy: what saves him comes by itself */
  private saveHim(c: Controls): void {
    if (this.umbrella && this.may('glide')) return this.startGlide(c);
    this.aimHook({ yaw: this.facing + Math.PI, pitch: 0 });
    if (this.hook) this.hookTo(this.hook);
  }

  // ---------------------------------------------------------------- his place, tick by tick
  protected override integrate(): void {
    const st = this.st;
    // (the last tick of a pull over an edge as well: he is on foot again by now. Left behind, his body hung up to 0.7 m over his feet from then on, and they stood that deep in the floor)
    if (this.wasPut || st === 'hang' || st === 'mantle' || st === 'climb') { this.wasPut = false; this.place.phys.teleport(this.cap, this.pos.x, this.pos.y + this.middle, this.pos.z); }
    if (st === 'hang' || st === 'mantle' || st === 'climb') { this.grounded = false; return; }
    this.guardEdge();
    // an awning or a sign goes under a long fall; it holds him who only steps on to it
    if (this.vel.y < 0 && !this.grounded && st !== 'glide') this.goThrough();
    // on a moving stair he goes at its speed and his own together
    const belt = this.grounded ? this.catches.beltAt(this.pos) : null, v = this.vel, own = { x: v.x, z: v.z };
    // (water slows his own legs and nothing else: his way up out of it is as quick as on dry ground)
    const wet = this.wade < 1 && (st === 'move' || st === 'dodge' || st === 'stun') ? Math.max(0, this.wade) : 1;
    if (wet < 1) { v.x *= wet; v.z *= wet; }
    if (belt) { v.x += belt.x; v.z += belt.z; }
    const s = Math.hypot(v.x, v.z), was = { ...v }, jumps = this.airJumps;
    this.past = null;
    super.integrate();
    if (belt || wet < 1) { const k = s > 1e-6 ? Math.hypot(v.x, v.z) / s : 1; v.x = own.x * k; v.z = own.z * k; }
    if (this.past) this.slidePast(this.past, { ...own, y: was.y }, jumps);
    if (st === 'swim') { this.grounded = false; return; }
    this.onFoot = this.grounded && Math.hypot(this.vel.x, this.vel.z) > 0.6 && Math.hypot(this.push.x, this.push.z) > 0.05 ? this.onFoot + DT : 0;
    this.wasDriven = false;
  }
  /** a landing that would cost him something, on no more than the rim of a floor: the way out from it, or null. The mark of
   *  where he lands does not count such a rim, so his death may not either */
  private brushes(): Vec | null {
    const p = this.pos, { phys } = this.place;
    if (phys.sweepBall(BALL, p.x, p.y + BALL + 0.1, p.z, 0, -1, 0, 0.5) < 0.5) return null;
    let near = Infinity, x = 0, z = 0;
    for (let i = 0; i < 16; i++) for (const y of [0.03, 0.12, 0.24]) {
      const a = (i * Math.PI) / 8, c = phys.cast(p.x, p.y + y, p.z, Math.sin(a), 0, Math.cos(a), M.bodyRadius + 0.1);
      if (c && c.t < near) { near = c.t; x = -Math.sin(a); z = -Math.cos(a); }
    }
    // (it touched no more than his skin, and nothing is under him: on he falls)
    if (near === Infinity) return { x: 0, y: 0, z: 0 };
    const by = Math.max(0.01, M.bodyRadius + 0.04 - near);
    // (no room on the other side: then it is the floor he has)
    if (phys.sweepBall(M.bodyRadius - 0.02, p.x, p.y + M.bodyRadius + 0.3, p.z, x, 0, z, by + 0.02) < by) return null;
    return { x: x * by, y: 0, z: z * by };
  }
  private slidePast(out: Vec, v: Vec, jumps: number): void {
    const p = this.pos;
    p.x += out.x; p.z += out.z; this.grounded = false; this.coyote = 0; this.airJumps = jumps;
    // (and down, as far as he falls in a tick: pushed towards it he would hang in the air beside it, set out and pushed in again)
    const down = -v.y * DT; if (down > 0) p.y -= Math.max(0, freeWay(this.place.phys, p, 0, -1, 0, down) - 0.01);
    // (the speed that would take him back on to it is gone)
    const l = Math.hypot(out.x, out.z) || 1, into = Math.min(0, (v.x * out.x + v.z * out.z) / l);
    this.setVel(v.x - (out.x / l) * into, v.y, v.z - (out.z / l) * into);
    this.place.phys.teleport(this.cap, p.x, p.y + this.middle, p.z);
  }
  private goThrough(): void {
    // (two ticks ahead: what is broken now is out of the way by the next)
    const p = this.pos, dy = this.vel.y * DT * 2 - 0.15;
    if (landing(this.drop - dy) === 'clean') return;
    for (const x of this.catches.softs) {
      const s = x.s, top = s.y + s.hy;
      if (x.broken || s.kind === 'net' || p.y < s.y - s.hy || p.y + dy > top || Math.abs(p.x - s.x) > s.hx + M.bodyRadius || Math.abs(p.z - s.z) > s.hz + M.bodyRadius) continue;
      this.catches.breakIt(s);
      this.fall.broken(p.y);
      this.vel.y *= N.awningSlows; this.vel.x *= 0.7; this.vel.z *= 0.7;
      if (this.st === 'dive') this.enter('move');
      this.last = null; this.lastUsed = false;
      this.tell({ type: 'through', soft: s });
    }
  }

  protected override land(): void {
    const drop = this.drop, st = this.st, under = this.catches.softOf(this.place.phys.cast(this.pos.x, this.pos.y + 0.3, this.pos.z, 0, -1, 0, 0.8)?.collider);
    if (st === 'swim') return;
    if (!under && landing(drop) !== 'clean' && (this.past = this.brushes())) return;
    // the rope drags him over the floor; it has no time to save him from a fall that ends before it bites
    if (st === 'zip' && landing(drop) !== 'dead') return;
    /* (an iron over something narrow sets him down standing) */ if (this.vault?.stands) this.setVel(0, this.vel.y, 0);
    this.vault = null;
    if (under?.kind === 'net') { this.setVel(this.vel.x * 0.3, -2, this.vel.z * 0.3); this.enter(landing(drop) === 'clean' ? 'move' : 'stun'); this.tell({ type: 'land', drop, hurt: 0, on: 'net' }); return; }
    const what = landing(drop);
    if (what === 'dead' && this.roams) { this.setVel(0, -2, 0); this.enter('stun'); this.tell({ type: 'land', drop, hurt: 0, on: 'ground' }); return; }
    if (what === 'dead') return this.die(drop);
    if (what === 'hurt') {
      const was = this.vital.hp;
      this.vital.hp = was - (was - healthAfter(was, this.vital.max, drop)) * this.falls;
      this.setVel(0, -2, 0); this.enter('stun');
      this.tell({ type: 'land', drop, hurt: was - this.vital.hp, on: 'ground' });
      return;
    }
    if (st === 'dive') { this.setVel(0, -2, 0); this.enter('stun'); } else if (st !== 'move' && st !== 'dodge' && st !== 'stun') this.enter('move');
    this.wall = null;
    if (drop > 1) this.tell({ type: 'land', drop, hurt: 0, on: 'ground' });
  }
  /** he dies here: the fall's own end, or whatever else kills him */
  die(drop = 0): void {
    this.vital.hp = 0; this.wall = null; this.lip = null; this.hold = null; this.zip = null; this.last = null; this.ending = null;
    this.setVel(0, 0, 0); this.enter('dead');
    this.tell({ type: 'die', drop, at: { ...this.pos } });
  }
  /** what a fall of this many metres would take from him now (0 to 1 of full health) */
  static cost = hurtBy;

  // ---------------------------------------------------------------- the edge of a deadly drop
  /** At a walk, a dodge, a lunge or a shove he stops at it. Only a run or a jump takes him off. */
  private guardEdge(): void {
    const was = this.edge;
    this.edge = null;
    if (!this.grounded || (this.st !== 'move' && this.st !== 'dodge' && this.st !== 'stun')) return;
    const v = this.vel, s = Math.hypot(v.x, v.z), p = this.pos;
    if (this.stepsIn(s) || this.roams) return;
    if (this.st === 'move' && !this.wasDriven && this.woke <= 0 && (this.sprinting || (this.onFoot >= N.edgeRun && s > M.walkSpeed * 1.3))) return;
    // standing at it, with the stick still over the drop
    const pl = Math.hypot(this.push.x, this.push.z), use = s > 0.05 ? { x: v.x / s, z: v.z / s } : pl > 0.1 ? { x: this.push.x / pl, z: this.push.z / pl } : null;
    if (!use) return;
    const ahead = N.edgeAhead + s * DT, bad = (x: number, z: number) => this.catches.deadly(p.x + x * ahead, p.y, p.z + z * ahead);
    if (!bad(use.x, use.z)) return;
    this.edge = { x: use.x, z: use.z, t: (was?.t ?? 0) + DT };
    // which way it drops: the middle of all the ways that do
    let nx = 0, nz = 0;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, x = use.x * Math.cos(a) + use.z * Math.sin(a), z = use.z * Math.cos(a) - use.x * Math.sin(a);
      if (bad(x, z)) { nx += x; nz += z; }
    }
    const nl = Math.hypot(nx, nz);
    v.x = v.z = 0;
    // along it if he goes along it; straight at it, no further
    if (nl < 0.1 || pl < 0.1) return;
    nx /= nl; nz /= nl;
    const side = (this.push.x * nz - this.push.z * nx) / pl;
    if (Math.abs(side) > 0.4 && !bad(nz * Math.sign(side), -nx * Math.sign(side))) { v.x = nz * side * s; v.z = -nx * side * s; }
  }

  /** Nobody stands on air. The round foot of his body would rest on an edge with his middle out over the drop: he takes the step back on to the floor */
  private stepsIn(speed: number): boolean {
    const p = this.pos, floor = (x: number, z: number): boolean => { const f = this.place.phys.cast(p.x + x, p.y + 0.3, p.z + z, 0, -1, 0, 0.3 + M.stepHeight); return !!f && f.t > 1e-3 && f.ny > 0.7; };
    if (speed > M.walkSpeed * 1.3 || floor(0, 0)) { this.leans = 0; return false; }
    /* (a wall stands where he would step: on the rim of a home in the east wall it pushed him against it for ever, and no key moved him) */ if ((this.leans += DT) < 0.12 || this.leans > 0.6) return false;
    let x = 0, z = 0;
    for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, u = Math.sin(a), w = Math.cos(a); if (floor(u * 0.42, w * 0.42)) { x += u; z += w; } }
    const l = Math.hypot(x, z);
    // (over a crack, with floor on both sides, he stands well; and off a low ledge he may walk)
    if (l < 1 || (this.push.x * x + this.push.z * z < -0.3 * l && !this.catches.deadly(p.x - (x / l) * 0.5, p.y, p.z - (z / l) * 0.5))) return false;
    this.vel.x = (x / l) * 1.8; this.vel.z = (z / l) * 1.8;
    return true;
  }

  // ---------------------------------------------------------------- a lip
  /** hands on whatever lip goes by: by themselves at first, later on a pressed jump */
  private takeLip(c: Controls, wx: number, wz: number, wl: number): boolean {
    const seen = this.near; this.near = null;
    const v = this.vel, deep = this.drop > N.ledgeByItself;
    if (this.noHands > 0 || v.y > 2) { this.taking = null; return false; }
    const hands = this.may('lip');
    if (!deep) {
      if (!hands) return false;
      const s = Math.hypot(v.x, v.z), by = wl > 0.1 ? [wx, wz] : s > 1 ? [v.x / s, v.z / s] : null;
      if (!by) return false;
      const lip = this.onHisSide(findLip(this.place.phys, this.pos, by[0], by[1], N.handLow, N.handReach, N.handOut));
      if (!lip || this.noRoom(lip) || (wl > 0.1 && wx * lip.nx + wz * lip.nz > -0.3)) return false;
      this.catchLip(lip, false);
      return true;
    }
    // further down: he must ask for it. A jump that finds no lip yet is remembered a moment
    const now = hands ? this.reach(this.pos, Math.max(0, -v.y * DT)) : null;
    if (c.consume('jump')) {
      if (hands && seen) { this.taking = seen; this.takingT = this.timeTo(N.handLow + this.pos.y - seen.y) / 2; }
      // Between the automatic catch and the last air jump a dive still
      // wants its first jump press to open the canopy (tickDive below).
      else if (this.st !== 'dive' && this.legs && this.airJumps > 0 && !now) { this.airJump(wx, wz, wl); return false; }
      this.asked = N.ledgePress;
    }
    if (!hands) { this.taking = null; return false; }
    if (this.taking) return this.goTo(this.taking, now);
    const lip = now; this.near = now ?? (seen && this.canGet(seen) ? seen : this.coming(v, seen !== null));
    this.marked = this.near ? this.marked + DT : 0;
    if (!lip) return false;
    // (a mark that came too late for anybody to use: his hands do it, unless he steers away or would live without)
    const kind = this.marked < N.ledgeFair && this.ending?.what === 'dead' && (wl < 0.1 || wx * lip.nx + wz * lip.nz < 0.3);
    if (this.asked <= 0 && !kind) return false;
    this.catchLip(lip, true);
    return true;
  }
  /** Running down a stair or a slope his feet leave it for up to 0.2 s, and he ran up the wall beside him or took whatever edge was there: he hung by the end of a stone. With the floor so near under him and no jump he walks */
  private stillWalks(): boolean { const p = this.pos; return this.stood === this.jumps && this.st === 'move' && this.drop <= N.ledgeByItself && !!this.place.phys.below(p.x, p.y + 0.3, p.z, 0.3 + N.walksOver); }
  /** he has pressed for a marked lip: his hands go there, whatever the stick does meanwhile */
  private goTo(lip: Lip, now: Lip | null): boolean {
    const p = this.pos, v = this.vel, up = lip.y - p.y;
    this.near = lip;
    if (now || (up >= N.handLow && lip.collider.parent()?.isFixed() !== false)) { this.taking = null; this.catchLip(now ?? lip, true); return true; }
    if (up > N.handReach) { this.taking = null; return false; }
    const at = this.passAt(lip), t = this.takingT = Math.max(DT, this.takingT - DT), x = (at.x - p.x) / t, z = (at.z - p.z) / t, k = Math.min(1, N.ledgeLunge / Math.max(1e-6, Math.hypot(x, z)));
    this.setVel(x * k, Math.max(-M.freefallCap, v.y - M.gravityDown * DT), z * k);
    return true;
  }
  /** how long until he has fallen so much further (s) */
  private timeTo(down: number): number {
    const v = Math.max(1, -this.vel.y), g = M.gravityDown, cap = Math.max(v, M.freefallCap), t = (cap - v) / g, d = v * t + 0.5 * g * t * t;
    return Math.max(DT, down < d ? (Math.sqrt(v * v + 2 * g * down) - v) / g : t + (down - d) / cap);
  }
  /** a marked lip stays marked while a press would still bring his hands to it, whatever he has steered since */
  private canGet(lip: Lip): boolean {
    const p = this.pos, up = lip.y - p.y, at = this.passAt(lip), x = at.x - p.x, z = at.z - p.z;
    if (up >= N.handLow) return false;
    // (out to it in the first half of the time, then down: looked along in the bends his fall really has)
    const t = this.timeTo(N.handLow - up) / 2, v = -this.vel.y; if (Math.hypot(x, z) / t > N.ledgeLunge) return false;
    const on = { ...p };
    for (let i = 1; i <= 4; i++) {
      const u = (t * i) / 4, y = Math.max(at.y, p.y - Math.min(M.freefallCap * u, v * u + 0.5 * M.gravityDown * u * u)), to = { x: p.x + (x * i) / 4, y, z: p.z + (z * i) / 4 };
      if (!this.clear(on, to.x - on.x, to.y - on.y, to.z - on.z)) return false;
      Object.assign(on, to);
    }
    return this.clear(on, 0, at.y - on.y, 0);
  }
  private clear(p: Vec, x: number, y: number, z: number): boolean {
    const l = Math.hypot(x, y, z);
    return l < 1e-3 || this.place.phys.sweepBall(M.bodyRadius + 0.06, p.x, p.y + M.bodyRadius, p.z, x / l, y / l, z / l, l) >= l - 1e-3;
  }
  /** the first lip that he will have his hands at in the next moment, the way he falls now */
  private coming(v: Vec, all = false): Lip | null {
    const p = this.pos, n = 8, step = N.ledgeSeen / n;
    let was = 0; this.turn++;
    for (let i = 1; i <= n; i++) {
      const t = step * i, down = Math.min(M.freefallCap * t, -v.y * t + 0.5 * M.gravityDown * t * t), x = v.x * t, z = v.z * t;
      // (what he would come down on first ends it)
      if (!this.clear(p, x, -down, z)) return null;
      const lip = !all && (this.turn + i) % 4 ? null : this.reach({ x: p.x + x, y: p.y - down, z: p.z + z }, down - was, N.ledgeWide);
      // (a car's lip will be somewhere else by then: that is no promise to make)
      if (lip && lip.collider.parent()?.isFixed() !== false && this.canGet(lip)) return lip;
      was = down;
    }
    return null;
  }
  /** Over a railing at a deadly drop he does not pull himself up either: such a lip has no place to stand, as far as he is concerned */
  private onHisSide(lip: Lip | null, p: { x: number; z: number } = this.pos): Lip | null { return !this.roams && lip?.stand && this.place.phys.overEdge(p, lip.stand) ? { ...lip, stand: null } : lip; }
  /** the nearest lip any way round him with his feet at `p`, over all he has fallen to get there (m) */
  private reach(p: Vec, fallen: number, out: number = N.handOutFalling): Lip | null {
    let best: Lip | null = null, least = Infinity;
    for (const [x, z] of ROUND) {
      const lip = this.onHisSide(findLip(this.place.phys, p, x, z, N.handLow, N.handReach + fallen, out), p);
      if (!lip || this.noRoom(lip, true)) continue;
      const d = Math.hypot(lip.x - p.x, lip.z - p.z);
      if (d < least) { least = d; best = lip; }
    }
    return best;
  }
  private airJump(wx: number, wz: number, wl: number): void {
    this.airJumps--;
    this.jump(M.airJumpSpeed, false);
    if (wl > 0.1) { const s = Math.max(M.runSpeed, Math.hypot(this.vel.x, this.vel.z)); this.vel.x = wx * s; this.vel.z = wz * s; }
  }
  private catchLip(lip: Lip, wrench: boolean): void {
    if (wrench) this.vital.hp = Math.max(1, this.vital.hp - N.ledgeCost * this.vital.max);
    this.lip = lip; this.wall = null; this.hold = null; this.over = 0; this.taking = null; this.near = null;
    this.facing = Math.atan2(-lip.nx, -lip.nz);
    this.sprinting = false; this.grounded = false;
    this.setVel(0, 0, 0);
    this.tell({ type: 'catch', wrench });
    this.rested(this.pos.y);
    if (lip.stand && ((!wrench && lip.y - this.pos.y < N.hangBelow) || this.floorUnder(lip))) return this.goOver(wrench ? N.mantleTime : N.clamberTime);
    this.ease = { ...this.pos };
    this.bend = this.wayUnder(lip);
    this.enter('hang');
  }
  /** The straight way to where he hangs may go through what stands before the wall: a door's leaf, a cart, the corner itself. Then level first, or up and down first */
  private wayUnder(lip: Lip, along?: { x: number; z: number }): Vec | null {
    const p = this.pos, at = this.hangAt(lip), { phys } = this.place;
    const free = (a: Vec, b: Vec): boolean => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z); return l < 1e-3 || freeWay(phys, a, x / l, y / l, z / l, l) >= l - 1e-3; };
    if (free({ ...p, y: Math.max(p.y, at.y) }, at)) return null;
    // (round a corner: past the edge first)
    const far = along ? (at.x - p.x) * along.x + (at.z - p.z) * along.z : 0;
    for (const by of along ? [{ x: p.x + along.x * far, y: p.y, z: p.z + along.z * far }] : [{ x: at.x, y: p.y, z: at.z }, { x: p.x, y: at.y, z: p.z }]) if (free(p, by) && free(by, at)) return by;
    return null;
  }
  /** a floor where his legs would hang: he goes over such a lip at once, or, with no room on it, leaves it alone */
  private floorUnder(lip: Lip): boolean { const at = this.hangAt(lip), f = this.place.phys.cast(at.x, lip.y - 0.3, at.z, 0, -1, 0, N.hangDrop - 0.35); return !!f && f.t > 1e-3 && f.ny > 0.7; }
  /** He cannot use it: something stands where he would hang, or there is a floor and no room up there. `hangs`: he does so in any case, and does not go straight over */
  private noRoom(lip: Lip, hangs = false): boolean {
    if (!hangs && lip.stand && lip.y - this.pos.y < N.hangBelow) return false;
    if (this.floorUnder(lip)) return !lip.stand;
    const at = this.hangAt(lip); return !fits(this.place.phys, at.x, at.y, at.z);
  }
  /** where he passes a lip that his hands go to: far enough out that his feet do not touch its rim */
  private passAt(lip: Lip): Vec { const at = this.hangAt(lip); return { x: at.x + lip.nx * N.ledgePass, y: at.y, z: at.z + lip.nz * N.ledgePass }; }
  private hangAt(lip: Lip): Vec { return { x: lip.x + lip.nx * OFF_WALL, y: lip.y - N.hangDrop, z: lip.z + lip.nz * OFF_WALL }; }
  private put(x: number, y: number, z: number): void { this.pos.x = x; this.pos.y = y; this.pos.z = z; this.wasPut = true; }
  /** his place was set this tick, and his body is still where it was */ private wasPut = false;

  private tickHang(c: Controls, wx: number, wz: number, wl: number): void {
    const lip = this.lip!, at = this.hangAt(lip), k = Math.min(1, this.stT / 0.1), e = this.ease;
    // (his hands are there at once; the rest of him swings in under them. Never through a floor)
    if (e && this.bend && k < 1) { const b = this.bend, on = k < 0.5, u = on ? k * 2 : k * 2 - 1, f = on ? e : b, t = on ? b : at; this.put(lerp(f.x, t.x, u), lerp(f.y, t.y, u), lerp(f.z, t.z, u)); }
    else if (e && k < 1) this.put(lerp(e.x, at.x, k), Math.max(lerp(e.y, at.y, k), at.y), lerp(e.z, at.z, k)); else { this.ease = null; this.put(at.x, at.y, at.z); }
    this.setVel(0, 0, 0);
    if (this.stT < 0.1) return;
    const into = -(wx * lip.nx + wz * lip.nz) * wl, jump = c.consume('jump');
    if (jump && into < -0.4) return this.leapOff(lip.nx, lip.nz, wx, wz);
    if ((jump || into > 0.5) && lip.stand) return this.goOver(N.mantleTime);
    // no room up there, or just hands' width: a leap, for the next one up
    if (jump) { this.noHands = 0.22; this.lip = null; this.spent = true; this.jump(M.jumpSpeed, false); this.enter('move'); return; }
    if (c.consume('dodge')) return this.letGo(lip.nx, lip.nz);
    // hand over hand along it
    const tx = lip.nz, tz = -lip.nx, side = (wx * tx + wz * tz) * wl;
    if (Math.abs(side) < 0.35) return;
    const s = Math.sign(side) * N.shimmySpeed * DT, to = { x: at.x + tx * s, y: at.y, z: at.z + tz * s };
    const next = this.onHisSide(findLip(this.place.phys, { x: to.x + lip.nx * 0.06, y: to.y, z: to.z + lip.nz * 0.06 }, -lip.nx, -lip.nz, N.hangDrop - 0.35, N.hangDrop + 0.35, N.handOut), to);
    if (!next || !fits(this.place.phys, to.x, next.y - N.hangDrop, to.z)) return this.roundCorner(lip, tx * Math.sign(side), tz * Math.sign(side));
    this.lip = next;
    this.facing = Math.atan2(-next.nx, -next.nz);
    this.vel.x = (tx * s) / DT; this.vel.z = (tz * s) / DT;
    const p = this.hangAt(next);
    this.put(p.x, p.y, p.z);
  }
  /** Hand over hand along (tx, tz) he has come to a corner: round it, or on to the wall that stands in his way. */
  private roundCorner(lip: Lip, tx: number, tz: number): void {
    const phys = this.place.phys, y = lip.y - N.hangDrop, lo = N.hangDrop - 0.35, hi = N.hangDrop + 0.35, at = this.hangAt(lip);
    const outer = { x: lip.x + tx * (OFF_WALL + 0.12) - lip.nx * 0.12, y, z: lip.z + tz * (OFF_WALL + 0.12) - lip.nz * 0.12 };
    const next = this.onHisSide(findLip(phys, at, tx, tz, lo, hi, N.handOut) ?? (fits(phys, outer.x, y, outer.z) ? findLip(phys, outer, -tx, -tz, lo, hi, N.handOut) : null), at);
    if (!next || next.nx * lip.nx + next.nz * lip.nz > 0.85) return;
    const to = this.hangAt(next);
    if (!fits(phys, to.x, to.y, to.z)) return;
    this.lip = next;
    this.facing = Math.atan2(-next.nx, -next.nz);
    this.ease = { ...this.pos }; this.bend = this.wayUnder(next, { x: tx, z: tz });
    this.enter('hang');
  }
  private goOver(time: number): void {
    const lip = this.lip!, to = lip.stand!, up = lip.y + 0.05;
    this.ease = null;
    this.path = { a: { ...this.pos }, b: { x: lip.x + lip.nx * OFF_WALL, y: up, z: lip.z + lip.nz * OFF_WALL }, c: { x: to.x, y: Math.max(up, to.y), z: to.z }, d: { ...to }, time };
    this.over = 0;
    this.enter('mantle');
  }
  /** Standing above marked holds, at most N.downReach from their top edge: he turns his back to the drop and is on them (N.downTime).
   *  False, and nothing done, if he is not standing, is too far off, or has no room there. It is his climb over the edge, backwards. */
  climbDown(h: HoldFace): boolean {
    const p = this.pos, tx = h.nz, tz = -h.nx, off = (p.x - h.x) * h.nx + (p.z - h.z) * h.nz, side = (p.x - h.x) * tx + (p.z - h.z) * tz;
    if (!this.grounded || this.st !== 'move' || !this.may('holds') || off > 0.2 || off < -N.downReach || Math.abs(side) > h.half + 0.5) return false;
    if (p.y < h.y1 - 1.2 || p.y > h.y1 + 1.2) return false;
    const room = Math.max(0, h.half - 0.3), s = clamp(side, -room, room), at = (out: number, y: number): Vec => ({ x: h.x + tx * s + h.nx * out, y, z: h.z + tz * s + h.nz * out });
    const end = at(OFF_WALL, Math.min(h.y1 - 1.7, p.y - N.hangDrop)), phys = this.place.phys;
    if (!fits(phys, end.x, end.y, end.z) || !fits(phys, end.x, p.y + 0.05, end.z)) return false;
    const b = at(-0.1, p.y + 0.05);
    this.downWalk = Math.hypot(b.x - p.x, b.z - p.z) / N.downWalk;
    this.path = { a: { ...p }, b, c: at(OFF_WALL, p.y + 0.05), d: end, time: this.downWalk + N.downTime };
    this.lip = findLip(phys, end, -h.nx, -h.nz, N.handLow, N.hangDrop + 0.4, N.handOut);
    this.down = h; this.over = 1; this.sprinting = false; this.grounded = false; this.setVel(0, 0, 0);
    this.facing = Math.atan2(-h.nx, -h.nz);
    this.enter('mantle');
    return true;
  }
  private tickDown(h: HoldFace): void {
    const { a, b, c, d } = this.path!, k = clamp((this.stT - this.downWalk) / N.downTime, 0, 1), was = { ...this.pos };
    const step = (p: Vec, q: Vec, t: number) => this.put(lerp(p.x, q.x, t), lerp(p.y, q.y, t), lerp(p.z, q.z, t));
    this.over = 1 - k;
    if (this.stT < this.downWalk) step(a, b, this.stT / this.downWalk); else if (k < 0.3) step(b, c, k / 0.3); else { const t = (k - 0.3) / 0.7; step(c, d, t * t * (3 - 2 * t)); }
    this.setVel((this.pos.x - was.x) / DT, (this.pos.y - was.y) / DT, (this.pos.z - was.z) / DT);
    if (k < 1) return;
    this.path = null; this.down = null; this.lip = null; this.over = 0;
    this.startClimb(h);
  }
  private tickMantle(wl: number): void {
    if (this.down) return this.tickDown(this.down);
    const { a, b, c, d, time } = this.path!, k = this.over = Math.min(1, this.stT / time), was = { ...this.pos };
    const step = (p: Vec, q: Vec, t: number) => this.put(lerp(p.x, q.x, t), lerp(p.y, q.y, t), lerp(p.z, q.z, t));
    // From a full hang he starts at rest, loads the grips, then extends
    // into the push. A running step over a low sill keeps its momentum.
    const pulling = b.y - a.y >= N.hangBelow && time >= N.mantleTime;
    const crest = pulling ? .66 : .6;
    if (k < crest) {
      const t = k / crest;
      step(a, b, pulling ? t * t * (3 - 2 * t) : 1 - (1 - t) * (1 - t));
    } else if (k < .92) step(b, c, (k - crest) / (.92 - crest));
    else step(c, d, (k - .92) / .08);
    this.setVel((this.pos.x - was.x) / DT, (this.pos.y - was.y) / DT, (this.pos.z - was.z) / DT);
    if (k < 1) return;
    const lip = this.lip!, go = wl > 0.5 ? M.runSpeed * 0.7 : 0.5;
    this.setVel(-lip.nx * go, -2, -lip.nz * go);
    this.lip = null; this.path = null; this.over = 0;
    this.enter('move');
    this.grounded = true;
    this.tell({ type: 'over' });
  }
  private leapOff(nx: number, nz: number, wx: number, wz: number): void {
    this.lip = null; this.hold = null; this.noHands = N.letGoTime; this.noWall = 0.15;
    this.jump(M.jumpSpeed, false);
    this.vel.x = nx * N.climbLeap + wx; this.vel.z = nz * N.climbLeap + wz;
    this.facing = Math.atan2(this.vel.x, this.vel.z);
    this.enter('move'); this.spent = true;
    this.tell({ type: 'leap' });
  }
  /** opens his hands */
  letGo(nx = 0, nz = 0): void {
    this.lip = null; this.hold = null; this.noHands = N.letGoTime; this.noWall = N.letGoTime;
    this.setVel(nx * N.slipOut, -0.5, nz * N.slipOut);
    this.airT = 0; this.coyote = 0;
    this.enter('move');
  }

  // ---------------------------------------------------------------- a run on a wall
  private used(w: Wall): boolean {
    return this.ran.some((r) => r.nx * w.nx + r.nz * w.nz > 0.85 && Math.abs((w.x - r.x) * r.nx + (w.z - r.z) * r.nz) < 0.8);
  }
  private takeWall(wx: number, wz: number, wl: number): boolean {
    const v = this.vel, s = Math.hypot(v.x, v.z);
    if (this.noWall > 0 || !this.may('wall') || s < N.wallFrom || wl < 0.3 || !this.legs || v.y < -11 || v.y > 8.5) return false;
    const x = v.x / s, z = v.z / s, ahead = M.bodyRadius + N.wallOut + s * DT;
    // ahead of him, or beside him where the stick leans into it
    let w = findWall(this.place.phys, this.pos, x, z, ahead + 0.25);
    if (!w || w.far > ahead) {
      const side = wx * z - wz * x; // which way the stick leans from where he goes
      w = Math.abs(side) < 0.1 ? null : findWall(this.place.phys, this.pos, side > 0 ? z : -z, side > 0 ? -x : x, ahead);
    }
    if (!w || this.used(w)) return false;
    const into = -(wx * w.nx + wz * w.nz), head = -(x * w.nx + z * w.nz);
    if (into < 0.12) return false;
    if (head > COS(N.wallHeadOn)) {
      if (into < 0.6 || this.ran.length || freeWay(this.place.phys, this.pos, 0, 1, 0, 0.8) < 0.8) return false;
      this.startWall(w, true, 0, 0);
      return true;
    }
    const tx = w.nz, tz = -w.nx, along = x * tx + z * tz, k = Math.sign(along);
    if (Math.abs(along) * s < N.wallFrom * 0.75 || (wx * tx + wz * tz) * k < 0.2) return false;
    this.startWall(w, false, tx * k, tz * k);
    return true;
  }
  private startWall(w: Wall, up: boolean, ax: number, az: number): void {
    const first = this.ran.length === 0;
    this.ran.push({ nx: w.nx, nz: w.nz, x: w.x, z: w.z });
    // The rig's left axis is (az, -ax). The surface is opposite its outward normal.
    const side = up ? 0 : Math.sign(ax * w.nz - az * w.nx);
    this.wall = { nx: w.nx, nz: w.nz, x: w.x, z: w.z, up, side, t: 0, far: 0, vy: up ? (2 * N.wallUp) / N.wallUpTime : first ? N.wallLift : Math.min(0, this.vel.y * 0.4), ax, az };
    this.facing = up ? Math.atan2(-w.nx, -w.nz) : Math.atan2(ax, az);
    this.jumpCut = false; this.spent = true;
    this.enter('wallrun');
    this.tell({ type: 'wallrun', up });
  }
  private tickWall(c: Controls, wx: number, wz: number, wl: number): void {
    const r = this.wall!, v = this.vel;
    r.t += DT;
    const hug = 1.2, away = (wx * r.nx + wz * r.nz) * wl;
    const at = findWall(this.place.phys, this.pos, -r.nx, -r.nz, M.bodyRadius + 0.6);
    const jump = c.consume('jump');
    if (jump) return this.leapWall(r, wx, wz, wl);
    // hands first: the top of the wall ends a run up it
    if (this.noHands <= 0 && wl > 0.1) {
      const lip = findLip(this.place.phys, this.pos, r.up ? -r.nx : wx, r.up ? -r.nz : wz, N.handLow, r.up ? N.handReach : N.hangBelow, N.handOut);
      if (lip && !this.noRoom(lip) && (r.up || r.t > 0.15)) return this.catchLip(lip, false);
    }
    if (!at || away > 0.45 || wl < 0.2) return this.endWall(r, !at);
    if (r.up) {
      const vy = r.vy * (1 - (r.t - DT / 2) / N.wallUpTime);
      if (vy <= 0) return this.endWall(r, false);
      this.setVel(-r.nx * hug, vy, -r.nz * hug);
      return;
    }
    // round a tower it turns with the wall
    r.nx = at.nx; r.nz = at.nz; r.x = at.x; r.z = at.z;
    const k = Math.sign(r.ax * r.nz - r.az * r.nx) || 1;
    r.ax = r.nz * k; r.az = -r.nx * k;
    r.vy -= N.wallSink * DT;
    r.far += Math.hypot(v.x, v.z) * DT;
    if (r.far >= N.wallAlong || r.t > 1.3) return this.endWall(r, false);
    const s = damp(Math.max(N.wallFrom, v.x * r.ax + v.z * r.az), N.wallSpeed, 10, DT), gap = at.far - OFF_WALL;
    this.setVel(r.ax * s - r.nx * gap * 8, r.vy, r.az * s - r.nz * gap * 8);
    this.facing = Math.atan2(r.ax, r.az);
    if (freeWay(this.place.phys, this.pos, r.ax, 0, r.az, 0.35) < 0.3) this.endWall(r, false);
  }
  /** off its end he keeps his speed; off its top or let go of, he drops away */
  /** Off the wall he runs on, at this speed (m/s): for a blow that leaves it. For a moment he takes hold of nothing. False: he is on none */
  leaveWall(x: number, y: number, z: number): boolean {
    const r = this.wall;
    if (this.st !== 'wallrun' || !r) return false;
    this.endWall(r, true);
    this.setVel(x, y, z); this.noHands = this.noWall = N.letGoTime;
    return true;
  }
  private endWall(r: WallRun, ranOut: boolean): void {
    this.ran[this.ran.length - 1] = { nx: r.nx, nz: r.nz, x: r.x, z: r.z };
    this.wall = null; this.noWall = 0.12;
    if (!ranOut) { this.vel.x += r.nx * 1.6; this.vel.z += r.nz * 1.6; }
    this.airT = M.jumpCutTime;
    this.enter('move');
  }
  private leapWall(r: WallRun, wx: number, wz: number, wl: number): void {
    const first = this.ran.length === 1, v = this.vel;
    this.ran[this.ran.length - 1] = { nx: r.nx, nz: r.nz, x: r.x, z: r.z };
    this.wall = null; this.noWall = 0.12;
    if (r.up) {
      // from a run up it, the leap is his second jump: on up, or off backwards, as the stick says. Without one he only drops off
      const back = (wx * r.nx + wz * r.nz) * wl > -0.2;
      if (this.airJumps > 0) { this.airJumps--; this.jump(M.airJumpSpeed, false); } else { this.vel.y = Math.min(v.y, 2); this.jumps++; }
      if (back) { v.x = r.nx * N.wallLeapOut * 1.2 + wx * 2; v.z = r.nz * N.wallLeapOut * 1.2 + wz * 2; this.facing = Math.atan2(v.x, v.z); } else { v.x = -r.nx * 1.5; v.z = -r.nz * 1.5; this.noWall = 0; }
    } else {
      const s = Math.max(N.wallSpeed, v.x * r.ax + v.z * r.az);
      this.jump(first ? N.wallLeap : N.wallLeapTired, false);
      v.x = r.ax * s * 0.9 + r.nx * N.wallLeapOut; v.z = r.az * s * 0.9 + r.nz * N.wallLeapOut;
      this.facing = Math.atan2(v.x, v.z);
    }
    this.enter('move');
    this.spent = true;
    this.tell({ type: 'leap' });
  }

  // ---------------------------------------------------------------- the dash in the air, and the dive
  protected override dodgeInAir(wx: number, wz: number, wl: number): boolean {
    if (this.dashLeft > 0 && this.may('airdash') && this.legs && wl > 0.1 && this.stamina >= this.dodgeCost) {
      this.dashLeft--; this.stamina -= this.dodgeCost;
      this.dash = { x: wx, z: wz };
      this.facing = Math.atan2(wx, wz);
      this.enter('airdash');
      this.tell({ type: 'airdash' });
      return true;
    }
    super.dodgeInAir(wx, wz, wl);
    // (never the ground's dodge up here: he has had his)
    return true;
  }
  private tickDash(c: Controls, wx: number, wz: number, wl: number): void {
    const s = N.dashLength / N.dashTime, d = this.dash;
    this.setVel(d.x * s, 0, d.z * s);
    if (this.takeLip(c, d.x, d.z, 1)) return;
    // short of a wall he stops, or goes on along it
    const wall = freeWay(this.place.phys, this.pos, d.x, 0, d.z, s * DT + 0.1) < s * DT + 0.1;
    if (!wall && this.stT < N.dashTime) return;
    this.setVel(d.x * N.dashKeep, 0, d.z * N.dashKeep);
    this.airT = M.jumpCutTime;
    this.enter('move');
    if (wall) this.takeWall(wl > 0.1 ? wx : d.x, wl > 0.1 ? wz : d.z, 1);
  }

  // ---------------------------------------------------------------- marked holds
  private takeHolds(c: Controls, wx: number, wz: number, wl: number): boolean {
    if (this.noHands > 0 || this.vel.y > 5 || !this.may('holds')) return false;
    const deep = this.drop > N.ledgeByItself, h = this.catches.holdAt(this.pos, deep ? N.handOutFalling : N.handOut);
    if (!h) return false;
    if (deep) { if (this.asked <= 0) return false; this.vital.hp = Math.max(1, this.vital.hp - N.ledgeCost * this.vital.max); this.tell({ type: 'catch', wrench: true }); }
    else if (wl < 0.1 || -(wx * h.nx + wz * h.nz) < 0.3) return false;
    void c;
    this.startClimb(h);
    return true;
  }
  /** on marked holds: how fast up and across (m/s), and what it costs him (stamina a second) */
  protected get climbPace(): { up: number; side: number; cost: number } { return { up: N.climbSpeed, side: N.climbSide, cost: N.climbCost }; }
  private startClimb(h: HoldFace): void {
    this.slid = h.slides ?? 0; this.hold = h; this.wall = null; this.grounded = false; this.sprinting = false;
    this.facing = Math.atan2(-h.nx, -h.nz);
    this.setVel(0, 0, 0);
    this.rested(this.pos.y);
    this.enter('climb');
    this.tell({ type: 'grab' });
  }
  /** m a wet rope still gives under him */ private slid = 0;
  private tickClimb(c: Controls, look: Look, wx: number, wz: number, wl: number): void {
    if (!this.catches.holds.includes(this.hold!)) return this.letGo(this.hold!.nx, this.hold!.nz);
    const h = this.hold!, p = this.pos, phys = this.place.phys, tx = h.nz, tz = -h.nx, its = this.climbPace, pace = { up: its.up * this.climbs, side: its.side * this.climbs, cost: its.cost };
    if (c.consume('jump')) return this.leapOff(h.nx, h.nz, wx, wz);
    if (c.consume('dodge')) return this.letGo(h.nx, h.nz);
    if (this.stamina <= 0) { this.letGo(h.nx, h.nz); this.tell({ type: 'slip' }); return; }
    // stick up is up; across is across as the camera sees the wall
    const right = Math.cos(look.yaw) * tx - Math.sin(look.yaw) * tz;
    let up = c.move.y, across = c.move.x * (right < 0 ? -1 : 1);
    const l = Math.hypot(up, across);
    if (l > 1) { up /= l; across /= l; }
    if (wl < 0.15 || this.slid > 0) up = across = 0;
    const side = (p.x - h.x) * tx + (p.z - h.z) * tz, room = Math.max(0, h.half - 0.3);
    let dy = up * pace.up * DT;
    const ds = clamp(side + across * pace.side * DT, -room, room);
    if (dy > 0) {
      // over the top of the holds: a lip, and he is up
      const lip = findLip(phys, p, -h.nx, -h.nz, N.handLow, N.hangDrop + 0.1, N.handOut);
      if (lip?.stand) { this.hold = null; this.lip = lip; return this.goOver(N.mantleTime); }
      dy = Math.min(dy, Math.max(0, h.y1 - 1.7 - p.y), freeWay(phys, p, 0, 1, 0, dy + 0.05));
    } else if (dy < 0) {
      const foot = phys.sweepBall(M.bodyRadius - 0.05, p.x, p.y + M.bodyRadius, p.z, 0, -1, 0, -dy + 0.1);
      if (foot < -dy + 0.08 || p.y + dy < h.y0 - 0.3) { this.letGo(); this.noHands = 0.1; this.vel.y = -1; return; }
    }
    if (this.slid > 0) { const by = Math.min(this.slid, h.slides! / 0.2 * DT); this.slid -= by; dy = p.y - by > h.y0 && phys.sweepBall(M.bodyRadius - 0.05, p.x, p.y + M.bodyRadius, p.z, 0, -1, 0, by + 0.1) > by + 0.08 ? -by : 0; }
    const k = Math.min(1, this.stT / 0.12), x = h.x + tx * ds + h.nx * OFF_WALL, z = h.z + tz * ds + h.nz * OFF_WALL;
    const was = { ...p };
    this.put(lerp(p.x, x, k), p.y + dy, lerp(p.z, z, k));
    this.setVel((p.x - was.x) / DT, dy / DT, (p.z - was.z) / DT);
    this.facing = Math.atan2(-h.nx, -h.nz);
    if (Math.abs(dy) > 1e-5 || Math.abs(ds - side) > 1e-5) this.stamina -= pace.cost * DT;
  }

  // ---------------------------------------------------------------- flying
  /** he flies wherever he looks: up, on and down, as long as he likes. It is the umbrella that carries him (`glide`), so no unseen edge holds him either */
  flies = false; /** he goes wherever he likes: nothing unseen holds him, he walks and leaps off any edge, and a fall that would kill him opens his umbrella by itself (game.ts: in the free city) */ roams = false; protected override get unheld(): boolean { return this.roams; }
  /** he has let himself go: it sets him down softly from any height, and costs no breath */ private softly = false;
  /** the water he swam in when he took to the air: until he is over it, it does not have him back */ private outOf: Water | null = null;
  fly(on = !this.flies): void {
    if (this.dead || on === this.flies) return; this.flies = on; this.softly = !on && !this.grounded; this.outOf = on && this.st === 'swim' ? this.water : null; if (!on) return;
    this.wall = null; this.lip = null; this.hold = null; this.water = null; this.zip = null; this.vault = null; this.down = null; this.last = null; this.ending = null; this.sprinting = false;
    if (this.grounded || this.outOf) this.setVel(this.vel.x, N.flyRise, this.vel.z); this.grounded = false; this.fall.held(this.pos.y); this.enter('glide');
  }
  /** the world's four sides (m from its middle): he slides along them, on foot, on a wall or in the air, and is never set back */
  within(side: number): void {
    const p = this.pos, x = clamp(p.x, -side, side), z = clamp(p.z, -side, side); if (x === p.x && z === p.z) return;
    if (x !== p.x) this.vel.x = 0; if (z !== p.z) this.vel.z = 0; p.x = x; p.z = z; this.place.phys.teleport(this.cap, x, p.y + this.middle, z);
  }
  private tickFly(c: Controls, look: Look, wx: number, wz: number, wl: number): void {
    // (the lens looks down on him a little by itself: near level is level)
    const p = look.pitch, tilt = Math.sign(p) * Math.max(0, Math.abs(p) - (N.flyLevel * Math.PI) / 180), on = c.move.y, speed = c.isHeld('dodge') ? N.flyFast : N.flySpeed, flat = Math.cos(tilt), v = this.vel;
    let x = -Math.sin(look.yaw) * flat * on + Math.cos(look.yaw) * c.move.x, y = Math.sin(tilt) * on + (c.isHeld('jump') ? 1 : 0), z = -Math.cos(look.yaw) * flat * on - Math.sin(look.yaw) * c.move.x;
    const l = Math.hypot(x, y, z); if (l > 1) { x /= l; y /= l; z /= l; }
    c.consume('jump', 1); c.consume('dodge', 1);
    if (this.outOf && (this.pos.y > this.outOf.top || this.stT > N.flyOut)) this.outOf = null;
    const rises = this.stT < N.flyOff || !!this.outOf; v.x = damp(v.x, x * speed, N.flyTurn, DT); v.z = damp(v.z, z * speed, N.flyTurn, DT); v.y = rises ? Math.max(v.y, N.flyRise) : damp(v.y, y * speed, N.flyTurn, DT);
    // (the cube has a lid and four sides)
    const q = this.pos; if (q.y > N.flyTop && v.y > 0) v.y = 0; if (q.y < N.flyFloor && v.y < 2) v.y = 2; if (Math.abs(q.x) > N.flySide && v.x * q.x > 0) v.x = 0; if (Math.abs(q.z) > N.flySide && v.z * q.z > 0) v.z = 0;
    if (wl > 0.1) this.face(wx, wz, M.glideTurn * 2);
  }
  /** after every tick: a blow or a shove takes nobody out of the air to his death */
  private stillFlies(): void {
    if (this.dead || this.grounded || this.st === 'swim') { this.flies = this.softly = false; this.outOf = null; return; }
    if ((this.flies || this.softly) && this.st !== 'glide' && this.st !== 'hang' && this.st !== 'mantle' && this.st !== 'zip' && this.st !== 'vault') this.enter('glide');
    if (this.flies || this.softly) this.stamina = Math.max(this.stamina, 20);
  }

  // ---------------------------------------------------------------- the umbrella
  private get canOpen(): boolean { return this.umbrella && this.may('glide') && (this.stamina > 5 || this.last !== null); }
  /** He has already asked to ride the wind. Open on reaching the
   * updraft, subject to the same restrictions as a falling jump hold. */
  takeWind(c: Controls): boolean {
    if (this.st !== 'move' || this.grounded || !this.canOpen || this.airT < M.glideAir || this.vel.y >= 1.5) return false;
    if (this.place.updraft(this.pos) <= 0) return false;
    this.startGlide(c);
    return true;
  }
  protected override startGlide(c: Controls): void {
    c.consume('jump', 1); // the press that opened it must not fold it
    this.openingDive = this.st === 'dive' && !!this.place.rising(this.pos)?.plunge;
    this.late = this.stamina <= 5;
    this.sprinting = false;
    this.enter('glide');
  }
  protected override tickGlide(c: Controls, look: Look, wx: number, wz: number, wl: number): void {
    if (this.flies) return this.tickFly(c, look, wx, wz, wl);
    if (this.softly) { this.steer(wx * wl, wz * wl, M.glideSpeed, N.flyTurn); this.vel.y = damp(this.vel.y, this.airUnder() > N.flyNear ? -N.flySinks : -N.flyLands, N.flyTurn, DT); if (wl > 0.1) this.face(wx, wz, M.glideTurn * 2); c.consume('jump', 1); return; }
    const was = this.vel.y;
    // (it lands him, no more: an empty bar does not fold it again)
    if (this.late) this.stamina = Math.max(this.stamina, 0.5);
    super.tickGlide(c, look, wx, wz, wl);
    if (this.late) { const s = Math.hypot(this.vel.x, this.vel.z), k = s > N.umbrellaLate ? N.umbrellaLate / s : 1; this.vel.x *= k; this.vel.z *= k; }
    if (this.st === 'glide' && this.openingDive) {
      const air = this.place.rising(this.pos);
      if (air?.plunge) {
        // While he is reaching, only his body meets the oncoming air.
        // Blend into the ordinary updraft response as the disc spreads.
        const speed = clamp((air.lift - was) / M.topSpeed, 0, 1);
        const body = was - M.gravityDown * (1 - speed * speed) * DT;
        const held = Math.min(this.vel.y, was + M.diveAccel * DT);
        this.vel.y = lerp(body, held, openingArea(this.stT));
        if (this.stT > .32 && this.vel.y >= -M.glideOpen) this.openingDive = false;
        return;
      }
      this.openingDive = false;
    }
    // it does not stop a fall at once: it takes hold
    if (was < -M.glideOpen && (this.st === 'glide' || !this.place.rising(this.pos)?.plunge)) this.vel.y = Math.min(-M.glideOpen, was + N.umbrellaBrake * DT);
  }
  protected override startDive(): void {
    const speed = this.vel.y;
    super.startDive();
    // Keep the column's momentum when he folds. The push off the
    // handle is small enough for the first few steps still to rise.
    if (this.place.rising(this.pos)?.plunge) this.vel.y = speed - M.diveStart * (1 - Math.exp(-12 * DT));
  }
  protected override tickDive(c: Controls, wx: number, wz: number, wl: number): void {
    if (c.consume('jump')) this.asked = N.ledgePress;
    if (this.asked > 0) { this.asked = 0; if (this.canOpen) return this.startGlide(c); return this.enter('move'); }
    const was = this.vel.y;
    super.tickDive(c, wx, wz, wl);
    const air = this.place.rising(this.pos);
    if (air?.plunge && this.st === 'dive') {
      // Half the column speed reaches his folded silhouette. Ease
      // toward terminal velocity before hitting the city speed limit.
      this.vel.y = Math.max(this.vel.y, damp(was, air.lift * .5 - M.topSpeed, 20, DT));
    }
  }

  // ---------------------------------------------------------------- the hook
  /** In his last moment any hold he could reach is marked, wherever he looks. */
  protected override aimHook(look: Look): void {
    super.aimHook(look);
    if (!this.may('hook')) { this.hook = null; return; }
    if (this.hook || !this.last || this.st === 'zip' || this.st === 'vault') return;
    const eye = this.eye, cp = Math.cos(look.pitch), f = { x: -Math.sin(look.yaw) * cp, y: Math.sin(look.pitch), z: -Math.cos(look.yaw) * cp };
    let best: Anchor | null = null, most = -Infinity;
    for (const a of [...this.place.anchors.near(eye, this.hookReach), ...this.moreHooks(eye)]) {
      const dx = a.x - eye.x, dy = a.y - eye.y, dz = a.z - eye.z, d = Math.hypot(dx, dy, dz);
      if (d < M.grappleMin || d > this.hookReach || (this.canHook && !this.canHook(a)) || !this.lineClear(eye, a)) continue;
      const s = (dx * f.x + dy * f.y + dz * f.z) / d - d / this.hookReach;
      if (s > most) { most = s; best = a; }
    }
    this.hook = best;
  }
  override hookTo(a: Anchor): void { this.wall = null; this.lip = null; this.hold = null; super.hookTo(a); }

  // ---------------------------------------------------------------- deep water
  /** where he last fell into water, and from how high. A new one each time */
  plunge: { readonly at: Vec; readonly drop: number } | null = null;
  private startSwim(w: Water): void {
    const drop = this.drop;
    this.water = w; this.wall = null; this.zip = null; this.vault = null; this.sprinting = false;
    this.vel.x *= 0.4; this.vel.z *= 0.4;
    this.drift = 0; this.plunge = { at: { x: this.pos.x, y: w.top, z: this.pos.z }, drop };
    this.enter('swim');
    this.tell({ type: 'splash', water: w, drop });
  }
  private tickSwim(wx: number, wz: number, wl: number): void {
    const p = this.pos, v = this.vel, on = Catches.wets(this.water!, p) ? this.water! : this.catches.water(p);
    // (out of one stretch of a river into the next he swims on)
    if (!on || (on !== this.water && !Catches.deep(on))) { this.water = null; return this.enter('move'); }
    const w = this.water = on;
    // down as far as the fall takes him, never to the bottom; then up
    // (out of a long fall he stays down a moment, as deep as there is water, but not on the ground: it would hold him)
    const under = this.stT < N.swimUnder * Math.min(1, (this.plunge?.drop ?? 0) / 40), deep = under ? Math.max(N.swimDeep, Math.min(N.swimDeep + 1.6, w.top - w.floor - 0.5)) : N.swimDeep, want = clamp((w.top - deep - p.y) * 2.6, -2, 2.6);
    v.y = v.y < -4 ? Math.max(damp(v.y, 0, 9, DT), -(p.y - w.floor - 0.1) * 8) : damp(v.y, want, 5, DT);
    // (off the ground he pushes himself: slower than this, the snap to the floor has him back every tick, and he never comes up)
    if (want > 0 && p.y < w.floor + 0.4) v.y = Math.max(v.y, 1.6);
    // left alone he makes for the nearest way out
    this.drift = wl > 0.1 ? 0 : this.drift + DT;
    let x = wx * wl, z = wz * wl;
    if (this.drift > 0.3 && v.y > -1) {
      const out = this.wayOut(w), dx = out.x - p.x, dz = out.z - p.z, d = Math.hypot(dx, dz) || 1;
      x = dx / d; z = dz / d;
    }
    this.steer(x, z, N.swimSpeed, 5);
    const l = Math.hypot(x, z);
    if (l > 0.1) this.face(x / l, z / l, 6);
    if (l < 0.1 || p.y < w.top - N.swimDeep - 0.5) return;
    const lip = findLip(this.place.phys, p, x / l, z / l, N.handLow, w.top + N.swimOut - p.y, N.handOut);
    if (lip?.stand && lip.y > w.top - 0.3) { this.water = null; this.lip = lip; this.facing = Math.atan2(-lip.nx, -lip.nz); this.setVel(0, 0, 0); this.goOver(N.mantleTime * (1.4 + 0.5 * Math.max(0, lip.y - w.top - 0.6))); this.tell({ type: 'catch', wrench: false }); }
  }
  private wayOut(w: Water): { x: number; z: number } {
    const p = this.pos;
    if (w.outs?.length) return w.outs.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a));
    const q = intoWater(w, p.x, p.z), side = (x: number, z: number, d: number) => ({ ...outOfWater(w, x, z), d });
    const sides = [side(w.x0 - 1, q.z, q.x - w.x0), side(w.x1 + 1, q.z, w.x1 - q.x), side(q.x, w.z0 - 1, q.z - w.z0), side(q.x, w.z1 + 1, w.z1 - q.z)];
    // (where the next stretch of the river begins there is no bank)
    const banks = sides.filter((s) => !this.catches.water({ x: s.x, y: p.y, z: s.z }));
    return (banks.length ? banks : sides).reduce((a, b) => (b.d < a.d ? b : a));
  }
}
