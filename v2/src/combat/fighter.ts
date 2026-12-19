// The Courier in a fight: swings, bolts, the hook on a foe, drop strikes, and being hit. It wraps the Mover
// and never changes it: each tick it reads the buttons first, hands the Mover what is left of them, and pushes
// the hero's speed for a lunge. Every number is in data.ts.
//
// Responsive first: a press made too early waits (RULES.buffer), a dodge cancels nearly anything, a jump
// anything after the blow, and a swing turns to a foe near the stick by itself.
import type { Controls, Look, Mover, MoveAction } from '../actors/mover';
import { pickAnchor, type Anchor, type Vec } from '../core/hook';
import type { Action } from '../core/input';
import { angDiff, clamp, TAU } from '../core/rng';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { foeHit, heroHit, heroHp } from './balance';
import { RULES, WEAPONS, type Melee, type Move, type Ranged, type WeaponId } from './data';
import type { Hit, Tell } from './events';
import type { Fight } from './fight';

/** what a fight reads of the sticks and buttons: core/input.ts, or a bot */
export interface FightControls {
  move: { x: number; y: number };
  isHeld(a: Action): boolean;
  heldFor(a: Action): number;
  consume(a: Action, buffer?: number): boolean;
}

const DT = M.tick;
const rad = (deg: number) => (deg / 360) * TAU;

export class Fighter {
  hp: number;
  readonly maxHp: number;
  melee: 'jian' | 'butterfly' = 'jian';
  /** which hand is up: melee is played in third person, ranged in first */
  drawn: 'melee' | 'ranged' = 'melee';
  /** 0 third person .. 1 first person, and 0 .. 1 down the sights */
  fp = 0;
  sights = 0;
  aiming = false;
  ammo: number = WEAPONS.crossbow.mag;
  reloading = 0;
  charge = 0;
  /** the swing it is in */
  act: { move: Move; weapon: WeaponId; t: number; yaw: number; lunge: number; hit: Set<Foe>; arc: number } | null = null;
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
  private queued: 'attack' | 'heavy' | null = null;
  private landT = 0;
  private flinch = 0;
  private mercy = 0;
  private dodgeT = -1;
  private cool = 0;
  private drive: { x: number; z: number; t: number } | null = null;
  private airSwings = 0;
  private quiet = 0;
  private lastHook: Anchor | null = null;
  private spread = 0;

  constructor(private readonly fight: Fight, readonly hero: Mover, readonly level: number, readonly tier: number) { this.hp = this.maxHp = heroHp(level); }

  get weapon(): Melee | Ranged { return WEAPONS[this.drawn === 'melee' ? this.melee : 'crossbow']; }
  has(w: WeaponId): boolean { return this.level >= WEAPONS[w].unlock; }
  get eye(): Vec { const p = this.hero.pos; return { x: p.x, y: p.y + RULES.eyeHeight, z: p.z }; }
  get down(): boolean { return !this.alive; }
  /** nothing can land now */
  get safe(): boolean { return this.plunge !== null || this.landT > 0 || (this.dodgeT >= 0 && this.dodgeT < RULES.dodgeSafe); }

  private free(): boolean { return this.flinch <= 0 && !this.plunge && this.landT <= 0 && this.alive; }

  // ---------------------------------------------------------------- before the Mover
  before(c: FightControls, look: Look): Controls {
    const h = this.hero;
    this.flinch -= DT; this.mercy -= DT; this.cool -= DT; this.hookCool -= DT; this.edge -= DT; this.landT -= DT; this.chainT += DT; this.quiet += DT;
    this.dodgeT = h.st === 'dodge' ? Math.max(0, this.dodgeT) + DT : -1;
    if (h.grounded) this.airSwings = 0;
    if (this.quiet > RULES.restAfter && this.alive && !this.fight.fighting) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * RULES.restRate * DT);
    if (h.st === 'dodge' || h.st === 'zip') this.act = null;
    if (!this.act) this.queued = null;
    if (!this.alive) return STILL;

    this.swap(c);
    this.aimHook(look);
    const sy = Math.sin(look.yaw), cy = Math.cos(look.yaw), wx = -sy * c.move.y + cy * c.move.x, wz = -cy * c.move.y - sy * c.move.x;
    const stick = Math.hypot(wx, wz) > 0.3 ? Math.atan2(wx, wz) : null;

