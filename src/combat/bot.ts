// Somebody to fight: a player made of ordinary input. It sees what a player sees (where foes are, which
// telegraphs are up), a human moment late, and it has the stick, the camera and the buttons, nothing else.
// The tests measure fights with it and `?arena=1&bot=1` watches it play.
import type { SpringCamera } from '../actors/camera';
import type { Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import type { Action } from '../core/input';
import { angDiff, clamp, Rng } from '../core/rng';
import type { Foe } from '../foes/foe';
import { pathLength, type Way } from '../foes/nav';
import { M } from '../metrics';
import { RULES, WEAPONS } from './data';
import { tellLive, type Tell } from './events';
import type { FightControls } from './fighter';
import type { Fight } from './fight';
import { HURT } from './hurt';

/** a hand on the pad: the same questions core/input.ts answers, on the fight's clock */
export class Hand implements FightControls {
  move = { x: 0, y: 0 };
  now = 0;
  private down = new Map<Action, number>();
  private pressed = new Map<Action, number>();
  press(a: Action) { if (!this.down.has(a)) { this.down.set(a, this.now); this.pressed.set(a, this.now); } }
  release(a: Action) { this.down.delete(a); }
  tap(a: Action) { this.press(a); this.release(a); }
  isHeld(a: Action) { return this.down.has(a); }
  heldFor(a: Action) { return this.down.has(a) ? this.now - this.down.get(a)! : 0; }
  consume(a: Action, buffer = 0.16) {
    const t = this.pressed.get(a);
    if (t === undefined || this.now - t > buffer + 1e-9) return false;
    this.pressed.delete(a);
    return true;
  }
}

export interface Skill {
  /** seconds from anything happening to knowing it: between these two, drawn again for every telegraph */
  react: readonly [number, number];
  /** how often it sees a blow coming at all */
  heed: number;
  /** ... and this share of that for one off the screen, or while another blow is already on its way */
  heedHard: number;
  /** ... and this share of one it has never met before; by the third time it knows it */
  heedNew: number;
  /** how often it misreads one it saw: dodges at the wind-up, not the blow, or steps the wrong way */
  misread: number;
  /** this share of the blows it heeds it meets with the blade, where that will do */
  parry: number;
  /** presses a button at most this often (s) */
  press: number;
  /** presses dodge this long before the blow, give or take */
  early: number;
  jitter: number;
  /** aim error (rad) */
  aim: number;
}
/** an ordinary player: reads most wind-ups, misses or misreads some, and presses a bit early or late */
export const ORDINARY: Skill = { react: [0.25, 0.35], heed: 0.82, heedHard: 0.65, heedNew: 0.5, misread: 0.12, parry: 0.3, press: 0.16, early: 0.16, jitter: 0.07, aim: 0.025 };
/** holds attack and walks at them */
export const CARELESS: Skill = { react: [0.3, 0.4], heed: 0, heedHard: 0, heedNew: 0, misread: 0, parry: 0, press: 0.16, early: 0, jitter: 0, aim: 0.04 };

export interface BattleTask {
  target?: Foe;
  control?: { at: Vec; hold?: number };
}

export class Bot {
  look: Look = { yaw: 0, pitch: 0 };
  /** a real camera in its hands: it plays by this one, and turns it as a thumb busy with buttons does */
  private cam: SpringCamera | null = null;
  private swipe = 0;
  foe: Foe | null = null;
  /** where it goes when there is nobody to fight */
  goal: Vec | null = null;
  private plans = new Map<Tell, { off: number; heed: boolean; react: number; wrong: 'early' | 'way' | null; parry: boolean }>();
  /** what it has seen of the foe it fights, oldest first: it acts on the picture of a moment ago */
  private past: { t: number; foe: Foe; st: Foe['st']; guarding: boolean; struck: boolean; hook: boolean; loose: boolean }[] = [];
  private pressT = 0;
  /** the attacks it has met, and how often: hand it on to the next bot and that one is on its second try */
  met = new Map<string, number>();
  private rng: Rng;
  private way: Way[] | null = null;
  private wayTo: Vec | null = null;
  private wayT = 0;
  private hookT = 0;
  private stoodT = 0;
  private onUntil = -1;
  private dodgeDir: { x: number; z: number } | null = null;
  private readonly deliberate = new WeakSet<Tell>();

  constructor(readonly fight: Fight, readonly skill: Skill = ORDINARY, seed: number | string = 'bot', readonly use: { ranged?: boolean; hook?: boolean; heavy?: boolean } = { ranged: true, hook: true, heavy: true }, readonly hand = new Hand()) { this.rng = new Rng(seed); }

  holds(cam: SpringCamera): this { this.cam = cam; this.look = cam; return this; }

  /** world stick */
  private stick(x: number, z: number, k = 1): void {
    const s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw), m = this.hand.move;
    m.x = (c * x - s * z) * k; m.y = (-s * x - c * z) * k;
  }

  /** reads the fight and sets the hand for this tick */
  think(parryAgainst?: Foe, task?: BattleTask): void {
    const { fight: f, hand, skill } = this, p = f.hero.pos;
    hand.now += M.tick;
    this.hookT -= M.tick; this.wayT -= M.tick; this.pressT -= M.tick;
    hand.move.x = hand.move.y = 0;
    if (!f.fighter.alive) { hand.release('fire'); return; }
    this.choose();
    if (task?.target?.open && task.target.awake) this.foe = task.target;
    const t = this.foe;
    if (t) this.lookAt(t);
    if (parryAgainst?.open && this.waitForParry(parryAgainst)) return;
    const saw = t ? this.see(t) : null;
    if (this.dodge()) return;
    if (task?.control) {
      const { at, hold } = task.control;
      hand.release('fire');
      if (hold === undefined) this.walkTo(at, Math.hypot(at.x - p.x, at.z - p.z));
      else if (hold > 0) hand.press('interact');
      else hand.tap('interact');
      return;
    }
    if (!t || !saw) {
      hand.release('fire');
      if (this.goal) {
        const x = this.goal.x - p.x, z = this.goal.z - p.z;
        this.turn(angDiff(this.look.yaw, Math.atan2(-x, -z)) * 0.08, -0.05 * (this.look.pitch + 0.08));
        this.walkTo(this.goal, Math.hypot(x, z));
      }
      return;
    }

    const dx = t.pos.x - p.x, dz = t.pos.z - p.z, d = Math.hypot(dx, dz) || 1e-3, up = t.pos.y - p.y;
    const reachable = Math.abs(up) < 1.5 && (!t.perched || t.walkable);
    if (f.fighter.drawn === 'ranged') {
      if (!this.wantsBow(t, d)) { hand.tap('holster'); return; }
      return this.shoot(t, d);
    }
    if (this.use.ranged && this.wantsBow(t, d) && f.fighter.has('crossbow') && f.hero.grounded) { hand.tap('holster'); return; }
    // the hook: a runner, a man on a balcony, a jiangshi's talisman
    if (this.use.hook && saw.hook && f.fighter.hookFoe === t && this.hookT <= 0 && (!reachable || t.kind.brain === 'fetch' || saw.loose) && !t.kind.heavy) { this.hookT = 1; hand.tap('grapple'); return; }
    const anchor = f.hero.hook;
    if (this.use.hook && !reachable && up > 1.5 && anchor && this.hookT <= 0 && f.hero.grounded && Math.abs(anchor.land.y - t.pos.y) < 2) { this.hookT = 1.5; hand.tap('grapple'); return; }

    if (f.fighter.finish || f.fighter.counter > 0 && d < 5) { this.stick(dx / d, dz / d, 0.5); this.tap('attack'); return; }
    const w = WEAPONS[f.fighter.melee], near = d - t.kind.radius;
    // hold off at the edge of its reach while a blow it has seen is on the way
    const threat = this.coming(t);
    if (reachable && near < w.lights[0].reach + 0.8 && !(threat && threat.left < 0.35 && this.plans.get(threat.tell)?.heed) &&
        (!task || f.clear(f.fighter.eye, t.chest))) {
      this.stick(dx / d, dz / d, near > 1 ? 1 : 0.35);
      const rest = saw.st === 'stagger' || saw.st === 'broken' || saw.st === 'down' || saw.st === 'fallen' || (saw.st === 'attack' && saw.struck);
      const heavy = this.use.heavy && f.hero.stamina > 60 && ((saw.guarding && !rest) || saw.st === 'fallen' || (rest && t.kind.elite));
      if (heavy) this.tap('heavy');
      else if (!saw.guarding || rest || !this.use.heavy) this.tap('attack');
      else this.stick(dz / d, -dx / d); // a guard up: round it until the stamina is back
      return;
    }
    // (where he can see somebody up there, but not get at him: a moment, and then on, up to the foot of it)
    const at = reachable || f.time < this.onUntil ? null : this.vantage(t);
    if (!at || Math.hypot(at.x - p.x, at.z - p.z) > 0.8) this.stoodT = 0; else if ((this.stoodT += M.tick) > 1.5) this.onUntil = f.time + 3;
    this.walkTo(at ?? t.pos, d);
  }
  private tap(a: Action): void { if (this.pressT <= 0) { this.pressT = this.skill.press; this.hand.tap(a); } }
  /** A guard that only opens to a parry calls for a different approach from trading cuts. */
  private waitForParry(foe: Foe): boolean {
    const { fight: f, hand } = this, { hero, fighter } = f, p = hero.pos;
    hand.release('fire');
    if (fighter.drawn === 'ranged') { hand.tap('holster'); return true; }
    const d = Math.hypot(p.x - foe.pos.x, p.z - foe.pos.z);
    const blow = f.director.tells.find((t) => t.foe === foe && !t.struck && !t.done && !t.cancelled);
    if (blow && (blow.attack.heavy || blow.attack.strike !== 'arc')) return false;
    if (blow && this.lands(blow) && d <= blow.attack.reach && f.clear(fighter.eye, foe.chest)) {
      if (blow.locked && blow.strikeAt - f.time <= .07 && hero.grounded && hero.st === 'move' && !this.deliberate.has(blow)) {
        this.deliberate.add(blow);
        hand.tap('parry');
      }
    } else if (d > 2.35) this.walkTo(foe.pos, d);
    return true;
  }
  /** the foe as it was one reaction ago; null until it has been looked at that long */
  private see(t: Foe): Bot['past'][number] | null {
    const now = this.fight.time, { past } = this, late = now - (this.skill.react[0] + this.skill.react[1]) / 2;
    if (past.length && past[past.length - 1].foe !== t) past.length = 0;
    past.push({ t: now, foe: t, st: t.st, guarding: t.guarding, struck: !!t.act?.tell.struck, hook: this.fight.fighter.hookFoe === t, loose: t.loose });
    while (past.length > 1 && past[1].t <= late) past.shift();
    return past[0].t <= late ? past[0] : null;
  }
  /** out from under a balcony: the nearest spot that can see who is up there */
  private spot: { for: Foe; at: Vec | null; t: number } | null = null;
  private vantage(t: Foe): Vec | null {
    const f = this.fight, p = f.hero.pos;
    if (this.spot?.for === t && f.time - this.spot.t < 2) return this.spot.at;
    let best: Vec | null = null, bd = Infinity;
    for (let r = 4; r <= 18; r += 2) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * Math.PI, q = f.nav.nearest({ x: t.pos.x + Math.sin(a) * r, y: p.y, z: t.pos.z + Math.cos(a) * r }, r > 12 ? 2 : 1);
      if (!q || !f.clear({ ...q, y: q.y + 1.5 }, t.chest)) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < bd) { bd = d; best = q; }
    }
    this.spot = { for: t, at: best, t: f.time };
    return best;
  }

  private choose(): void {
    // (somebody up on a perch is out of a sword's reach: whoever he can walk to comes first)
    const f = this.fight, p = f.hero.pos, bow = this.use.ranged && f.fighter.has('crossbow');
    let best: Foe | null = null, bs = Infinity;
    for (const x of f.foes) {
      if (!x.open || !x.awake) continue;
      const s = Math.hypot(x.pos.x - p.x, (x.pos.y - p.y) * 2, x.pos.z - p.z) * (x.kind.brain === 'fetch' ? 0.6 : 1) + (x.kind.elite ? 4 : 0) + (x.st === 'fallen' ? 3 : 0) - (x === this.foe ? 1.5 : 0) - (x.broken ? 3 : 0) + (!bow && x.perched && !x.walkable ? 30 : 0);
      if (s < bs) { bs = s; best = x; }
    }
    this.foe = best;
  }
  private turn(yaw: number, pitch: number): void {
    if (this.cam) this.cam.turn(-yaw, -pitch); else { this.look.yaw += yaw; this.look.pitch += pitch; }
  }
  private lookAt(t: Foe): void {
    if (this.cam && this.fight.fighter.drawn === 'melee') return this.glance(this.cam, t);
    const f = this.fight, e = f.fighter.eye, c = t.chest, dx = c.x - e.x, dy = c.y - e.y, dz = c.z - e.z, k = 1 - Math.exp(-9 * M.tick), wob = this.skill.aim;
    const yaw = Math.atan2(-dx, -dz) + Math.sin(f.time * 2.3) * wob, pitch = Math.atan2(dy, Math.hypot(dx, dz)) + Math.sin(f.time * 3.1) * wob;
    this.turn(angDiff(this.look.yaw, yaw) * k, (clamp(pitch, -1.2, 1.2) - this.look.pitch) * k);
  }

  /** in a melee the right thumb is on the buttons: it swipes only when whoever it fights has left the screen */
  private glance(cam: SpringCamera, t: Foe): void {
    const p = this.fight.hero.pos, d = angDiff(cam.yaw, Math.atan2(p.x - t.pos.x, p.z - t.pos.z));
    if (Math.abs(d) > 0.6) this.swipe += M.tick; else if (Math.abs(d) < 0.25) this.swipe = 0;
    if (this.swipe > 0.35) cam.turn(-clamp(d, -3.5 * M.tick, 3.5 * M.tick), 0);
  }

  // ---------------------------------------------------------------- not being hit
  private coming(t: Foe): { tell: Tell; left: number } | null {
    const tell = t.act?.tell;
    return tell && !tell.struck && t.act!.a.mul > 0 ? { tell, left: tell.strikeAt - this.fight.time } : null;
  }
  /** would it land where the hero stands? */
  private lands(t: Tell): boolean {
    const p = this.fight.hero.pos, a = t.attack;
    if (a.strike === 'arc' || a.strike === 'ring') return Math.hypot(p.x - t.foe.pos.x, p.z - t.foe.pos.z) < a.reach + (a.lunge ?? 0) + 0.8 && Math.abs(p.y - t.foe.pos.y) < 2.5;
    if (a.strike === 'leap') return !!t.spot && Math.hypot(p.x - t.spot.x, p.z - t.spot.z) < a.reach + 0.8;
    if (a.strike === 'shot' || a.strike === 'pull') return true;
    return a.strike === 'dash';
  }
  private dodge(): boolean {
    const { fight: f, hand, skill } = this, p = f.hero.pos;
    for (const t of this.plans.keys()) if (!tellLive(t)) this.plans.delete(t);
    // on his back: a roll away from whoever put him there, as soon as he can and has understood it
    if (f.fighter.floored) {
      const o = this.foe?.pos ?? p, l = Math.hypot(p.x - o.x, p.z - o.z) || 1;
      if (f.fighter.floored.t >= HURT.roll + skill.react[0] / 2 && f.hero.stamina >= f.hero.dodgeCost) { this.dodgeDir = { x: (p.z - o.z) / l, z: (o.x - p.x) / l }; this.stick(this.dodgeDir.x, this.dodgeDir.z); hand.tap('dodge'); }
      return true;
    }
    if (this.dodgeDir && f.hero.st === 'dodge') { this.stick(this.dodgeDir.x, this.dodgeDir.z); return true; }
    this.dodgeDir = null;
    for (const t of f.director.tells) {
      if ((t.struck && t.attack.strike !== 'dash') || t.attack.mul === 0) continue;
      let plan = this.plans.get(t);
      if (!plan) {
        const hard = !f.inView(t.foe) || [...this.plans.keys()].some((o) => o.foe !== t.foe && !o.struck), wrong = this.rng.chance(skill.misread);
        const name = `${t.foe.kind.id} ${t.attack.id}`, met = this.met.get(name) ?? 0, known = Math.min(1, skill.heedNew + (met * (1 - skill.heedNew)) / 2);
        this.met.set(name, met + 1);
        this.plans.set(t, plan = { off: this.rng.range(-1, 1) * skill.jitter, heed: this.rng.chance(skill.heed * (hard ? skill.heedHard : 1) * known), react: this.rng.range(skill.react[0], skill.react[1]), wrong: wrong ? (this.rng.chance(0.5) ? 'early' : 'way') : null, parry: !t.attack.heavy && t.attack.strike !== 'shot' && t.attack.strike !== 'pull' && this.rng.chance(skill.parry) });
      }
      // a bullet, or a man coming down a line, takes a moment to arrive
      const fly = t.attack.speed ? Math.hypot(p.x - t.foe.pos.x, p.z - t.foe.pos.z) / t.attack.speed : 0;
      if (plan.parry && plan.heed && f.fighter.drawn === 'melee' && f.hero.grounded) {
        // the blade up a little before it lands: early, and the blow comes when it is down again
        if (f.time < (plan.wrong ? t.t0 + plan.react : Math.max(t.t0 + plan.react, t.strikeAt + fly - 0.12 + plan.off * 1.2)) || !this.lands(t)) continue;
        hand.tap('parry');
        this.plans.set(t, { ...plan, heed: false });
        return true;
      }
      const at = plan.wrong === 'early' ? t.t0 + plan.react : Math.max(t.t0 + plan.react, t.strikeAt + fly * 0.8 - skill.early + plan.off);
      if (!plan.heed || f.time < at || !this.lands(t) || f.hero.stamina < f.hero.dodgeCost || f.hero.st !== 'move') continue;
      // across a line, or round the side of a swing
      const dx = p.x - t.foe.pos.x, dz = p.z - t.foe.pos.z, d = Math.hypot(dx, dz) || 1, s = this.rng.sign();
      const ways = [[(-dz / d) * s, (dx / d) * s], [(dz / d) * s, (-dx / d) * s], [dx / d, dz / d]];
      const go = plan.wrong === 'way' ? [-dx / d, -dz / d] : ways.find(([x, z]) => f.nav.lineClear(p, { x: p.x + x * 3, y: p.y, z: p.z + z * 3 })) ?? ways[2];
      this.dodgeDir = { x: go[0], z: go[1] };
      this.stick(go[0], go[1]);
      hand.tap('dodge');
      this.plans.set(t, { ...plan, heed: false });
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- getting there
  private walkTo(to: Vec, d: number): void {
    const f = this.fight, p = f.hero.pos;
    if (this.wayT <= 0 || !this.wayTo || Math.hypot(to.x - this.wayTo.x, to.y - this.wayTo.y, to.z - this.wayTo.z) > 2) {
      this.wayT = 0.4;
      this.wayTo = { ...to };
      this.way = f.nav.lineClear(p, to) ? [{ ...to }] : f.nav.path(p, f.nav.nearest(to, 4) ?? to);
    }
    while (this.way && this.way.length > 1 && Math.hypot(this.way[0].x - p.x, this.way[0].z - p.z) < 0.5) this.way.shift();
    const w = this.way?.[0] ?? to, x = w.x - p.x, z = w.z - p.z, l = Math.hypot(x, z);
    if (l > 0.1 && (this.way || d > 2)) this.stick(x / l, z / l);
  }
  /** how far it is on foot; the tests use it */
  walk(to: Vec): number { const w = this.fight.nav.path(this.fight.hero.pos, to); return w ? pathLength(this.fight.hero.pos, w) : Infinity; }

  private wantsBow(t: Foe, d: number): boolean {
    if (!this.use.ranged) return false;
    const f = this.fight, out = Math.abs(t.pos.y - f.hero.pos.y) > 1.5 || d > 9;
    return out && d > 5 && d < 24 && f.clear(f.fighter.eye, t.chest) && !f.hidden(t) && !t.guarding;
  }
  private shoot(t: Foe, d: number): void {
    const f = this.fight, e = f.fighter.eye, c = t.chest, hand = this.hand;
    const yaw = Math.atan2(-(c.x - e.x), -(c.z - e.z)), pitch = Math.atan2(c.y - e.y, d);
    const on = Math.hypot(angDiff(this.look.yaw, yaw), this.look.pitch - pitch) < Math.atan2(t.kind.radius, d) + RULES.assistTouch;
    if (on) hand.press('fire'); else hand.release('fire');
    const s = Math.sin(f.time * 0.9) > 0 ? 1 : -1, x = (c.x - e.x) / d, z = (c.z - e.z) / d;
    if (f.nav.lineClear(f.hero.pos, { x: f.hero.pos.x - z * s, y: f.hero.pos.y, z: f.hero.pos.z + x * s })) this.stick(-z * s, x * s, 0.8);
  }
}
