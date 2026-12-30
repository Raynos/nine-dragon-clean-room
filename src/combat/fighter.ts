// The Courier in a fight: swings, bolts, the hook on a foe, drop strikes, and being hit. It wraps the Mover:
// each tick it reads the buttons first, hands the Mover what is left of them, and drives it for a lunge, a
// shove or a drop. Every number is in data.ts.
//
// Responsive first: a press made too early waits (RULES.buffer), a dodge cancels nearly anything, a jump
// anything after the blow, and a swing turns to a foe near the stick by itself.
import { BARE, PERKS, type RewardId, type Worn } from '../game/items';
import type { Arc } from '../bow/arc';
import type { Controls, Look, Mover, MoveAction } from '../actors/mover';
import type { Anchor, Vec } from '../core/hook';
import type { Action } from '../core/input';
import { angDiff, clamp, TAU } from '../core/rng';
import type { Attack } from '../foes/data';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { bite, foeHit, heroHit, heroHp } from './balance';
import { COUNTER, FINISHER, isRanged, MELEE_IDS, RANGED_IDS, RULES, WEAPONS, weaponLevel, type Melee, type MeleeId, type Move, type Ranged, type RangedId, type WeaponId } from './data';
import { eased, fullFor, spared } from './ease';
import { tellLive, type Hit, type Tell, type WallStrike } from './events';
import type { Fight } from './fight';
import { fallWay, HURT, reactionTo, type Reaction } from './hurt';
import { fullMagazines, readWeapons, type WeaponSave } from './loadout';
import { CHASE, FLIGHT, grabbable, launchable, LIFT, SPIKE, THROW } from './techniques';
import { COOLDOWNS, SKILLS, TECHNIQUES, Techniques, type SkillId } from './skills';

/** what a fight reads of the sticks and buttons: core/input.ts, or a bot */
export interface FightControls {
  move: { x: number; y: number };
  isHeld(a: Action): boolean;
  heldFor(a: Action): number;
  consume(a: Action, buffer?: number): boolean;
  /** Distinguish a real trigger release from loss of focus or cancellation. */
  consumeRelease?(a: Action): number;
}

const DT = M.tick;
/** Runner can carry a clean landing into the next light cut, for up to this long (s) and this much farther (m). */
const PURSUIT = { window: .85, far: 1.4 };
const rad = (deg: number) => (deg / 360) * TAU;
/** after the hit he still goes on for this long (s), from this share of the pace he came in with down to none */
const GLIDE = 0.1, KEEPS = 0.3;
/**
 * The step in: `far` metres, fast off the mark, braking into the blow and through it, so that the weight arrives with the
 * blade instead of stopping dead under it. `t` seconds into it, of the `over` until the blow lands. The ticks of it add
 * up to `far`.
 */
export function stepPace(far: number, t: number, over: number): number {
  const n = Math.max(1, Math.round(over / DT)), g = Math.round(GLIDE / DT), at = Math.round(t / DT);
  const share = (i: number) => (i < 0 ? 0 : i < n ? 1 - (1 - KEEPS) * (i / n) ** 2 : i < n + g ? KEEPS * (1 - (i - n + 1) / (g + 1)) : 0);
  let sum = 0;
  for (let i = 0; i < n + g; i++) sum += share(i);
  return (far * share(at)) / (sum * DT);
}

type Reply = 'parry' | 'dodge' | 'jump';
/** is that an answer to this blow? What is written on it goes first; else as with every blow: nothing heavy can be parried, only what is low goes under a jump */
const helps = (a: Attack, by: Reply): boolean => a.does ? a.does === by || (a.does === 'hold' && by === 'parry') : a.mul > 0 && (by === 'dodge' || (by === 'parry' ? !a.heavy : !!a.low));
export class Fighter {
  private readonly arts = new Techniques();
  readonly cooldowns = this.arts.left;
  get skills() {
    return COOLDOWNS.filter((id) => this.skilled >= SKILLS[id].level).map((id) => ({ ...SKILLS[id], left: this.cooldowns[id] }));
  }
  /** The level he has truly reached, where he fights at a lower one (an earlier mission, src/zone/haul.ts): what he has learnt stays his. 0: his level here is his own */
  learnt = 0;
  /** what his skills go by */
  get skilled(): number { return Math.max(this.level, this.learnt); }
  get ultimate() { return this.skilled < SKILLS.ultimate.level ? null : { ...SKILLS.ultimate, charge: this.arts.charge }; }
  useSkill(id: SkillId): boolean {
    if (!this.alive || this.fight.boss.holds || this.paired || !this.arts.ready(id, this.skilled)) return false;
    this.arts.queue(id, RULES.buffer);
    return true;
  }
  hp: number;
  maxHp: number;
  melee: MeleeId = 'jian';
  ranged: RangedId = 'crossbow';
  /** Attached by the city's Haul. Other games keep their own loadout. */
  arc?: Arc;
  /** The unobstructed eye-level view can sight a free cut across a sidestep. */
  eyeLevel = false;
  /** which hand is up */
  drawn: 'melee' | 'ranged' = 'melee';
  /** 0 third person .. 1 first person, and 0 .. 1 down the sights */
  fp = 0;
  sights = 0;
  aiming = false;
  private magazines = fullMagazines();
  get ammo(): number { return this.magazines[this.ranged]; }
  set ammo(value: number) { this.magazines[this.ranged] = value; }
  reloading = 0;
  charge = 0;
  /** the swing it is in */
  act: {
    move: Move; weapon: WeaponId; t: number; yaw: number; lunge: number;
    /** s the step in takes before the swing's own clock starts */ late: number;
    hit: Set<Foe>; arc: number; kill?: Foe; grab?: Foe; cast?: number;
    /** this stroke already hit a surface */ checked?: boolean;
    /** where the blade met the face ahead */ wall?: { at:Vec; rim:boolean };
    /** A free cut at eye level. The step and the swing have separate bearings. */
    step?:number; pitch?:number;
  } | null = null;
  get paired(): Foe | undefined {
    const a = this.act;
    return a?.kill ?? (a && !a.hit.size ? a.grab : undefined);
  }
  airTarget: Foe | null = null;
  get follow(): 'Chase' | 'Slam' | null { return this.airTarget ? this.airSwings ? 'Slam' : 'Chase' : null; }
  /** whom the next press finishes; seconds left in which it is a counter; and the blade held up to turn a blow aside (s left) */
  finish: Foe | null = null;
  counter = 0;
  /** whose blow it was, if he stood close */ private met: Foe | null = null;
  parrying = 0;
  /** coming down on somebody */
  plunge: { from: number; foe: Foe | null; t: number } | null = null;
  /** the foe the next tap of the hook takes, when that beats every anchor */
  hookFoe: Foe | null = null;
  /** the foe the crosshair leans to */
  aimFoe: Foe | null = null;
  /** seconds left of the harder cut a slipped blow earns */
  edge = 0;
  alive = true;
  /** seconds until the hook takes a foe again (it takes anchors all the while) */
  hookCool = 0;

  private chain = 0;
  private chainT = 0;
  private held = false;
  private queued: 'attack' | 'heavy' | 'launch' | null = null;
  private landT = 0;
  private flinch = 0;
  private mercy = 0;
  /** on the ground, so long, and which way he lies; null on his feet */
  floored: { t: number; way: ReturnType<typeof fallWay> } | null = null;
  /** what is in his hand in place of the blade he has drawn: half a sword, or nothing (src/kit/less.ts); null: the blade */
  instead: (Melee & { counter?: Move; bare?: boolean }) | null = null;
  /** a dodge pressed while a blow held him */
  private slipping = false;
  private cool = 0;
  private shove: { x: number; z: number; t: number; /** he stands when it is over, and does not run on */ stops?: boolean } | null = null;
  private airSwings = 0;
  private quiet = 0;
  private spread = 0;

  constructor(private readonly fight: Fight, readonly hero: Mover, public level: number, public tier: number, readonly stackKit = false) {
    this.hp = this.maxHp = heroHp(level);
    hero.dodgeScale = 1;
    hero.moreHooks = (eye) => this.foeHooks(eye);
  }

  private meal = { health: 0, breath: 0, hits: 0 };
  /** what a good meal gives, in parts of a whole (src/life/meal.ts): more health, breath sooner back, harder blows. He keeps his share of health */
  get fed(): Readonly<{ health: number; breath: number; hits: number }> { return this.meal; }
  set fed(to: Readonly<{ health: number; breath: number; hits: number }>) {
    const was = this.meal.health;
    this.meal = { ...to };
    if (to.health !== was) this.grow(this.level, this.tier);
  }
  get weapon(): Melee | Ranged { return WEAPONS[this.drawn === 'melee' ? this.melee : this.ranged]; }
  has(w: WeaponId): boolean {
    if (this.arc && isRanged(w)) return w === 'crossbow' && this.arc.available;
    return this.level >= weaponLevel(w, this.stackKit);
  }
  keepWeapons(): WeaponSave { return { melee: this.melee, ranged: this.ranged, drawn: this.drawn, ammo: { ...this.magazines } }; }
  restoreWeapons(value: unknown): void {
    const kit = readWeapons(value, this.level, this.stackKit);
    this.melee = kit.melee; this.ranged = kit.ranged; this.drawn = kit.drawn;
    this.magazines = kit.ammo;
    this.reloading = 0; this.charge = 0; this.aiming = false;
  }
  get eye(): Vec { const p = this.hero.pos; return { x: p.x, y: p.y + RULES.eyeHeight, z: p.z }; }
  get down(): boolean { return !this.alive; }
  /** nothing can land now */
  get safe(): boolean { return this.plunge !== null || this.landT > 0 || !!this.act?.kill || (this.hero.dodging >= 0 && this.hero.dodging < RULES.dodgeSafe); }