    if (this.plunge) this.tickPlunge();
    else if (this.free() && (h.st === 'move' || h.st === 'glide' || h.st === 'dive')) {
      this.sights = clamp(this.sights + (this.aiming ? DT : -DT) / RULES.aimTime, 0, 1);
      if (this.drawn === 'ranged') this.tickRanged(c, look); else this.tickMelee(c, stick);
    }
    const toward = this.drawn === 'ranged' && h.st !== 'glide' && h.st !== 'dive' ? 1 : 0;
    this.fp = clamp(this.fp + (toward ? DT : -DT) / RULES.drawTime, 0, 1);

    this.tickAct(stick !== null);
    if (this.drive) {
      this.drive.t -= DT;
      this.push(this.drive.x, this.drive.z);
      if (this.drive.t <= 0) this.drive = null;
    }
    return this.pass(c);
  }

  /** the buttons and the stick, less what the fight has taken */
  private pass(c: FightControls): Controls {
    const held = this.plunge !== null || this.drive !== null || this.flinch > 0 || this.landT > 0 || this.act !== null;
    const k = held ? 0 : this.aiming ? RULES.aimPace : 1;
    const a = this.act, t = a?.t ?? 0;
    const struck = !a || t >= a.move.wind + a.move.active;
    const may = (b: MoveAction): boolean => {
      if (this.plunge || this.landT > RULES.dropEnd / 2) return false;
      if (b === 'dodge') return this.flinch <= 0 && !(a?.move.commit && t >= a.move.commit[0] && t < a.move.commit[1]);
      return this.flinch <= 0 && struck;
    };
    return {
      move: { x: c.move.x * k, y: c.move.y * k },
      isHeld: (b) => c.isHeld(b),
      heldFor: (b) => c.heldFor(b),
      consume: (b, buffer = 0) => {
        if (!may(b)) return false;
        if (b === 'grapple' && this.hookFoe) { if (c.consume(b)) this.hookIt(this.hookFoe); return false; }
        if (!c.consume(b, Math.max(buffer, b === 'grapple' ? 0.16 : RULES.buffer))) return false;
        if (b !== 'grapple') this.act = null;
        return true;
      },
    };
  }

  // ---------------------------------------------------------------- after the Mover
  after(look: Look): void {
    const h = this.hero;
    if (this.act) h.facing = this.act.yaw;
    else if (this.drawn === 'ranged' && this.fp > 0.5 && h.st === 'move') h.facing = look.yaw + Math.PI;
    // the one mark on the screen is the thing the tap takes
    if (this.hookFoe) h.hook = null;
    if (this.plunge && h.grounded) this.slam();
  }

  // ---------------------------------------------------------------- weapons in hand
  private swap(c: FightControls): void {
    const draw = (to: 'melee' | 'ranged') => {
      if (to === 'ranged' && !this.has('crossbow')) return;
      this.drawn = to; this.act = null; this.chain = 0; this.aiming = false; this.charge = 0;
      this.fight.emit({ type: 'draw', weapon: this.weapon.id });
    };
    if (c.consume('holster')) draw(this.drawn === 'melee' ? 'ranged' : 'melee');
    if (c.consume('nextRanged') && this.drawn !== 'ranged') draw('ranged');
    if (c.consume('nextMelee')) {
      if (this.drawn === 'melee' && this.has('butterfly')) this.melee = this.melee === 'jian' ? 'butterfly' : 'jian';
      draw('melee');
    }
  }

  // ---------------------------------------------------------------- melee
  private tickMelee(c: FightControls, stick: number | null): void {
    const w = WEAPONS[this.melee], a = this.act, h = this.hero;
    if (a && a.t < a.move.next) {
      // once the blade is live, the next press is kept until its turn, hit-stop and all
      if (a.t >= a.move.wind) for (const b of ['attack', 'heavy'] as const) if (c.consume(b, RULES.buffer)) this.queued = b;
      return;
    }
    const pressed = (b: 'attack' | 'heavy') => c.consume(b, RULES.buffer) || this.queued === b;
    if (h.st !== 'move' || !h.grounded) {
      if (pressed('attack') && !this.startPlunge() && h.st === 'move' && this.airSwings < w.lights.length) { this.airSwings++; this.swing(w, w.lights[this.nextLight(w)], stick); }
      return;
    }
    if (h.stamina >= (w.heavy.stamina ?? 0) && pressed('heavy')) { h.stamina -= w.heavy.stamina ?? 0; this.chain = 0; this.swing(w, w.heavy, stick); }
    else if (pressed('attack')) this.swing(w, w.lights[this.nextLight(w)], stick);
  }
  private nextLight(w: Melee): number {
    if (!this.act && this.chainT > RULES.chainReset) this.chain = 0;
    return this.chain++ % w.lights.length;
  }

  /** the foe a swing turns to: near, and near the way the stick points */
  private target(reach: number, stick: number | null): Foe | null {
    const p = this.hero.pos, yaw = stick ?? this.hero.facing;
    let best: Foe | null = null, bs = Infinity;
    for (const f of this.fight.foes) {
      if (!f.open) continue;
      const dx = f.pos.x - p.x, dz = f.pos.z - p.z, d = Math.hypot(dx, dz) - f.kind.radius;
      if (d > reach || Math.abs(f.pos.y - p.y) > 1.8) continue;
      if (d > 1.2 && this.fight.hidden(f)) continue;
      const off = Math.abs(angDiff(yaw, Math.atan2(dx, dz)));
      if (stick !== null && off > rad(RULES.turnTo) && d > 1) continue; // no stick: whoever is there, behind too
      const s = d + off * 1.4 + (f.st === 'down' || f.st === 'fallen' ? 1 : 0);
      if (s < bs) { bs = s; best = f; }
    }
    return best;
  }

  private swing(w: Melee, move: Move, stick: number | null): void {
    this.queued = null;
    const h = this.hero, p = h.pos;
    const f = this.target(move.reach + move.lunge + RULES.reachOut, stick);
    const yaw = f ? Math.atan2(f.pos.x - p.x, f.pos.z - p.z) : stick ?? h.facing;
    let lunge = stick === null ? 0.2 * move.lunge : 0.5 * move.lunge;
    if (f) {
      const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z);
      lunge = clamp(d - f.kind.radius - move.reach * 0.55, 0, move.lunge);
      if (move.through && this.room(yaw, d + move.through)) lunge = Math.min(d + move.through, move.lunge + move.through);
    }
    if (!this.room(yaw, lunge)) lunge = 0;
    this.act = { move, weapon: w.id, t: 0, yaw, lunge, hit: new Set(), arc: move.arc };
    this.fight.emit({ type: 'swing', weapon: w.id, move: move.id, heavy: !!move.heavy });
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
    const step = move.through ? live : move.wind;
    if (a.lunge && a.t < step) this.push(Math.sin(a.yaw) * (a.lunge / step), Math.cos(a.yaw) * (a.lunge / step));
    else if (a.lunge && a.t < step + DT) this.push(0, 0);
    if (!this.hero.grounded && a.t < live) this.hero.vel.y = Math.max(this.hero.vel.y, 0); // it hangs for the cut
    a.t += DT;
    if (a.t >= move.wind && a.t < live + DT) {
      if (move.wide && a.hit.size === 0 && a.arc === move.arc) this.elbow(a);
      this.cut(a);
    }
    // the stick takes over as soon as the next swing could
    if (a.t >= (moving ? move.next : move.end)) { this.act = null; this.chainT = 0; }
  }
  /** a long blade wants room: a wall at either hand cuts the arc down */
  private elbow(a: NonNullable<Fighter['act']>): void {
    const p = this.hero.pos, x = Math.cos(a.yaw), z = -Math.sin(a.yaw);
    if (!this.fight.phys.cast(p.x, p.y + 1.1, p.z, x, 0, z, RULES.elbow) && !this.fight.phys.cast(p.x, p.y + 1.1, p.z, -x, 0, -z, RULES.elbow)) return;
    a.arc = RULES.elbowArc;
    this.fight.emit({ type: 'clang' });
  }

  private cut(a: NonNullable<Fighter['act']>): void {
    const p = this.hero.pos, { move } = a, w = WEAPONS[a.weapon];
    for (const f of this.fight.foes) {
      if (!f.open || a.hit.has(f)) continue;
      const dx = f.pos.x - p.x, dz = f.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d - f.kind.radius > move.reach || f.pos.y > p.y + 2.2 || f.pos.y + f.kind.height < p.y - 0.6) continue;
      if (d > 0.8 && Math.abs(angDiff(a.yaw, Math.atan2(dx, dz))) > rad(a.arc) / 2) continue;
      if (!this.fight.clear({ x: p.x, y: p.y + 1.2, z: p.z }, f.chest)) continue;
      if (!move.heavy && f.slips()) continue;
      a.hit.add(f);
      const sharp = this.edge > 0 ? RULES.slipMul : 1;
      const l = d || 1;
      this.land(f, { weapon: a.weapon, move: move.id, base: w.base, mul: move.mul * sharp, poise: move.poise, knock: move.knock, heavy: !!move.heavy, stop: move.stop, dx: dx / l, dz: dz / l, at: f.chest });
    }
    if (a.hit.size) this.edge = 0;
  }

  /** every blow of the hero's goes through here: damage, hit-stop, the confirmation */
  land(f: Foe, b: { weapon: Hit['weapon']; move: string; base: number; mul: number; poise: number; knock: number; heavy: boolean; stop: number; dx: number; dz: number; at: Vec; drop?: boolean }): Hit {
    const fight = this.fight, front = Math.abs(angDiff(f.facing, Math.atan2(-b.dx, -b.dz)));
    const behind = front > rad(120) && f.st !== 'down' && f.st !== 'fallen' && !b.drop, crit = fight.rng.chance(RULES.critChance);
    const amount = heroHit({ heroLevel: this.level, foeLevel: f.level, tier: this.tier, base: b.base, mul: b.mul, behind, crit, roll: fight.rng.next() });
    const r = f.hit({ amount, poise: b.poise, knock: b.knock, heavy: b.heavy, dx: b.dx, dz: b.dz, drop: b.drop, bolt: b.weapon === 'crossbow' });
    const hit: Hit = { foe: f, weapon: b.weapon, move: b.move, amount: r.amount, crit, behind, blocked: r.blocked, killed: r.killed, at: b.at, stop: r.blocked ? 2 : Math.min(RULES.stopMax, b.stop + (r.killed ? RULES.stopKill : 0)) };
    fight.freeze(hit.stop);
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
    const h = this.hero, air = this.airUnder();
    if (air < RULES.dropAir) return false;
    let best: Foe | null = null, bd = Infinity;
    for (const f of this.fight.foes) {
      const drop = h.pos.y - f.pos.y, d = Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z);
      if (!f.open || drop < RULES.dropAir * 0.8 || d > RULES.dropAim + drop * 0.5 || d >= bd || !this.fight.clear(this.eye, f.chest)) continue;
      bd = d; best = f;
    }
    if (!best && h.st !== 'move') return false;
    h.st = 'move';
    this.act = null;
    this.plunge = { from: h.pos.y, foe: best, t: 0 };
    return true;
  }
  private tickPlunge(): void {
    const p = this.plunge!, h = this.hero;
    p.t += DT;
    h.vel.y = -RULES.dropSpeed + M.gravityDown * DT;
    if (p.foe?.alive) {
      const dx = p.foe.pos.x - h.pos.x, dz = p.foe.pos.z - h.pos.z, d = Math.hypot(dx, dz), t = Math.max(DT, (h.pos.y - p.foe.pos.y) / RULES.dropSpeed);
      const s = Math.min(M.airCarry, Math.max(0, d - 0.5) / t);
      if (d > 0.1) { this.push((dx / d) * s, (dz / d) * s); h.facing = Math.atan2(dx, dz); }
    } else this.push(0, 0);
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
      this.land(f, { weapon: 'drop', move: 'drop strike', base: w.base, mul: i ? mul * RULES.dropSplash : mul, poise: RULES.dropPoise, knock: i ? 5 : 2, heavy: true, stop: RULES.dropStop, dx: (f.pos.x - p.x) / l, dz: (f.pos.z - p.z) / l, at: f.chest, drop: true });
    });
    this.fight.emit({ type: 'drop_strike', at: { ...p }, height: fall, hits: near.length });
  }

  // ---------------------------------------------------------------- the hook on a foe
  /** foes stand among the anchors and the same rule picks (core/hook.ts): heading, camera, distance */
  private aimHook(look: Look): void {
    const h = this.hero, f = this.fight;
    this.hookFoe = null;
    if (h.st === 'zip' || h.st === 'vault' || h.st === 'stun' || this.hookCool > 0 || !f.foes.length) { this.lastHook = null; return; }
    const eye = h.eye, cp = Math.cos(look.pitch);
    const foes = f.foes.filter((x) => x.open && x.hookRest <= 0 && x.st !== 'air' && Math.hypot(x.pos.x - eye.x, x.pos.y - eye.y, x.pos.z - eye.z) < M.grappleRange + 2 && !f.hidden(x))
      .map((x): Anchor & { foe?: Foe } => ({ ...x.chest, id: `foe-${x.id}`, land: x.pos, foe: x }));
    if (!foes.length) { this.lastHook = null; return; }
    const pick: (Anchor & { foe?: Foe }) | null = pickAnchor(
      { eye, heading: h.facing, view: { x: -Math.sin(look.yaw) * cp, y: Math.sin(look.pitch), z: -Math.cos(look.yaw) * cp } },
      [...f.place.anchors.near(eye, M.grappleRange), ...foes], (a) => f.clear(eye, a, 0.5), this.lastHook,
    );
    this.lastHook = pick;
    this.hookFoe = pick?.foe ?? null;
  }
  private hookIt(foe: Foe): void {
    const h = this.hero, p = h.pos, f = this.fight, dx = foe.pos.x - p.x, dz = foe.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
    this.hookFoe = null;
    this.act = null;
    h.facing = Math.atan2(dx, dz);
    if (foe.kind.heavy) {
      // too heavy to pull: the rope takes the hero there instead, onto the near side of it
      this.hookCool = RULES.hookRest;
      foe.hookRest = RULES.yankRest / 2;
      const by = { x: foe.pos.x - (dx / d) * 1.4, y: foe.pos.y, z: foe.pos.z - (dz / d) * 1.4 };
      h.zip = { a: { ...foe.chest, id: `foe-${foe.id}`, land: f.nav.nearest(by, 1.5) ?? { ...foe.pos } }, t: 0, speed: M.zipSpeed, stuck: 0 };
      h.hook = null; h.grounded = false; h.sprinting = false; h.st = 'zip';
      f.emit({ type: 'reel', foe });
      return;
    }
    this.hookCool = RULES.hookRest;
    const to = Math.min(RULES.yankTo, d);
    foe.yank({ x: p.x + (dx / d) * to, y: p.y + 0.1, z: p.z + (dz / d) * to });
    f.freeze(3);
    f.emit({ type: 'yank', foe });
    this.quiet = 0;
  }

  // ---------------------------------------------------------------- first person
  private tickRanged(c: FightControls, look: Look): void {
    const w = WEAPONS.crossbow, h = this.hero;
    if (c.consume('aim')) this.aiming = !this.aiming; // a press, not a hold: the same for a mouse and a thumb
    if (h.st !== 'move') this.aiming = false;
    this.aimFoe = this.nearCrosshair(look);
    if (c.consume('reload') && this.ammo < w.mag && this.reloading <= 0) this.reload();
    if (this.reloading > 0) {
      this.reloading -= DT;
      if (this.reloading > 0) return;
      this.ammo = w.mag;
      this.fight.emit({ type: 'reload', done: true });
    }
    const was = this.charge;
    this.charge = this.aiming && this.ammo > 0 && this.cool <= 0 ? Math.min(1, this.charge + DT / w.charge) : 0;
    if (was < 1 && this.charge >= 1) this.fight.emit({ type: 'charged' });
    this.spread = w.spread * (this.aiming ? 0.2 : 1) * (1 + Math.hypot(h.vel.x, h.vel.z) * 0.25);
    if (this.fp < RULES.drawn || this.cool > 0) return;
    if (c.isHeld('fire') || c.consume('fire', RULES.buffer) || c.consume('attack', RULES.buffer)) this.fireBolt(look);
    else if (this.ammo <= 0) this.reload();
  }
  private reload(): void { this.reloading = WEAPONS.crossbow.reload; this.charge = 0; this.fight.emit({ type: 'reload', done: false }); }

  /** the foe nearest the crosshair, for the help it gives a thumb */
  private nearCrosshair(look: Look): Foe | null {
    const e = this.eye, d = lookDir(look);
    let best: Foe | null = null, bo: number = RULES.assistLook;
    for (const f of this.fight.foes) {
      if (!f.open) continue;
      const c = f.chest, x = c.x - e.x, y = c.y - e.y, z = c.z - e.z, l = Math.hypot(x, y, z);
      if (l > WEAPONS.crossbow.range) continue;
      const off = Math.acos(clamp((x * d.x + y * d.y + z * d.z) / l, -1, 1)) - Math.atan2(f.kind.radius, l);
      if (off < bo && !this.fight.hidden(f) && this.fight.clear(e, c)) { bo = off; best = f; }
    }
    return best;
  }
  private fireBolt(look: Look): void {
    const w = WEAPONS.crossbow, fight = this.fight, e = this.eye, charged = this.charge >= 1;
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
    const p = { x: e.x + d.x * 0.3, y: e.y - 0.08 + d.y * 0.3, z: e.z + d.z * 0.3 };
    fight.shots.fire({
      by: 'hero', p, d, speed: charged ? w.charged.speed : w.speed, far: w.range, r: charged ? 0.1 : 0.05, charged,
      onFoe: (f, at) => {
        const l = Math.hypot(d.x, d.z) || 1, head = at.y > f.pos.y + f.kind.height * 0.8;
        this.land(f, { weapon: 'crossbow', move: charged ? 'charged bolt' : head ? 'head shot' : 'bolt', base: w.base, mul: (charged ? w.charged.mul : 1) * (head ? w.head : 1), poise: charged ? w.charged.poise : w.poise, knock: w.knock, heavy: charged, stop: charged ? w.charged.stop : w.stop, dx: d.x / l, dz: d.z / l, at });
        if (charged) this.arcs(f);
      },
    });
    fight.emit({ type: 'fire', charged, from: p, to: { x: p.x + d.x * w.range, y: p.y + d.y * w.range, z: p.z + d.z * w.range } });
  }
  /** the current runs over wet ground, foe to foe */
  private arcs(first: Foe): void {
    const w = WEAPONS.crossbow, fight = this.fight, done = new Set([first]);
    let from = first, mul: number = w.charged.mul;
    for (let i = 0; i < w.charged.jumps && fight.wet(from.pos); i++) {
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
    if (!this.alive) return false;
    if (this.safe) {
      const slip = this.dodgeT >= 0 && this.dodgeT < RULES.slipWindow;
      if (slip) { this.edge = RULES.slipTime; this.hero.stamina = Math.min(M.staminaMax, this.hero.stamina + RULES.slipStamina); }
      this.fight.emit({ type: 'evade', tell, slip });
      return false;
    }
    if (this.mercy > 0) return false;
    const amount = foeHit(tell.foe.level, this.level, mul);
    this.hp -= amount;
    this.mercy = RULES.mercy;
    this.quiet = 0;
    this.flinch = heavy ? RULES.flinchHeavy : RULES.flinch;
    this.act = null; this.chain = 0; this.charge = 0;
    const h = this.hero, l = Math.hypot(d.x, d.z);
    if (knock && l > 0.1 && h.grounded && (h.st === 'move' || h.st === 'dodge') && this.room(Math.atan2(d.x, d.z), knock * 0.16)) this.drive = { x: (d.x / l) * knock, z: (d.z / l) * knock, t: 0.16 };
    this.fight.freeze(heavy ? 6 : 3);
    this.fight.emit({ type: 'hurt', tell, amount, hp: Math.max(0, this.hp) });
    if (this.hp <= 0) { this.hp = 0; this.alive = false; this.drive = null; this.fight.emit({ type: 'hero_down', tell }); }
    return true;
  }
  /** the rope dart has them: over the floor to its owner, and never across an edge */
  drag(foe: Foe): void {
    const h = this.hero, p = h.pos, dx = foe.pos.x - p.x, dz = foe.pos.z - p.z, d = Math.hypot(dx, dz), way = d - 1.7;
    if (way <= 0 || !h.grounded || !this.fight.nav.lineClear(p, foe.pos)) return;
    const t = 0.34;
    this.drive = { x: (dx / d) * (way / t), z: (dz / d) * (way / t), t };
    this.flinch = Math.max(this.flinch, t);
  }
  revive(): void {
    this.hp = this.maxHp; this.alive = true; this.act = null; this.plunge = null; this.drive = null;
    this.flinch = 0; this.mercy = 1; this.ammo = WEAPONS.crossbow.mag; this.reloading = 0; this.aiming = false; this.edge = 0;
  }

  /** sets the hero's level speed for this tick: the Mover eases it off by this much before it moves */
  private push(x: number, z: number): void {
    const k = Math.exp((this.hero.grounded ? M.groundStop : M.airDrift) * DT);
    this.hero.vel.x = x * k; this.hero.vel.z = z * k;
  }
}

const STILL: Controls = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
const unit = (v: Vec): Vec => { const l = Math.hypot(v.x, v.y, v.z); return { x: v.x / l, y: v.y / l, z: v.z / l }; };
export const lookDir = (l: Look): Vec => { const c = Math.cos(l.pitch); return { x: -Math.sin(l.yaw) * c, y: Math.sin(l.pitch), z: -Math.cos(l.yaw) * c }; };
