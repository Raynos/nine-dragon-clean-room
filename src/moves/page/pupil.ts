// Somebody who plays the lessons, with a stick, a camera and buttons and nothing else. He presses what a person would who has
// just been shown: the same presses, whether he has learned it or not.
import type { Look } from '../../actors/mover';
import { Hand } from '../../combat/bot';
import { angDiff, clamp } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { M } from '../../metrics';
import type { Course } from './course';

/** how fast he turns the picture (rad/s): a thumb's worth. Any faster and the lens swings wide of both of them */
const TURN = 3.4;

export class Pupil {
  readonly hand = new Hand();
  readonly look: Look = { yaw: 0, pitch: -0.12 };
  /** he fights well, and never does what the lesson was: he turns plain blows aside, steps out of hard ones and cuts after them */
  plain = false;
  /** ... or he turns nothing aside, steps out of every blow early, to this side of him (1 his right, -1 his left), and cuts whenever nothing is on its way: the best way round Zhen that anybody has found without a lesson */
  steps: 1 | -1 | null = null; private cutAt = 0;
  private wait = 0; private then: { at: number; tap: 'attack' | 'heavy' | 'dodge'; aside?: true } | null = null; private parried = -9; private t = 0;
  constructor(private readonly c: Course) { c.fight.on((e) => { if (e.type === 'parry') this.parried = this.t; }); c.m.on((e) => { if (e.type === 'did' && e.id === 'pull') this.pulled = this.t; if (e.type === 'did' && e.id === 'relay') this.relayed = this.t; if (e.type === 'full') this.full = this.t; }); }
  private held = 0; private pulled = -9; /** when his blade rang */ private full = -9;
  private tap(a: 'attack' | 'heavy' | 'dodge' | 'parry' | 'grapple' | 'jump', rest = 0.25): void { if (this.wait > 0) return; this.hand.tap(a); this.wait = rest; }
  /** he looks round toward there, no faster than a person */
  private turn(to: number, k: number): void { this.look.yaw += clamp(angDiff(this.look.yaw, to) * k, -TURN * M.tick, TURN * M.tick); }
  think(): void {
    this.plan();
    // (what he means is toward the man; the stick is from the picture, which may not have come round yet)
    const foe = this.whom, m = this.hand.move, h = this.c.fight.hero.pos;
    if (!foe || this.ahead || (!m.x && !m.y)) return;
    const off = angDiff(this.look.yaw, Math.atan2(foe.pos.x - h.x, foe.pos.z - h.z) - Math.PI), c = Math.cos(off), s = Math.sin(off), { x, y } = m;
    m.x = x * c - y * s; m.y = y * c + x * s;
  }
  /** whom he means just now: of several, not always the first */
  private whom: Foe | null = null; private wide = 0; private cuts = 0;
  private meant(): Foe | null {
    const { c } = this, h = c.fight.hero.pos, a = c.fight.fighter.act, up = c.them.filter((f) => f.alive && !f.yielded);
    if (c.part !== 'next' || up.length < 2) return up[0] ?? c.foe;
    // (the one who covers the other, from the moment his first cut has struck)
    if (c.lesson === 'relay' && !this.plain) return a && (a.move.id !== 'cut' || a.t > 0.15) || this.t - this.relayed < 1.2 ? up[1] : up[0];
    return up.reduce((b, f) => (Math.hypot(f.pos.x - h.x, f.pos.z - h.z) < Math.hypot(b.pos.x - h.x, b.pos.z - h.z) ? f : b));
  }
  private relayed = -9;
  /** he means straight on, and not toward anybody */
  private ahead = false;
  private plan(): void {
    this.ahead = false;
    const { c, hand } = this, { fight } = c, foe = this.whom = this.meant(), h = fight.hero.pos;
    hand.now += M.tick; this.t += M.tick; this.wait -= M.tick;
    hand.move.x = hand.move.y = 0;
    if (!foe || foe.yielded || !fight.fighter.alive) { hand.release('parry'); return; }
    const x = foe.pos.x - h.x, z = foe.pos.z - h.z, d = Math.hypot(x, z), blind = c.lesson === 'listen' && c.part === 'next';
    if (!blind) this.turn(Math.atan2(x, z) - Math.PI, 0.12);
    if (this.then && this.t >= this.then.at) { hand.tap(this.then.tap); this.wide = this.then.aside ? this.t + 0.1 : 0; this.then = null; }
    if (this.t < this.wide) { hand.move.x = 1; return; }
    const act = foe.act, left = act && !act.tell.struck ? act.tell.strikeAt - fight.time : Infinity, just = this.t - this.parried, spent = !!act?.tell.struck || foe.st === 'stagger' || foe.st === 'broken';
    const near = (to: number) => { if (d > to) hand.move.y = 1; else if (d < to - 0.5) hand.move.y = -0.5; return Math.abs(d - to) < 0.5; };
    if (this.steps) {
      this.look.yaw = Math.atan2(x, z) - Math.PI;
      if (left < 0.35 && d < 4.8) { hand.move.x = this.steps; return this.tap('dodge', 0.6); }
      if (d > 1.6) hand.move.y = 1;
      if ((spent || left > 0.6) && d < 2.7 && this.t >= this.cutAt) { hand.tap('attack'); this.cutAt = this.t + 0.17; }
      return;
    }
    if (c.part === 'boss' || this.plain) {
      // as anybody fights: he turns a plain blow aside, gets out of the way of a hard one, and cuts after it
      if (left < 0.2 && d < 4) { if (act!.a.heavy) { hand.move.x = 1; hand.move.y = 0; this.tap('dodge', 0.6); } else if (!act!.a.feint) this.tap('parry', 0.5); return; }
      const mind = foe.mind as { open?: number; times?: number } | null, once = c.lesson === 'slide' || c.lesson === 'wrap' && c.t < 3;
      if (d > 2) hand.move.y = 1;
      if (d < 2.6 && (spent || just < 0.8 || once || (mind?.open ?? 0) > 0 || ((mind?.times ?? 9) < 2 && left > 0.45))) this.tap('attack', 0.36);
      return;
    }
    const open = ((foe.mind as { bare?: number } | null)?.bare ?? 0) > 0;
    if (open && c.lesson !== 'relay') { if (c.lesson === 'wedge' && hand.isHeld('heavy')) { if ((this.held += M.tick) > 1) { hand.release('heavy'); this.held = 0; } return; } this.wait = Math.min(this.wait, 0.34); if (d > 1.9) hand.move.y = 1; return this.tap('attack', 0.34); }
    switch (c.lesson) {
      case 'slide': {
        const gate = c.part === 'next' && h.z > 0.9;
        if (gate) { this.ahead = true; this.turn(0, 0.3); hand.move.y = 1; if (h.z < 1.9) this.tap('dodge', 0.7); return; }
        if (left < 0.42 && d < 4.5) { hand.move.y = 1; return this.tap('dodge', 0.7); }
        if (fight.fighter.edge > 0 || spent) { if (d > 2) hand.move.y = 1; return this.tap('attack', 0.34); }
        near(c.part === 'zhen' ? 2.3 : 2.5); return;
      }
      case 'stop': {
        if (just < 0.7) { hand.release('parry'); if (d > 2.2) hand.move.y = 1; return this.tap('attack', 0.34); }
        if (d < 3.7) hand.press('parry'); else hand.move.y = 1;
        return;
      }
      case 'listen': {
        if (just < 0.7) { hand.release('parry'); return this.tap('attack', 0.34); }
        if (c.part === 'zhen' && d > 4.4 && !hand.isHeld('parry')) { hand.move.y = 1; return; }
        hand.press('parry'); return;
      }
      case 'inch': {
        // the end of his reach, and no nearer: from there on he lets go of the stick
        const to = 2.75;
        if (d > to + 0.08) { hand.move.y = Math.min(1, (d - to) * 1.5 + 0.32); return; }
        if (d < to - 0.25 && c.part === 'zhen') { hand.move.y = -0.6; return; }
        if (c.part === 'zhen' && !(left > 0.1 && left < 0.26)) return;
        if (Math.hypot(fight.hero.vel.x, fight.hero.vel.z) < 1) this.tap('attack', 0.65);
        return;
      }
      case 'wrap': {
        if (just < 0.7 && fight.fighter.counter > 0) { this.wait = Math.min(this.wait, 0.05); return this.tap('heavy', 0.12); }
        if (just < 1.6) { if (d > 2.2) hand.move.y = 1; return this.tap('attack', 0.34); }
        if (left < 0.14) return this.tap('parry', 0.4);
        near(2.3); return;
      }
      case 'false-cut': {
        if (left < 0.16) return this.tap('parry', 0.5);
        if (!near(2.2) || left < 0.5) return;
        if (this.wait <= 0 && !fight.fighter.act && fight.hero.stamina > 30) { this.tap('heavy', 1); this.then = { at: this.t + 0.13, tap: 'attack' }; }
        return;
      }
      case 'break': {
        // into his cut, with the heavy one already on its way up
        near(2.2);
        if (left < 0.24 && fight.hero.stamina > 30) this.tap('heavy', 0.9);
        return;
      }
      case 'turn': {
        if (just < 0.05) return; // (he lets the stick go with the parry)
        if (just < 0.32) { hand.move.x = 1; return; }
        if (just < 1.5) { if (d > 2) hand.move.y = 1; return this.tap('attack', 0.34); }
        if (left < 0.14) return this.tap('parry', 0.5);
        if (left > 0.3) near(2.3);
        return;
      }
      case 'change': {
        const a = fight.fighter.act;
        if (a?.move.id === 'cut') { if (a.t > a.move.next * 0.7) { hand.move.x = 1; this.tap('attack', 0.5); } return; }
        if (left < 0.45) { if (d < 5) { hand.move.y = -1; this.tap('dodge', 0.6); } return; }
        if (near(2.1) && !a) this.tap('attack', 0.1);
        return;
      }
      case 'pull': {
        if (left < 0.45 && d > 1.9) return this.tap('grapple', 0.9);
        if (spent || this.t - this.pulled < 1.1) { if (d > 2) hand.move.y = 1; return this.tap('attack', 0.34); }
        near(4.2); return;
      }
      case 'drop': {
        // off the ledge, a jump, and the cut on the way down
        if (h.y > 1.5 && fight.hero.grounded) { hand.move.y = 1; if (h.z < 4.6) this.tap('jump', 0.5); return; }
        if (!fight.hero.grounded) { hand.move.y = d > 1 ? 1 : 0; if (fight.hero.vel.y < 2) this.tap('attack', 0.2); return; }
        return;
      }
      case 'yoke': {
        // he lets them come, and does not begin before all of them are there
        const near4 = c.them.every((f) => Math.hypot(f.pos.x - h.x, f.pos.z - h.z) < 2.7);
        if (this.wait > 0 || (!near4 && !this.cuts)) return;
        if (this.cuts < 3) { this.cuts++; this.tap('attack', 0.36); } else { this.cuts = 0; this.tap('heavy', 1.4); }
        return;
      }
      case 'rise': {
        if (left < 0.16) return this.tap('parry', 0.5);
        if (this.wait > 0 || left < 0.6 || fight.hero.stamina < 55) return;
        if (d < 3.4) { hand.move.y = -1; if (d > 2.6) return; }
        else hand.move.y = 1;
        if (d < 5.4) { this.tap('dodge', 1.6); this.then = { at: this.t + 0.24, tap: 'heavy' }; }
        return;
      }
      case 'snuff': { if (d > 1.6) hand.move.y = 0.6; else this.tap('attack', 1); return; }
      case 'wedge': {
        if (hand.isHeld('heavy') && this.wait < 0.6 && !fight.fighter.act) hand.release('heavy');
        if (left < 0.22) { hand.release('heavy'); hand.move.x = 1; return this.tap('dodge', 0.6); }
        if (near(2.3) && left > 0.5 && !fight.fighter.act && fight.hero.stamina > 30 && this.wait <= 0) { hand.press('heavy'); this.held = 0; this.wait = 0.8; }
        return;
      }
      case 'short': {
        if (left < 0.12) { hand.move.x = 1; return this.tap('dodge', 0.6); }
        if (d > 1.25) hand.move.y = 0.5; else this.tap('attack', 0.5);
        return;
      }
      case 'toss': {
        if (just < 0.42) { if (just > 0.04) hand.move.y = 1; return; }
        const thrown = fight.shots.live.some((s) => s.by !== 'hero' && Math.hypot(s.p.x - h.x, s.p.z - h.z) < s.speed * 0.15);
        if (thrown || left < 0.14) this.tap('parry', 0.3);
        return;
      }
      case 'joint': {
        // out of its way by a step, and in again behind it
        if (spent && act) { return this.tap('attack', 0.5); }
        if (left < 0.5) { if (d < 3.1) hand.move.y = -1; return; }
        near(2.7); return;
      }
      case 'half-step': {
        if (spent) { this.wait = Math.min(this.wait, act && act.t < 0.05 ? 0 : 0.3); return this.tap('attack', 0.3); }
        if (left < 0.2) { hand.move.x = 1; return this.tap('dodge', 0.5); }
        near(2); return;
      }
      case 'swerve': {
        if (!near(2.3) || this.wait > 0 || fight.fighter.act || left < 1 || fight.hero.stamina < 45) return;
        this.tap('heavy', 1.4); this.then = { at: this.t + 0.12, tap: 'dodge', aside: true };
        return;
      }
      case 'relay': {
        const a = fight.fighter.act;
        if (this.t - this.relayed < 1.2) { if (a && a.t > 0.2) this.tap('attack', 0.3); return; }
        if (a?.move.id === 'cut') { if (a.t > 0.15) { hand.move.y = 1; this.tap('attack', 0.5); } return; }
        if (left < 0.14) return this.tap('parry', 0.5);
        if (near(2.1) && !a && left > 0.5) this.tap('attack', 0.12);
        return;
      }
      case 'stoop': {
        // off the edge, the umbrella open, and down from it
        if (h.y > 1.5 && fight.hero.grounded) { hand.move.y = 1; if (h.z < 7.7) hand.press('jump'); return; }
        if (fight.hero.st === 'glide') { hand.move.y = 1; if (d < 9) { this.tap('attack', 0.4); } return; }
        if (fight.hero.grounded) hand.release('jump'); else hand.move.y = 1;
        return;
      }
      case 'draw': {
        const a = fight.fighter.act;
        if (hand.isHeld('heavy')) { if ((this.held += M.tick) > 1.7 || left < 0.12 || (this.full >= 0 && this.t - this.full > 0.2)) { hand.release('heavy'); this.held = 0; this.full = -9; this.wait = 1.2; } return; }
        // (out of her reach again before she comes round)
        if (c.part === 'zhen' && d < 3.4 && !a) { hand.move.y = -1; return this.tap('dodge', 0.45); }
        if (left < 0.35 && !a) { if (act!.a.heavy) { hand.move.x = 1; return this.tap('dodge', 0.6); } return this.tap('parry', 0.5); }
        if (near(c.part === 'zhen' ? 4.6 : 2.9) && !a && this.wait <= 0 && fight.hero.stamina > 30) hand.press('heavy');
        return;
      }
    }
  }
}