  /** the right answer he has given to a blow: it holds until that blow is over (RULES.sure) */
  private sure: { tell: Tell; by: Reply } | null = null;
  private up = false;
  /** the next blow, near enough, that is answered so */
  private asks(by: Reply): Tell | null {
    // (what comes from where he does not look has no sign over it that he could answer: that is for the Listen, moves/arts/stop.ts)
    // (under a scene's own rules the sign names no key unless the blow does: a false one of Sung's takes whoever answers it. Her whole row is one blow, struck with the first, and the next still comes)
    const { moves } = this.fight, own = !!moves && moves.fences === undefined && !('knows' in moves);
    let next: Tell | null = null;
    for (const t of this.fight.director.tells) { if ((!t.struck || t.strikeAt > this.fight.time) && !t.done && !t.cancelled && (t.attack.does || (!own && !(t.attack as { unseen?: boolean }).unseen && this.fight.inView(t.foe))) && helps(t.attack, by) && t.strikeAt - this.fight.time <= RULES.sure && (!next || t.strikeAt < next.strikeAt)) next = t; }
    return next;
  }
  private replies(by: Reply): void { const tell = this.asks(by); if (tell) this.sure = { tell, by }; }
  private keeps(): void {
    const h = this.hero, up = !h.grounded && h.vel.y > 0;
    if (h.dodging >= 0 && h.dodging < 2 * DT) this.replies('dodge'); else if (up && !this.up) this.replies('jump');
    this.up = up;
    const { sure } = this; if (!sure) return;
    if (sure.tell.cancelled || !tellLive(sure.tell)) this.sure = null; else if (sure.by === 'parry') this.parrying = Math.max(this.parrying, 2 * DT);
  }

  private parryRest = 0;
  private guardedAt = -Infinity;
  private planted = false;
  private vaulting = false;
  private pursuitUntil = 0;
  private free(): boolean { return this.flinch <= 0 && !this.floored && !this.plunge && this.landT <= 0 && this.alive; }

  // ---------------------------------------------------------------- before the Mover
  before(c: FightControls, look: Look): Controls {
    const h = this.hero;
    this.vaulting = h.st === 'vault' && !h.grounded && this.worn.fit === 'runner';
    this.arts.tick(DT);
    this.flinch -= DT; this.mercy -= DT; this.cool -= DT; this.hookCool -= DT; this.edge -= DT; this.landT -= DT; this.parrying -= DT; this.parryRest -= DT; this.counter -= DT; this.chainT += DT; this.quiet += DT;
    this.keeps();
    if (this.floored && ((this.floored.t += DT) >= HURT.down || h.st === 'dodge')) this.floored = null;
    if (h.grounded) {
      if (this.airSwings) this.airTarget = null;
      this.airSwings = 0;
    }
    if (this.quiet > RULES.restAfter && this.alive && !this.fight.fighting) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * RULES.restRate * DT);
    if (h.st === 'dodge' || h.st === 'zip') { this.act = null; this.airTarget = null; }
    const t = this.airTarget;
    if (t && (t.st !== 'air' || t.gone || Math.hypot(t.pos.x - h.pos.x, t.pos.z - h.pos.z) > FLIGHT.chaseRange || !this.fight.clear(this.eye, t.chest))) this.airTarget = null;
    // The reflected shot can stop the picture a second time when it hits.
    // Keep a cut pressed under that guard, as for a blade already in motion.
    const replying = this.counter > 0 && !this.met && h.grounded && h.st === 'move' && this.drawn === 'melee' && this.free();
    if (!this.act && !replying) this.queued = null;
    this.arc?.before();
    if (!this.alive) return STILL;
    if (this.fed.breath && h.st !== 'dodge' && h.st !== 'glide') h.stamina = Math.min(M.staminaMax, h.stamina + M.staminaRegen * this.fed.breath * DT);

    if (!this.paired) this.swap(c);
    for (const id of TECHNIQUES) if (c.consume(id, RULES.buffer)) this.useSkill(id);
    const sy = Math.sin(look.yaw), cy = Math.cos(look.yaw), wx = -sy * c.move.y + cy * c.move.x, wz = -cy * c.move.y - sy * c.move.x;
    const stick = Math.hypot(wx, wz) > 0.3 ? Math.atan2(wx, wz) : null;

    if (this.plunge) this.tickPlunge();
    else if (this.free() && (h.st === 'move' || h.st === 'glide' || h.st === 'dive')) {
      this.sights = clamp(this.sights + (this.aiming ? DT : -DT) / RULES.aimTime, 0, 1);
      if (!this.startSkill(stick)) {
        if (this.drawn === 'ranged') this.tickRanged(c, look); else this.tickMelee(c, stick);
      }
    }
    const toward = this.drawn === 'ranged' && h.st !== 'glide' && h.st !== 'dive' ? 1 : 0;
    this.fp = clamp(this.fp + (toward ? DT : -DT) / RULES.drawTime, 0, 1);

    this.tickAct(stick !== null);
    if (this.shove) {
      this.shove.t -= DT;
      h.drive(this.shove.x, this.shove.z);
      if (this.shove.t <= 0) { if (this.shove.stops) h.drive(0, 0); this.shove = null; }
    }
    return this.pass(c);
  }

  /** the buttons and the stick, less what the fight has taken */
  private pass(c: FightControls): Controls {
    const held = this.plunge !== null || this.shove !== null || this.flinch > 0 || this.floored !== null || this.landT > 0 || this.act !== null || this.parrying > 0;
    const a = this.act, t = a?.t ?? 0;
    const struck = !a || t >= a.move.wind + a.move.active;
    const may = (b: MoveAction): boolean => {
      if (this.plunge || this.landT > RULES.dropEnd / 2 || this.paired) return false;
      if (this.floored && (b !== 'dodge' || this.floored.t < HURT.roll)) return false;
      if (b === 'dodge') return this.flinch <= 0 && !(a?.move.commit && !this.asks('dodge')?.attack.does && t >= a.move.commit[0] && t < a.move.commit[1]);
      return this.flinch <= 0 && (struck || (b === 'jump' && !!this.asks('jump')?.attack.does));
    };
    // Out of a cut or a parry he dodges the way the stick points. (It was taken from him until the act was over, and the dodge
    // with no stick to go by went straight back, whatever he had pressed.)
    if (held && !this.slipping && this.hero.st === 'move' && this.hero.stamina >= this.hero.dodgeCost && may('dodge')) this.slipping = c.consume('dodge', RULES.buffer);
    const k = held && !this.slipping ? 0 : this.aiming ? RULES.aimPace : 1;
    return {
      move: { x: c.move.x * k, y: c.move.y * k },
      isHeld: (b) => c.isHeld(b),
      heldFor: (b) => c.heldFor(b),
      consume: (b, buffer = 0) => {
        if (!may(b)) return false;
        if (b === 'dodge' && this.slipping) { this.slipping = false; this.act = null; return true; }
        if (!c.consume(b, Math.max(buffer, b === 'grapple' ? 0.16 : RULES.buffer))) return false;
        if (b !== 'grapple') this.act = null;
        return true;
      },
    };
  }

  // ---------------------------------------------------------------- after the Mover
  after(look: Look): void {
    const h = this.hero;
    this.arc?.after();
    // An early release never vaulted. A fall, a dodge or a rough landing
    // spends the opportunity. Standing still after a hook never moves Tao.
    if (!h.grounded || h.st !== 'move' || !this.free() || this.drawn !== 'melee' || this.instead || this.fight.boss.holds) this.pursuitUntil = 0;
    else if (this.vaulting) this.pursuitUntil = this.fight.time + PURSUIT.window;
    if (this.act) h.facing += angDiff(h.facing, this.act.yaw) * RULES.turnIn; // (his body comes round in four or five ticks; the cut itself goes where it was aimed)
    else if (this.drawn === 'ranged' && this.fp > 0.5 && h.st === 'move') h.facing = look.yaw + Math.PI;
    const id = h.hook?.id;
    this.hookFoe = id?.startsWith('foe-') ? this.fight.foes.find((f) => `foe-${f.id}` === id) ?? null : null;
    if (this.plunge && h.grounded) this.slam();
    this.finish = this.instead?.bare || this.worn.fit === 'arc' ? null : this.ripe();
  }

  // ---------------------------------------------------------------- weapons in hand
  private draw(to: 'melee' | 'ranged'): void {
    if (to === 'ranged' && !this.has(this.ranged)) { this.arc?.explain(); return; }
    if (to === 'melee') this.arc?.cancel();
    this.drawn = to; this.act = null; this.chain = 0; this.aiming = false; this.charge = 0;
    this.airTarget = null; this.queued = null; this.aimFoe = null;
    this.fight.emit({ type: 'draw', weapon: this.weapon.id });
  }
  private swap(c: FightControls): void {
    const act = this.act;
    if (act?.move === WEAPONS.guandao.heavy && act.t < act.move.next) return;
    if (c.consume('holster')) this.draw(this.drawn === 'melee' ? 'ranged' : 'melee');
    if (c.consume('nextRanged') && !this.arc && this.has('crossbow')) {
      if (this.drawn === 'melee') this.draw('ranged');
      else {
        const next = this.nextWeapon(RANGED_IDS, this.ranged);
        if (next !== this.ranged) { this.ranged = next; this.reloading = 0; this.draw('ranged'); }
      }
    }
    if (c.consume('nextMelee')) {
      if (this.drawn === 'melee') this.melee = this.nextWeapon(MELEE_IDS, this.melee);
      this.draw('melee');
    }
  }
  private nextWeapon<Id extends WeaponId>(list: readonly Id[], using: Id): Id {
    const i = list.indexOf(using);
    for (let n = 1; n < list.length; n++) {
      const id = list[(i + n) % list.length];
      if (this.has(id)) return id;
    }
    return using;
  }

  // ---------------------------------------------------------------- melee
  private startSkill(stick: number | null): boolean {
    const id = this.arts.queued, h = this.hero;
    if (!id || !h.grounded || h.st !== 'move' || this.parrying > 0 || this.paired || this.fight.boss.holds) return false;
    if ((this.act && this.act.t < this.act.move.next) || !this.arts.ready(id, this.skilled)) return false;
    const { move } = SKILLS[id], p = h.pos;
    let chosen: Foe | null = null;
    if (id === 'reversal') {
      chosen = this.target(move.lunge, stick);
      if (!chosen || !chosen.grounded || Math.abs(chosen.pos.y - p.y) > 0.6 || !this.fight.clear(this.eye, chosen.chest)) return false;
      const x = chosen.pos.x - p.x, z = chosen.pos.z - p.z, d = Math.hypot(x, z);
      if (d > move.lunge || !this.room(Math.atan2(x, z), d + move.through!)) return false;
    }
    if (this.drawn === 'ranged') this.draw('melee');
    this.arts.spend(id);
    this.airTarget = null; this.chain = 0; this.counter = 0;
    this.swing(WEAPONS[this.melee], move, stick, chosen);
    if (chosen) this.fight.emit({ type: 'reel', foe: chosen });
    return true;
  }
  /** In grappling range, a stagger or charging rush takes priority over an anchor behind it. */
  get grab(): Foe | null {
    if (!this.free() || this.drawn !== 'melee' || this.hero.st !== 'move' || !this.hero.grounded || this.paired || this.parrying > 0) return null;
    const p = this.hero.pos;
    let chosen: Foe | null = null, best = Infinity;
    for (const f of this.fight.foes) {
      if (!grabbable(f, this.level) || Math.abs(f.pos.y - p.y) > 0.65) continue;
      const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z);
      if (d >= best || d - f.kind.radius > FLIGHT.grabRange || this.fight.hidden(f) || !this.fight.clear(this.eye, f.chest)) continue;
      const step = d - RULES.pairDistance;
      if (!this.room(Math.atan2(f.pos.x - p.x, f.pos.z - p.z) + (step < 0 ? Math.PI : 0), Math.abs(step))) continue;
      best = d; chosen = f;
    }
    return chosen;
  }
  private cast(f: Foe, stick: number | null): void {
    const p = this.hero.pos, yaw = Math.atan2(f.pos.x - p.x, f.pos.z - p.z);
    f.hold(0); // cancel its wind-up, then the pairing holds it until release
    this.chain = 0; this.queued = null; this.counter = 0;
    this.act = { move: THROW, weapon: this.melee, t: 0, late: 0, yaw, lunge: 0, hit: new Set(), arc: THROW.arc, grab: f, cast: stick ?? yaw };
    this.fight.emit({ type: 'swing', weapon: this.melee, move: THROW.id, heavy: true });
  }
  private tickMelee(c: FightControls, stick: number | null): void {
    const w: Melee = this.instead ?? WEAPONS[this.melee], h = this.hero;
    if (h.st === 'move' && h.grounded && this.parryRest <= 0 && !this.paired && c.consume('parry', RULES.buffer / 2)) return this.guard(stick === null);
    const a = this.act;
    const grab = this.grab;
    if (grab && (!a || a.t >= a.move.wind) && c.consume('grapple', RULES.buffer)) return this.cast(grab, stick);
    // one hold, one heavy
    if (!c.isHeld('attack')) this.held = false;
    const holding = !this.held && c.heldFor('attack') >= RULES.holdHeavy && !this.airTarget;
    if (holding && h.grounded && !this.paired) { this.held = true; this.queued = 'launch'; }
    if ((a && a.t < a.move.next) || (this.parrying > 0 && this.counter > 0 && !this.met)) {
      // once the blade is live, the next press is kept until its turn, hit-stop and all
      if (!a || a.t >= a.move.wind) for (const b of ['attack', 'heavy'] as const) if (c.consume(b, RULES.buffer)) this.queued = b;
      return;
    }
    if (this.parrying > 0 || (this.parryRest > 0 && this.counter <= 0)) return;
    const pressed = (b: 'attack' | 'heavy') => c.consume(b, RULES.buffer) || this.queued === b || (b === 'heavy' && this.queued === 'launch');
    const air = this.airTarget;
    if (air && h.st === 'move' && pressed('attack')) {
      this.held = c.isHeld('attack');
      if (!this.airSwings && h.grounded) {
        h.toss(FLIGHT.rise);
        this.airSwings++;
        return this.swing(w, CHASE, null, air);
      }
      if (this.airSwings && !h.grounded) {
        this.airSwings = w.lights.length;
        return this.swing(w, SPIKE, null, air);
      }
    }
    if (h.st !== 'move' || !h.grounded) {
      if (pressed('attack') && !this.startPlunge() && h.st === 'move' && this.airSwings < w.lights.length) { this.airSwings++; this.swing(w, w.lights[this.nextLight(w)], stick); }
      return;
    }
    if ((this.finish || this.counter > 0) && (pressed('attack') || pressed('heavy'))) {
      this.held = c.isHeld('attack') || c.isHeld('heavy');
      if (this.finish) return this.end(this.finish, w.id);
      this.counter = 0; this.chain = 0;
      return this.swing(w, this.instead?.counter ?? COUNTER, stick);
    }
    if (h.stamina >= Math.min(w.heavy.stamina ?? 0, LIFT.stamina ?? 0) && pressed('heavy')) {
      const target = w.id === 'jian' && !this.instead && (this.queued === 'launch' || c.move.y > 0.5) ? this.target(LIFT.reach + LIFT.lunge, stick) : null;
      const heavy = target && launchable(target) ? LIFT : w.heavy;
      if (h.stamina < (heavy.stamina ?? 0)) return;
      h.stamina -= heavy.stamina ?? 0; this.chain = 0; this.held = c.isHeld('attack');
      this.swing(w, heavy, stick, heavy === LIFT ? target : null);
    }
    else if (pressed('attack')) this.swing(w, w.lights[this.nextLight(w)], stick);
  }
  private nextLight(w: Melee): number {
    if (!this.act && this.chainT > RULES.chainReset) this.chain = 0;
    return this.chain++ % w.lights.length;
  }

  /** the foe the last swing went to, and when */
  private at: { foe: Foe; t: number } | null = null;
  /**
   * The foe a swing turns to: near, and near the way the stick points. With no stick, near the way the camera looks, and
   * whoever he is fighting already before anybody else; somebody behind his back only at arm's length.
   */
  private target(reach: number, stick: number | null): Foe | null {
    const p = this.hero.pos, yaw = stick ?? this.fight.look.yaw + Math.PI, keep = this.at && this.fight.time - this.at.t < RULES.keepFoe ? this.at.foe : null;
    let best: Foe | null = null, bs = Infinity;
    for (const f of this.fight.foes) {
      if (!f.open) continue;
      const dx = f.pos.x - p.x, dz = f.pos.z - p.z, d = Math.hypot(dx, dz) - f.kind.radius;
      if (d > reach || Math.abs(f.pos.y - p.y) > 1.8) continue;
      if (d > 1.2 && this.fight.hidden(f)) continue;
      const off = Math.abs(angDiff(yaw, Math.atan2(dx, dz)));
      if (stick !== null && off > rad(RULES.turnTo) && d > 1) continue;
      if (stick === null && f !== keep && d > RULES.behind && off > rad(100) && Math.abs(angDiff(this.hero.facing, Math.atan2(dx, dz))) > rad(100)) continue;
      const s = d + off * 1.4 - (stick === null && f === keep ? RULES.keepPull : 0) - (f.broken ? 2 : 0) + (f.st === 'down' || f.st === 'fallen' ? 1 : 0);
      if (s < bs) { bs = s; best = f; }
    }
    return best;
  }

  private swing(w: Melee, move: Move, stick: number | null, chosen: Foe | null = null): void {
    this.queued = null;
    const h = this.hero, p = h.pos;
    const pursuit = this.fight.time < this.pursuitUntil && this.worn.fit === 'runner' && !this.instead && h.grounded && w.lights.includes(move) ? PURSUIT.far : 0;
    this.pursuitUntil = 0;
    const reach = Math.max(move.reach + move.lunge, move.reach * .55 + RULES.stepMost) + (move.lunge > RULES.stepMost - 1 ? RULES.reachOut : .6);
    const f = chosen ?? this.target(reach + pursuit, stick);
    if (f) this.at = { foe: f, t: this.fight.time };
    const sight = this.eyeLevel && h.grounded && !f && !this.fight.fighting && w === WEAPONS.jian
      && (move.wide || move.id === 'thrust');
    const yaw = f ? Math.atan2(f.pos.x - p.x, f.pos.z - p.z) : sight ? this.fight.look.yaw+Math.PI : stick ?? h.facing;
    let lunge = stick === null ? 0.2 * move.lunge : 0.5 * move.lunge;
    if (f && move.lunge > 0) {
      const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z);
      const planted = w.id === 'guandao' && (w.lights.includes(move) || move === w.heavy);
      const step = planted ? move.lunge : Math.max(move.lunge, RULES.stepMost);
      lunge = clamp(d - f.kind.radius - move.reach * 0.55, 0, step + pursuit);
      if (lunge > step && !this.room(yaw, lunge + M.bodyRadius)) lunge = 0;
      if (move.through && this.room(yaw, d + move.through)) lunge = Math.min(d + move.through, move.lunge + move.through);
    }
    const step = sight && stick !== null ? stick : yaw;
    if (!this.room(step, lunge)) lunge = 0;
    const late = move.through ? 0 : Math.max(0, lunge / RULES.stepSpeed - move.wind);
    this.act = { move, weapon: w.id, t: -late, late, yaw, lunge, hit: new Set(), arc: move.arc };
    if (sight) { this.act.step = step; this.act.pitch = this.fight.look.pitch; }
    this.fight.emit({ type: 'swing', weapon: w.id, move: move.id, heavy: !!move.heavy });
  }
  /** the blade up, to whoever strikes next */
  private guard(still: boolean): void {
    const h = this.hero, next = this.fight.director.tells.filter((t) => !t.struck && t.foe.open && Math.hypot(t.foe.pos.x - h.pos.x, t.foe.pos.z - h.pos.z) < 8).sort((a, b) => a.strikeAt - b.strikeAt)[0]?.foe ?? this.target(5, null);
    this.planted = still && this.worn.fit === 'guard' && !this.instead && Math.hypot(h.vel.x, h.vel.z) < .75;
    if (next) h.facing = Math.atan2(next.pos.x - h.pos.x, next.pos.z - h.pos.z);
    this.act = null; this.chain = 0; this.queued = null;
    this.airTarget = null;
    this.parrying = this.fight.ease.parry; this.parryRest = RULES.parryMiss; this.guardedAt = this.fight.time;
    this.replies('parry');
    this.fight.emit({ type: 'guard' });
  }
  /** a broken foe in reach, the nearest */
  private ripe(): Foe | null {
    const p = this.hero.pos;
    let best: Foe | null = null, bd: number = RULES.finishReach;
    if (!this.alive || this.drawn !== 'melee' || !this.hero.grounded || this.act?.kill) return null;
    for (const f of this.fight.foes) {
      const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z) - f.kind.radius;
      if (!f.broken || !f.grounded || d >= bd || Math.abs(f.pos.y - p.y) > 0.6 || this.fight.hidden(f) || !this.fight.clear(this.eye, f.chest)) continue;
      const step = d + f.kind.radius - RULES.pairDistance;
      if (this.room(Math.atan2(f.pos.x - p.x, f.pos.z - p.z) + (step < 0 ? Math.PI : 0), Math.abs(step))) { bd = d; best = f; }
    }
    return best;
  }
  private end(f: Foe, weapon: WeaponId): void {
    const p = this.hero.pos, yaw = Math.atan2(f.pos.x - p.x, f.pos.z - p.z), far = Math.hypot(f.pos.x - p.x, f.pos.z - p.z) - RULES.pairDistance;
    f.pin(FINISHER.end);
    this.chain = 0; this.queued = null; this.counter = 0;
    this.act = { move: FINISHER, weapon, t: 0, late: 0, yaw, lunge: far, hit: new Set(), arc: 360, kill: f };
    this.fight.emit({ type: 'swing', weapon, move: FINISHER.id, heavy: true });
  }
  /** it lands */
  private finishes(f: Foe): void {
    const p = this.hero.pos, d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z) || 1, all = (f.rank === 'common' && f.level <= this.level + 2) || f.hp <= f.maxHp * RULES.finishUnder, dx = (f.pos.x - p.x) / d, dz = (f.pos.z - p.z) / d;
    const r = f.hit({ amount: all ? f.hp : f.maxHp * f.ends, poise: 0, knock: FINISHER.knock, heavy: true, dx, dz, finish: true }), w = this.act!.weapon;
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * RULES.finishHeals);
    this.hero.stamina = M.staminaMax;
    this.fight.freeze(RULES.finishStop, f);
    this.fight.emit({ type: 'hit', hit: { foe: f, weapon: w, move: FINISHER.id, amount: r.amount, crit: true, behind: false, blocked: false, killed: r.killed, heavy: true, dx, dz, at: f.chest, stop: RULES.finishStop } });
    this.fight.emit({ type: 'finish', foe: f, killed: r.killed });
    this.arts.credit('finish', this.skilled, 0.21);
    this.quiet = 0;
  }
  /** a blow on the raised blade */
  private turned(tell: Tell): void {
    const { foe } = tell, near = tell.attack.strike !== 'shot' && tell.attack.strike !== 'pull', h = this.hero, c = foe.chest, p = { x: h.pos.x, y: h.pos.y + 1.2, z: h.pos.z };
    const x = c.x - p.x, y = c.y - p.y, z = c.z - p.z, l = Math.hypot(x, y, z) || 1, d = { x: x / l, y: y / l, z: z / l }, at = { x: p.x + d.x * 0.6, y: p.y, z: p.z + d.z * 0.6 };
    h.facing = Math.atan2(x, z);
    if (near && this.sure?.tell === tell) this.sure = null;
    this.parrying = near ? 0.1 : RULES.parryShots; this.parryRest = 0; this.counter = RULES.counter; this.met = near ? foe : null; this.quiet = 0;
    h.stamina = Math.min(M.staminaMax, h.stamina + RULES.parryStamina);
    this.fight.freeze(near ? RULES.parryStop : 2, near ? foe : undefined);
    this.fight.emit({ type: 'parry', tell, at, near, precise: this.fight.time - this.guardedAt <= 0.1 });
    this.arts.credit('parry', this.skilled, 0.2);
    if (tell.attack.strike === 'shot') this.fight.shots.fire({ by: 'hero', p: at, d, speed: 60, far: 40, r: 0.12, charged: false, onFoe: (f, to) => this.land(f, { weapon: 'crossbow', move: 'sent back', base: WEAPONS.jian.base, mul: 1.2, poise: 2, knock: 3, heavy: false, stop: 3, dx: x / l, dz: z / l, at: to }) });
    foe.turnedAside(near, this.planted && this.worn.fit === 'guard' && h.grounded && h.st === 'move' && !this.instead);
  }
  /** floor to step on, and nothing in the way, that far off: no lunge or shove takes the hero over an edge */
  private room(yaw: number, d: number): boolean {
    const p = this.hero.pos, dx = Math.sin(yaw), dz = Math.cos(yaw), phys = this.fight.phys;
    if (!this.hero.grounded) return true;
    if (phys.sweepBall(M.bodyRadius * 0.8, p.x, p.y + 0.9, p.z, dx, 0, dz, d) < d) return d < 1; // a step against a wall is only a step
    for (let s = Math.min(0.5, d); s <= d + 0.01; s += 0.5) if (!phys.cast(p.x + dx * (s + 0.2), p.y + 0.6, p.z + dz * (s + 0.2), 0, -1, 0, 1.4)) return false;
    return true;
  }

  private tickAct(moving: boolean): void {
    const a = this.act;
    if (!a) return;
    const { move } = a, live = move.wind + move.active;
    // the step in: done as the blade goes live; a cut that goes through keeps on until it is over
    const pair = this.paired;
    const reversing = move === SKILLS.reversal.move;
    const step = move.through && !reversing ? live : pair ? RULES.pairStep : move.wind;
    if (pair) {
      // Close the actual remaining gap each tick, including the fractional last step and
      // any motion of the floor. Movement still goes through the Courier's capsule.
      const p = this.hero.pos, q = pair.pos, d = Math.hypot(q.x - p.x, q.z - p.z);
      const speed = clamp((d - RULES.pairDistance) / Math.max(DT, step - a.t), -RULES.stepSpeed, RULES.stepSpeed);
      if (d > 0.01) a.yaw = Math.atan2(q.x - p.x, q.z - p.z);
      this.hero.drive(Math.sin(a.yaw) * speed, Math.cos(a.yaw) * speed);
    }
    else if (a.lunge) {
      const pace = move.through ? (a.t < step ? a.lunge / (step + a.late) : 0) : stepPace(a.lunge, a.t + a.late, step + a.late);
      const bearing = a.step ?? a.yaw;
      if (pace > 0) this.hero.drive(Math.sin(bearing) * pace, Math.cos(bearing) * pace);
      else if (a.t < step + GLIDE + DT) this.hero.drive(0, 0);
    }
    if (!this.hero.grounded && a.t < live && !(move === SPIKE && a.hit.size)) this.hero.vel.y = Math.max(this.hero.vel.y, 0); // it hangs for the cut
    const first = a.t < move.wind && a.t + DT >= move.wind;
    if (reversing && first) a.yaw += Math.PI;
    a.t += DT;
    if (a.t >= move.wind && a.t < live + DT) {
      if (move.wide && a.hit.size === 0 && a.arc === move.arc) this.elbow(a);
      this.cut(a);
      // An enemy or a side check takes the stroke first. A miss against
      // a wall still has a sound and a reaction even on a straight thrust.
      if (first && !a.hit.size && !a.checked && a.weapon === 'jian' && !a.kill && !a.grab &&
        (move.wide || move.id === 'thrust')) this.ahead(a);
    }
    // the stick takes over as soon as the next swing could
    if (a.t >= (moving && !this.queued ? move.next : move.end) - 1e-6) { this.act = null; this.chainT = 0; }
  }
  /** a long blade wants room: a wall at either hand cuts the arc down */
  private elbow(a: NonNullable<Fighter['act']>): void {
    const p = this.hero.pos, x = Math.cos(a.yaw), z = -Math.sin(a.yaw);
    const w: Melee | Ranged = WEAPONS[a.weapon];
    const room = (w.kind === 'melee' ? w.elbow : undefined) ?? RULES.elbow;
    // When both walls crowd him, give the outgoing edge priority. A
    // back cut finishes at the other hand. A narrow wind-up still counts.
    const y = p.y + 1.1, phys = this.fight.phys;
    const out = a.move.id === 'back cut' ? -1 : 1;
    let side = out;
    let hit = phys.cast(p.x,y,p.z,x*side,0,z*side,room);
    if (!hit) {
      side = -side;
      hit = phys.cast(p.x,y,p.z,x*side,0,z*side,room);
    }
    if (!hit) return;
    a.arc = RULES.elbowArc;
    if (a.checked) return;
    // On the wind-up side the shortened arc already keeps the steel
    // clear. A post behind the departing arm cannot ring or claim a
    // contact that belongs to the wall in front.
    if (a.weapon === 'jian' && side !== out) return;
    // A post beside his shoulder still restricts his reach. But if it
    // ends behind his wrist, let the edge meet what is in front of it.
    if (a.weapon === 'jian') {
      // Closer to his ribs he turns the forearm farther forward. A
      // telescope that ends under the elbow should never ring a metre
      // behind the steel. A short board at full reach still can.
      const fore = clamp(.82-.75*hit.t,.27,.54);
      const wrist = phys.cast(p.x-z*fore,y,p.z+x*fore,x*side,0,z*side,room);
      if (!wrist || Math.abs(wrist.t-hit.t)>.2) return;
    }
    const at = { x:p.x+x*side*hit.t, y, z:p.z+z*side*hit.t };
    if (a.weapon === 'jian') {
      // Elbow room sets the arc, but the point touches the wall ahead
      // of him. Use the radius and height of the forward sweep measured
      // on the two rigs. On a short board the elbow contact is all we
      // have. Never move the mark off the board or through a nearer one.
      const back = out < 0, width = hit.t;
      const radius = back ? 1.75 : a.move.heavy ? 1.84 : 1.67;
      // The wall may run away from the shoulder. Intersect the circle
      // of reach with its plane, then check the actual length of board.
      const planar = Math.hypot(hit.nx,hit.nz);
      const nx = planar>.9 ? -hit.nx/planar : x*side, nz = planar>.9 ? -hit.nz/planar : z*side;
      const across = width*side*(x*nx+z*nz);
      const fore = Math.sqrt(Math.max(0,radius*radius-across*across));
      const height = p.y + (back ? 1.33-.13*width : 1-.26*width);
      const dx = (nx*across-side*nz*fore)/radius, dz = (nz*across+side*nx*fore)/radius;
      const edge = phys.cast(p.x,height,p.z,dx,0,dz,radius+.08);
      // At the end of a narrow passage the leading sweep reaches
      // the wall in front before it could reach the side. Let ahead()
      // seat the tip there. A low rail or a short side post still
      // takes the strike if the way down the middle stays clear.
      if (edge && edge.collider !== hit.collider && edge.t < radius) {
        // Two rays on the same face can hit separate collider cells.
        const board = phys.cast(p.x,y,p.z,-z,0,x,fore);
        if (board && board.nx*z-board.nz*x>.5) return;
      }
      if (edge && edge.collider === hit.collider) {
        hit = edge;
        at.x=p.x+dx*edge.t; at.y=height; at.z=p.z+dz*edge.t;
      }
    }
    const normal = { x:hit.nx, y:hit.ny, z:hit.nz };
    a.checked = true;
    this.fight.emit({ type:'clang', wall:{ at, normal, floor:hit.floor ?? 'stone', heavy:!!a.move.heavy } });
  }

  /** First contact ahead of the player. The measured reach of a held
   * blade is shorter than the range of a move with a step in it. */
  private ahead(a: NonNullable<Fighter['act']>): void {
    const { move, yaw } = a, p = this.hero.pos, phys = this.fight.phys;
    const x = Math.sin(yaw), z = Math.cos(yaw), thrust = move.id === 'thrust';
    const reach = thrust ? 2.04 : move.heavy ? 1.86 : 1.71;
    const hit = phys.cast(p.x,p.y+1.1,p.z,x,0,z,reach) ?? phys.cast(p.x,p.y+.96,p.z,x,0,z,Math.min(1.25,reach));
    if (!hit || hit.t < .1 || Math.abs(hit.ny) > .5) return;
    // The blade rolls up a close wall. Aim along the raised point, then
    // try the lower edge for a parapet or a post. Do not mark a second
    // object through a gap in the first one.
    // At eye level, meet his gaze where the wrist can still reach it.
    // Looking straight up cannot extend his arm beyond the blade.
    const high = a.pitch === undefined ? (move.heavy || thrust ? 1.78 : 1.96)-.69*clamp((hit.t-1)/.65,0,1)
      : clamp(RULES.eyeHeight+Math.tan(clamp(a.pitch,-1,1))*hit.t,1.44,1.87);
    const across = a.pitch !== undefined ? -.044 : move.heavy ? -.025 : thrust ? -.11 : -.22;
    const edge = (y: number, shift: number, rim = false) => {
      const ox = p.x+z*shift, oz = p.z-x*shift;
      const h = phys.cast(ox,p.y+y,oz,x,0,z,reach);
      if (!h || h.collider !== hit.collider || Math.abs(h.t-hit.t)>.18) return;
      return { at:{ x:ox+x*h.t, y:p.y+y, z:oz+z*h.t }, normal:{ x:h.nx,y:h.ny,z:h.nz }, rim };
    };
    // A rail or a short post catches the steel partway along its edge.
    // Confirm the top belongs to this same face before letting the point
    // go over it. The front check still supplies the contact normal.
    const rim = () => {
      const d = hit.t + .014;
      const top = phys.cast(p.x+x*d,p.y+high,p.z+z*d,0,-1,0,high-.89);
      if (top && top.collider === hit.collider && top.ny>.96) return edge(high-top.t-.006,0,true);
    };
    const face = edge(high,across) ?? (move.wide ? edge(high,0) ?? rim() : undefined) ??
      edge(1.38,across*.5) ?? edge(1.1,0) ?? edge(1.05,0) ?? edge(.96,0);
    if (!face) return;
    a.checked = true;
    if (move.wide) a.wall = face;
    const { at, normal:n } = face;
    const wall: WallStrike = { at, normal:n, floor:hit.floor ?? 'stone', heavy:!!move.heavy };
    if (face.rim && hit.floor === 'metal') {
      // A rail carries the blow along its span. The brass lookout has a
      // short body instead. Probe both ways so the end still sounds hollow.
      const spans = (t: number) => phys.cast(at.x+.03*n.x+t*n.z,at.y-.02,at.z+.03*n.z-t*n.x,
        -n.x,0,-n.z,.06)?.collider === hit.collider;
      wall.fixture = spans(.46) || spans(-.46) ? 'rail' : 'post';
    }
    this.fight.emit({ type:'clang', wall });
  }

  private cut(a: NonNullable<Fighter['act']>): void {
    if (a.kill) { if (!a.hit.size) { a.hit.add(a.kill); if (a.kill.alive) this.finishes(a.kill); } return; }
    const p = this.hero.pos, { move } = a, w = WEAPONS[a.weapon];
    if (a.grab) {
      const f = a.grab;
      if (a.hit.size || !f.open || f.gone) return;
      a.hit.add(f); a.yaw = a.cast ?? a.yaw;
      const dx = Math.sin(a.yaw), dz = Math.cos(a.yaw);
      this.land(f, { weapon: 'hook', move: move.id, base: WEAPONS.jian.base, mul: move.mul, poise: move.poise, knock: 0, heavy: true, stop: move.stop, dx, dz, at: f.chest });
      f.hurl(dx * FLIGHT.throw, dz * FLIGHT.throw, FLIGHT.toss, true);
      return;
    }
    for (const t of this.fight.director.tells) {
      if (!t.attack.sever || !t.to || !t.locked || t.struck || t.done) continue;
      // Intersect the frozen rope with the blade. A dodge away cannot still cut it.
      const x = t.to.x - t.at.x, y = t.to.y - t.at.y, z = t.to.z - t.at.z;
      const u = clamp(((p.x - t.at.x) * x + (p.z - t.at.z) * z) / (x * x + z * z || 1), 0, 1);
      const at = { x: t.at.x + u * x, y: t.at.y + u * y, z: t.at.z + u * z };
      const d = Math.hypot(p.x - at.x, p.z - at.z);
      if (d > move.reach || Math.abs(at.y - p.y - 1.1) > 0.8 || !this.fight.clear(this.eye, at)) continue;
      if (d > 0.7 && Math.abs(angDiff(a.yaw, Math.atan2(at.x - p.x, at.z - p.z))) > rad(a.arc) / 2) continue;
      t.foe.crack(2.2);
      this.fight.freeze(RULES.parryStop, t.foe);
      this.fight.emit({ type: 'sever', foe: t.foe, at });
    }
    for (const f of this.fight.foes) {
      if (!f.open || a.hit.has(f)) continue;
      if ((move === CHASE || move === SPIKE) && f !== this.airTarget) continue;
      const dx = f.pos.x - p.x, dz = f.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d - f.kind.radius > move.reach || f.pos.y > p.y + 2.2 || f.pos.y + f.kind.height < p.y - 0.6) continue;
      if (d > 0.8 && Math.abs(angDiff(a.yaw, Math.atan2(dx, dz))) > rad(a.arc) / 2) continue;
      if (!this.fight.clear({ x: p.x, y: p.y + 1.2, z: p.z }, f.chest)) continue;
      if (!move.heavy && f.slips()) continue;
      a.hit.add(f);
      const sharp = this.edge > 0 ? RULES.slipMul : 1;
      const l = d || 1, lift = move.lift && launchable(f) ? move.lift : 0;
      const standard = move === COUNTER || TECHNIQUES.some((id) => SKILLS[id].move === move);
      const bonus = move === COUNTER && this.hasPerk('red-thread') ? PERKS['red-thread'].counter : 1;
      // (among strong foes the counter is for him whose blow it was: whoever only stands beside him takes a part of it)
      const beside = move === COUNTER && this.met && f !== this.met && f.level >= RULES.counterFrom ? RULES.counterBeside : 1;
      const hit = this.land(f, { weapon: a.weapon, move: move.id, base: standard ? WEAPONS.jian.base : w.base, mul: move.mul * sharp * bonus * beside, sure: move === COUNTER, poise: move.poise, knock: move.knock, heavy: !!move.heavy, stop: a.hit.size === 1 ? move.stop : 0, dx: dx / l, dz: dz / l, at: f.chest });
      if (move === SPIKE) {
        f.hurl(0, 0, FLIGHT.fall);
        this.hero.drive(0, 0, FLIGHT.dive);
        this.airTarget = null;
      } else if (lift && !hit.killed && !hit.blocked && !f.broken) {
        f.hurl(dx / l * FLIGHT.drift, dz / l * FLIGHT.drift, lift);
        this.airTarget ??= f;
      } else if (move === CHASE && !hit.killed && !hit.blocked && !f.broken) f.hurl(0, 0, FLIGHT.hold);
    }
    if (a.hit.size) this.edge = 0;
  }

  wallImpact(f: Foe, dx: number, dz: number): void {
    this.land(f, { weapon: 'hook', move: 'wall impact', base: WEAPONS.jian.base, mul: 1.8, poise: 1, knock: 0, heavy: true, stop: 6, dx, dz, at: f.chest });
  }

  /** every blow of the hero's goes through here: damage, hit-stop, the confirmation */
  land(f: Foe, b: { weapon: Hit['weapon']; move: string; base: number; mul: number; poise: number; knock: number; heavy: boolean; stop: number; dx: number; dz: number; at: Vec; drop?: boolean; /** never an ordinary cut */ sure?: boolean }): Hit {
    const fight = this.fight, front = Math.abs(angDiff(f.facing, Math.atan2(-b.dx, -b.dz)));
    const behind = front > rad(120) && f.st !== 'down' && f.st !== 'fallen' && !b.drop, { worn } = this, crit = fight.rng.chance(RULES.critChance + worn.luck) || !!b.sure;
    const ranged = isRanged(b.weapon);
    const amount = heroHit({ heroLevel: this.level, foeLevel: f.level, tier: this.tier + (ranged ? worn.bow : worn.blade), base: b.base, mul: b.mul * (1 + this.fed.hits), behind, crit, roll: fight.rng.next() });
    const r = f.hit({ amount, poise: b.poise, knock: b.knock, heavy: b.heavy, dx: b.dx, dz: b.dz, drop: b.drop, bolt: ranged && b.weapon !== 'firework' });
    const stop = !b.stop ? 0 : r.blocked ? RULES.stopBlock : Math.min(RULES.stopMax, b.stop + (r.killed ? RULES.stopKill : 0));
    const hit: Hit = { foe: f, weapon: b.weapon, move: b.move, amount: r.amount, crit, behind, blocked: r.blocked, killed: r.killed, heavy: b.heavy, dx: b.dx, dz: b.dz, at: b.at, stop, ...(r.weak && { weak: r.weak }) };
    if (worn.breath && !r.blocked) this.hero.stamina = Math.min(M.staminaMax, this.hero.stamina + worn.breath);
    if (b.stop && !r.blocked && b.move !== SKILLS.ultimate.move.id && b.move !== 'wall impact' && b.move !== 'sent back') {
      const style = ranged ? 'shot' : b.heavy ? b.move : 'cut';
      this.arts.credit(style, this.skilled);
    }
    if (hit.stop) fight.freeze(hit.stop, f); else if (!ranged) fight.joins(f);
    fight.emit({ type: 'hit', hit });
    this.quiet = 0;
    return hit;
  }

  // ---------------------------------------------------------------- the drop strike
  private airUnder(): number {
    const p = this.hero.pos, h = this.fight.phys.cast(p.x, p.y + 0.3, p.z, 0, -1, 0, 60);
    return h ? h.t - 0.3 : 60;
  }
  /** an attack pressed in the air, with the height for it: down onto the foe below, or just down */
  private startPlunge(): boolean {
    if (this.fight.moves?.may('drop') === false) return false;
    const h = this.hero, air = this.airUnder();
    if (air < RULES.dropAir) return false;
    let best: Foe | null = null, bd = Infinity;
    for (const f of this.fight.foes) {
      const drop = h.pos.y - f.pos.y, d = Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z);
      if (!f.open || drop < RULES.dropAir * 0.8 || d > RULES.dropAim + drop * 0.5 || d >= bd || !this.fight.clear(this.eye, f.chest)) continue;
      bd = d; best = f;
    }
    if (!best && h.st !== 'move') return false;
    h.fold();
    this.act = null;
    this.plunge = { from: h.pos.y, foe: best, t: 0 };
    return true;
  }
  private tickPlunge(): void {
    const p = this.plunge!, h = this.hero;
    let x = 0, z = 0;
    p.t += DT;
    if (p.foe?.alive) {
      const dx = p.foe.pos.x - h.pos.x, dz = p.foe.pos.z - h.pos.z, d = Math.hypot(dx, dz), t = Math.max(DT, (h.pos.y - p.foe.pos.y) / RULES.dropSpeed);
      const s = Math.min(M.airCarry, Math.max(0, d - 0.5) / t);
      if (d > 0.1) { x = (dx / d) * s; z = (dz / d) * s; h.facing = Math.atan2(dx, dz); }
    }
    h.drive(x, z, -RULES.dropSpeed);
    if (p.t > 4) this.plunge = null;
  }
  private slam(): void {
    const { from } = this.plunge!, h = this.hero, p = h.pos, fall = Math.max(0, from - p.y);
    this.plunge = null;
    this.landT = RULES.dropEnd;
    const mul = Math.min(RULES.dropMax, RULES.dropBase + RULES.dropPerMetre * fall), w = WEAPONS.jian;
    const near = this.fight.foes.filter((f) => f.open && Math.abs(f.pos.y - p.y) < 1.5).map((f) => ({ f, d: Math.hypot(f.pos.x - p.x, f.pos.z - p.z) }))
      .filter((x) => x.d - x.f.kind.radius < RULES.dropRadius).sort((a, b) => a.d - b.d);
    near.forEach(({ f, d }, i) => {
      const l = d || 1;
      this.land(f, { weapon: 'drop', move: 'drop strike', base: w.base, mul: i ? mul * RULES.dropSplash : mul, poise: RULES.dropPoise, knock: i ? 5 : 2, heavy: true, stop: i ? 0 : RULES.dropStop, dx: (f.pos.x - p.x) / l, dz: (f.pos.z - p.z) / l, at: f.chest, drop: true });
    });
    this.fight.emit({ type: 'drop_strike', at: { ...p }, height: fall, hits: near.length });
  }

  // ---------------------------------------------------------------- the hook on a foe
  /** foes stand among the anchors and the Mover's one rule picks: heading, camera, distance */
  private foeHooks(eye: Vec): Anchor[] {
    const f = this.fight;
    if (this.hookCool > 0 || !this.alive) return [];
    return f.foes.filter((x) => x.open && !x.sparring && x.hookRest <= 0 && x.st !== 'air' && Math.hypot(x.pos.x - eye.x, x.pos.y - eye.y, x.pos.z - eye.z) < M.grappleRange + 2 && !f.hidden(x))
      .map((x) => ({ ...x.chest, id: `foe-${x.id}`, land: x.pos, take: () => this.hookIt(x) }));
  }
  private hookIt(foe: Foe): void {
    const h = this.hero, p = h.pos, f = this.fight, dx = foe.pos.x - p.x, dz = foe.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
    this.hookCool = RULES.hookRest * (this.hasPerk('flood-archive') ? PERKS['flood-archive'].recovery : 1);
    this.hookFoe = null;
    this.act = null;
    h.facing = Math.atan2(dx, dz);
    if (foe.kind.heavy) {
      // too heavy to pull: the rope takes the hero there instead, onto the near side of it
      foe.hookRest = RULES.yankRest / 2;
      const by = { x: foe.pos.x - (dx / d) * 1.4, y: foe.pos.y, z: foe.pos.z - (dz / d) * 1.4 };
      h.hookTo({ ...foe.chest, id: `foe-${foe.id}`, land: f.nav.nearest(by, 1.5) ?? { ...foe.pos } });
      f.emit({ type: 'reel', foe });
      return;
    }
    const to = Math.min(RULES.yankTo, d);
    foe.yank({ x: p.x + (dx / d) * to, y: p.y + 0.1, z: p.z + (dz / d) * to });
    f.freeze(3, foe);
    f.emit({ type: 'yank', foe });
    this.quiet = 0;
  }

  // ---------------------------------------------------------------- first person
  private tickRanged(c: FightControls, look: Look): void {
    if (this.arc) return this.arc.tick(c, look);
    const w = WEAPONS[this.ranged], h = this.hero;
    if (c.consume('aim')) this.aiming = !this.aiming; // a press, not a hold: the same for a mouse and a thumb
    if (h.st !== 'move') this.aiming = false;
    this.aimFoe = this.nearCrosshair(look, w.range);
    if (c.consume('reload') && this.ammo < w.mag && this.reloading <= 0) this.reload();
    if (this.reloading > 0) {
      this.reloading -= DT;
      if (this.reloading > 0) return;
      this.ammo = w.mag;
      this.fight.emit({ type: 'reload', weapon: w.id, done: true });
    }
    const was = this.charge;
    this.charge = this.aiming && this.ammo > 0 && this.cool <= 0 ? Math.min(1, this.charge + DT * (this.hasPerk('crossbow-string') ? PERKS['crossbow-string'].charge : 1) / w.charge) : 0;
    if (was < 1 && this.charge >= 1) this.fight.emit({ type: 'charged', weapon: w.id });
    this.spread = w.spread * (this.aiming ? 0.2 : 1) * (1 + Math.hypot(h.vel.x, h.vel.z) * 0.25);
    if (this.fp < RULES.drawn || this.cool > 0) return;
    if (c.isHeld('fire') || c.consume('fire', RULES.buffer) || c.consume('attack', RULES.buffer)) this.fireRanged(look);
    else if (this.ammo <= 0) this.reload();
  }
  private reload(): void {
    this.reloading = WEAPONS[this.ranged].reload;
    this.charge = 0;
    this.fight.emit({ type: 'reload', weapon: this.ranged, done: false });
  }

  /** the foe nearest the crosshair, for the help it gives a thumb */
  private nearCrosshair(look: Look, range: number): Foe | null {
    const e = this.eye, d = lookDir(look);
    let best: Foe | null = null, bo: number = RULES.assistLook;
    for (const f of this.fight.foes) {
      if (!f.open) continue;
      const c = f.chest, x = c.x - e.x, y = c.y - e.y, z = c.z - e.z, l = Math.hypot(x, y, z);
      if (l > range) continue;
      const off = Math.acos(clamp((x * d.x + y * d.y + z * d.z) / l, -1, 1)) - Math.atan2(f.kind.radius, l);
      if (off < bo && !this.fight.hidden(f) && this.fight.clear(e, c)) { bo = off; best = f; }
    }
    return best;
  }
  private fireRanged(look: Look): void {
    const w: Ranged = WEAPONS[this.ranged], fight = this.fight, e = this.eye, charged = this.charge >= 1;
    if (this.ammo <= 0) return this.reload();
    this.ammo--;
    this.charge = 0;
    this.cool = charged ? w.charged.interval : w.interval;
    let d = lookDir(look);
    const s = charged ? 0 : this.spread, r = () => (fight.rng.next() - 0.5) * 2 * s;
    d = unit({ x: d.x + r(), y: d.y + r(), z: d.z + r() });
    // a near miss leans in
    const t = this.aimFoe;
    if (t?.open) {
      const c = t.chest, l = Math.hypot(c.x - e.x, c.y - e.y, c.z - e.z), to = { x: (c.x - e.x) / l, y: (c.y - e.y) / l, z: (c.z - e.z) / l };
      const off = Math.acos(clamp(d.x * to.x + d.y * to.y + d.z * to.z, -1, 1)), k = fight.thumb ? 0.85 : 0.5;
      if (off < (fight.thumb ? RULES.assistTouch : RULES.assistMouse) + Math.atan2(t.kind.radius, l) && off > Math.atan2(t.kind.radius * 0.6, l)) d = unit({ x: d.x + (to.x - d.x) * k, y: d.y + (to.y - d.y) * k, z: d.z + (to.z - d.z) * k });
    }
    const muzzle = !this.fight.phys.cast(e.x, e.y - .08, e.z, d.x, d.y, d.z, .3) ? .3 : 0;
    const p = { x: e.x + d.x * muzzle, y: e.y - .08 + d.y * muzzle, z: e.z + d.z * muzzle };
    if (w.blast) d = unit({ ...d, y: d.y + w.blast.loft });
    const to = { x: p.x + d.x * w.range, y: p.y + d.y * w.range, z: p.z + d.z * w.range };
    if (w.ray) {
      const { chargedHits, through } = w.ray, ray = fight.shots.ray(p, d, w.range, .045, charged ? chargedHits : 1);
      fight.emit({ type: 'fire', weapon: w.id, charged, from: p, to: ray.to });
      ray.hits.forEach(({ foe, at }, i) => this.directShot(w, foe, at, d, charged, i ? through : 1));
      return;
    }
    fight.shots.fire({
      by: 'hero', weapon: w.id, p, d, speed: charged ? w.charged.speed : w.speed, far: w.range,
      r: charged ? .1 : .05, charged, gravity: w.blast?.gravity,
      onFoe: w.blast ? undefined : (f, at) => this.directShot(w, f, at, d, charged),
      onEnd: w.blast ? (at) => this.fireworkBlast(w, at, charged) : undefined,
    });
    fight.emit({ type: 'fire', weapon: w.id, charged, from: p, to });
  }

  private directShot(w: Ranged, f: Foe, at: Vec, d: Vec, charged: boolean, through = 1): void {
    const l = Math.hypot(d.x, d.z) || 1, head = at.y > f.pos.y + f.kind.height * .8;
    const move = w.id === 'rail-rifle' ? charged ? 'rail discharge' : 'rail shot' : charged ? 'charged bolt' : head ? 'head shot' : 'bolt';
    this.land(f, {
      weapon: w.id, move, base: w.base, mul: through * (charged ? w.charged.mul : 1) * (head ? w.head : 1),
      poise: through * (charged ? w.charged.poise : w.poise), knock: w.knock, heavy: charged,
      stop: charged ? w.charged.stop : w.stop, dx: d.x / l, dz: d.z / l, at,
    });
    if (charged && w.id === 'crossbow') this.arcs(f);
  }

  private fireworkBlast(w: Ranged, at: Vec, charged: boolean): void {
    const fight = this.fight, radius = charged ? w.blast!.chargedRadius : w.blast!.radius;
    fight.emit({ type: 'blast', weapon: 'firework', at, radius, charged });
    let struck = false;
    for (const f of fight.foes) {
      if (!f.open) continue;
      const c = f.chest, x = c.x - at.x, z = c.z - at.z, d = Math.hypot(x, c.y - at.y, z), l = Math.hypot(x, z) || 1;
      if (d > radius || !fight.clear(at, c)) continue;
      const edge = 1 - .6 * d / radius;
      this.land(f, {
        weapon: 'firework', move: 'firework burst', base: w.base, mul: edge * (charged ? w.charged.mul : 1),
        poise: edge * (charged ? w.charged.poise : w.poise), knock: edge * w.knock, heavy: charged,
        stop: struck ? 0 : charged ? w.charged.stop : w.stop, dx: x / l, dz: z / l, at: c,
      });
      struck = true;
    }
  }
  /** the current runs over wet ground, foe to foe */
  private arcs(first: Foe): void {
    const w = WEAPONS.crossbow, fight = this.fight, done = new Set([first]);
    let from = first, mul: number = w.charged.mul;
    const jumps = w.charged.jumps + (this.hasPerk('glass-eel') ? PERKS['glass-eel'].jumps : 0);
    for (let i = 0; i < jumps && fight.wet(from.pos); i++) {
      let next: Foe | null = null, nd: number = w.charged.jump;
      for (const f of fight.foes) {
        const d = Math.hypot(f.pos.x - from.pos.x, f.pos.y - from.pos.y, f.pos.z - from.pos.z);
        if (f.open && !done.has(f) && d < nd && fight.wet(f.pos)) { nd = d; next = f; }
      }
      if (!next) return;
      done.add(next);
      mul *= w.charged.falloff;
      fight.emit({ type: 'arc', from: from.chest, to: next.chest });
      const dx = next.pos.x - from.pos.x, dz = next.pos.z - from.pos.z, l = Math.hypot(dx, dz) || 1;
      this.land(next, { weapon: 'crossbow', move: 'arc', base: w.base, mul, poise: w.charged.poise, knock: 1, heavy: true, stop: 0, dx: dx / l, dz: dz / l, at: next.chest });
      from = next;
    }
  }

  // ---------------------------------------------------------------- being hit
  /** A foe's blow arrives. It needs the telegraph that promised it: there is no other way to hurt the hero. */
  hurt(tell: Tell, mul: number, d: Vec, knock: number, heavy: boolean): boolean {
    if (!this.alive || this.fight.boss.holds || this.fight.shield) return false;
    if (this.fight.moves?.meets(tell, mul, d, heavy)) return false;
    if (this.safe || (this.sure?.tell === tell && this.sure.by !== 'parry')) {
      const slip = this.hero.dodging >= 0 && this.hero.dodging < RULES.slipWindow;
      if (slip) { this.edge = RULES.slipTime; this.arts.credit('dodge', this.skilled, 0.18); this.hero.stamina = Math.min(M.staminaMax, this.hero.stamina + RULES.slipStamina); }
      this.fight.emit({ type: 'evade', tell, slip });
      return false;
    }
    if (this.parrying > 0 && !tell.attack.heavy) { this.turned(tell); return false; }
    if (this.mercy > 0) return false;
    this.take(tell, mul, d, knock);
    return true;
  }
  /**
   * What a blow that lands does to him (combat/hurt.ts): by how much of his health it takes he flinches, and goes on with
   * what he is doing; staggers; or goes down. `how`: whatever it takes, only that. Off the ground, or with his hands full
   * of rope or ledge, the most it does is stagger him; and lying down he is not knocked down again. And once Nine Dragons has
   * begun, a blow costs him health and neither stops nor moves him: the whole charge is spent with its first tick.
   */
  take(tell: Tell, mul: number, d: Vec, knock: number, how?: Reaction): void {
    const { element } = tell.attack, h = this.hero, near = tell.attack.strike !== 'shot' && Math.hypot(tell.foe.pos.x - h.pos.x, tell.foe.pos.z - h.pos.z) < 6;
    const resist = element === 'heat' && this.hasPerk('blue-rupture') ? PERKS['blue-rupture'].damage : element === 'shock' && this.hasPerk('switch-house') ? PERKS['switch-house'].damage : 1;
    const made = foeHit(tell.foe.level, this.level, mul * resist), costs = this.fight.costs(tell, made, fullFor(this.maxHp, tell.foe.level, this.level)), amount = tell.attack.kills ? costs : spared(costs, this.hp, this.maxHp), through = this.act?.move === SKILLS.ultimate.move, o = this.suffer(amount, d, through ? 0 : knock, through ? 'flinch' : how ?? reactionTo(made / bite(tell.foe.level), this.maxHp));
    this.fight.freeze(HURT.stop[o.how], near ? tell.foe : undefined);
    this.fight.emit({ type: 'hurt', tell, amount, hp: Math.max(0, this.hp), ...o });
    this.falls(tell);
  }
  /**
   * The place itself hurts him (kit/hazards.ts): a live row, steam, a hot plate. `share` of his full health; it warned him by
   * itself, so no telegraph is asked for. All of it, or more, is meant to be the end of him, on easy too. False when it could not: he is just hurt, in a dodge's safe moment, or shielded.
   */
  scathe(what: string, share: number, d: Vec, knock: number, how?: Reaction): boolean {
    if (!this.alive || this.fight.boss.holds || this.fight.shield || this.safe || this.mercy > 0) return false;
    const made = Math.max(1, Math.round(this.maxHp * share)), amount = share >= 1 ? made : eased(this.fight.ease, made, this.maxHp), o = this.suffer(amount, d, knock, how ?? reactionTo(made, this.maxHp));
    this.fight.freeze(HURT.stop[o.how]);
    this.fight.emit({ type: 'scathed', what, amount, hp: Math.max(0, this.hp), ...o });
    this.falls(null);
    return true;
  }
  private suffer(amount: number, d: Vec, knock: number, how: Reaction): { how: Reaction; dx: number; dz: number } {
    const h = this.hero, l = Math.hypot(d.x, d.z), dx = l > 0.1 ? d.x / l : 0, dz = l > 0.1 ? d.z / l : 0;
    if (this.hasPerk('night-porter')) knock *= PERKS['night-porter'].shove;
    this.hp -= amount;
    this.mercy = RULES.mercy;
    this.quiet = 0;
    const stands = h.grounded && (h.st === 'move' || h.st === 'dodge');
    let r = how;
    if (r === 'down' && (!stands || this.floored)) r = 'stagger';
    // (a shove hardly hurts and is meant to move him: he keeps his hands and his cut, and goes back all the same)
    const push = r !== 'flinch' || knock >= HURT.pushes;
    if (r !== 'flinch') {
      this.arc?.cancel();
      this.sure = null; this.act = null; this.chain = 0; this.charge = 0; this.counter = 0; this.parryRest = 0;
      this.airTarget = null;
    }
    if (r === 'stagger') this.flinch = Math.max(this.flinch, HURT.stagger);
    else if (r === 'down') { this.floored = { t: 0, way: fallWay(h.facing, dx || -Math.sin(h.facing), dz || -Math.cos(h.facing)) }; knock = Math.max(knock, HURT.thrown); }
    if (push && knock && l > 0.1 && stands && this.room(Math.atan2(d.x, d.z), knock * 0.16)) this.shove = { x: dx * knock, z: dz * knock, t: 0.16 };
    return { how: r, dx, dz };
  }
  private falls(tell: Tell | null): void {
    if (this.hp > 0) return;
    this.arc?.cancel();
    this.hp = 0; this.alive = false; this.shove = null; this.floored = null;
    this.fight.emit({ type: 'hero_down', tell });
  }
  /** held for a tick, while the others go on */
  stands(): void { this.mercy -= DT; }
  /** held by his own blow, he may let go of it to dodge somebody else's */
  slipsOut(c: FightControls): boolean {
    const a = this.act, h = this.hero;
    if (!this.alive || this.flinch > 0 || this.floored || this.plunge || this.paired || this.landT > 0 || (a?.move.commit && a.t >= a.move.commit[0] && a.t < a.move.commit[1]) || h.stamina < h.dodgeCost) return false;
    return (this.slipping = c.consume('dodge', RULES.buffer));
  }
  /** Moved on his feet: so far that way in so long, and then he stands. In place of whatever else a blow did to move him. Never over an edge */
  step(yaw: number, far: number, secs: number): boolean {
    if (!this.alive || !this.hero.grounded || this.hero.st !== 'move' || !this.room(yaw, far)) return false;
    const v = far / secs;
    this.shove = { x: Math.sin(yaw) * v, z: Math.cos(yaw) * v, t: secs, stops: true };
    this.flinch = Math.max(this.flinch, secs);
    return true;
  }
  /** the rope dart has them: over the floor to its owner, and never across an edge */
  drag(foe: Foe): void {
    const h = this.hero, p = h.pos, dx = foe.pos.x - p.x, dz = foe.pos.z - p.z, d = Math.hypot(dx, dz), way = d - 1.7;
    if (way <= 0 || !h.grounded || !this.fight.nav.lineClear(p, foe.pos)) return;
    const t = 0.34;
    this.shove = { x: (dx / d) * (way / t), z: (dz / d) * (way / t), t };
    this.flinch = Math.max(this.flinch, t);
  }
  /** A level closes every wound. Equipment changes keep the current share of health. */
  /** health over what the level gives: what is sewn into the coat */
  extra = 0;
  /** what they wear is worth (game/items.ts) */
  private bonuses: Readonly<Worn> = BARE;
  get worn(): Readonly<Worn> { return this.bonuses; }
  set worn(w: Readonly<Worn>) {
    if (this.bonuses.fit !== w.fit) { this.pursuitUntil = 0; this.planted = false; }
    this.bonuses = w;
    this.hero.dodgeScale = w.fit === 'guard' ? .75 : 1;
    this.hero.dodgeCost = M.dodgeCost - (this.hasPerk('bell-runner') ? PERKS['bell-runner'].dodge : 0);
    this.hero.climbs = this.hasPerk('riggers-gloves') ? PERKS['riggers-gloves'].climb : 1; this.hero.falls = this.hasPerk('signalmans-coat') ? PERKS['signalmans-coat'].falls : 1;
  }
  hasPerk(id: RewardId): boolean { return this.bonuses.perks?.includes(id) ?? false; }
  grow(level: number, tier: number, extra = this.extra): void {
    const up = level > this.level, share = this.hp / this.maxHp;
    this.level = level; this.tier = tier; this.extra = extra; this.maxHp = (this.fed.health ? Math.round(heroHp(level) * (1 + this.fed.health)) : heroHp(level)) + extra;
    this.hp = this.alive ? this.maxHp * (up ? 1 : share) : 0;
  }
  revive(share = 1): void {
    this.pursuitUntil = 0; this.planted = this.vaulting = false;
    this.hp = Math.ceil(this.maxHp * share); this.alive = true; this.act = null; this.plunge = null; this.shove = null;
    this.airTarget = null; this.airSwings = 0; this.queued = null; this.held = false;
    this.arts.clear();
    this.flinch = 0; this.floored = null; this.slipping = false; this.mercy = 1; this.magazines = fullMagazines(); this.reloading = 0; this.aiming = false; this.edge = 0;
    this.arc?.reset();
  }
}

const STILL: Controls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
const unit = (v: Vec): Vec => { const l = Math.hypot(v.x, v.y, v.z); return { x: v.x / l, y: v.y / l, z: v.z / l }; };
export const lookDir = (l: Look): Vec => { const c = Math.cos(l.pitch); return { x: -Math.sin(l.yaw) * c, y: Math.sin(l.pitch), z: -Math.cos(l.yaw) * c }; };
