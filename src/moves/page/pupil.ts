// Somebody who plays the lessons, with a stick, a camera and buttons and nothing else. He presses what a person would who has
// just been shown: the same presses, whether he has learned it or not.
import type { Look } from '../../actors/mover';
import { Hand } from '../../combat/bot';
import { angDiff, clamp } from '../../core/rng';
import { M } from '../../metrics';
import type { Course } from './course';

/** how fast he turns the picture (rad/s): a thumb's worth. Any faster and the lens swings wide of both of them */
const TURN = 3.4;

export class Pupil {
  readonly hand = new Hand();
  readonly look: Look = { yaw: 0, pitch: -0.12 };
  /** he fights well, and never does what the lesson was: he turns plain blows aside, steps out of hard ones and cuts after them */
  plain = false;
  private wait = 0; private then: { at: number; tap: 'attack' } | null = null; private parried = -9; private t = 0;
  constructor(private readonly c: Course) { c.fight.on((e) => { if (e.type === 'parry') this.parried = this.t; }); c.m.on((e) => { if (e.type === 'did' && e.id === 'pull') this.pulled = this.t; if (e.type === 'full') this.full = this.t; }); }
  private held = 0; private pulled = -9; /** when his blade rang */ private full = -9;
  private tap(a: 'attack' | 'heavy' | 'dodge' | 'parry' | 'grapple' | 'jump', rest = 0.25): void { if (this.wait > 0) return; this.hand.tap(a); this.wait = rest; }
  /** he looks round toward there, no faster than a person */
  private turn(to: number, k: number): void { this.look.yaw += clamp(angDiff(this.look.yaw, to) * k, -TURN * M.tick, TURN * M.tick); }
  think(): void {
    this.plan();
    // (what he means is toward the man; the stick is from the picture, which may not have come round yet)
    const { foe } = this.c, m = this.hand.move, h = this.c.fight.hero.pos;
    if (!foe || this.ahead || (!m.x && !m.y)) return;
    const off = angDiff(this.look.yaw, Math.atan2(foe.pos.x - h.x, foe.pos.z - h.z) - Math.PI), c = Math.cos(off), s = Math.sin(off), { x, y } = m;
    m.x = x * c - y * s; m.y = y * c + x * s;
  }
  /** he means straight on, and not toward anybody */
  private ahead = false;
  private plan(): void {
    this.ahead = false;
    const { c, hand } = this, { fight } = c, { foe } = c, h = fight.hero.pos;
    hand.now += M.tick; this.t += M.tick; this.wait -= M.tick;
    hand.move.x = hand.move.y = 0;
    if (!foe || foe.yielded || !fight.fighter.alive) { hand.release('parry'); return; }
    const x = foe.pos.x - h.x, z = foe.pos.z - h.z, d = Math.hypot(x, z), blind = c.lesson === 'listen' && c.part === 'next';
    if (!blind) this.turn(Math.atan2(x, z) - Math.PI, 0.12);
    if (this.then && this.t >= this.then.at) { hand.tap(this.then.tap); this.then = null; }
    const act = foe.act, left = act && !act.tell.struck ? act.tell.strikeAt - fight.time : Infinity, just = this.t - this.parried, spent = !!act?.tell.struck || foe.st === 'stagger' || foe.st === 'broken';
    const near = (to: number) => { if (d > to) hand.move.y = 1; else if (d < to - 0.5) hand.move.y = -0.5; return Math.abs(d - to) < 0.5; };
    if (c.part === 'boss' || this.plain) {
      // as anybody fights: he turns a plain blow aside, gets out of the way of a hard one, and cuts after it
      if (left < 0.2 && d < 4) { if (act!.a.heavy) { hand.move.x = 1; hand.move.y = 0; this.tap('dodge', 0.6); } else if (!act!.a.feint) this.tap('parry', 0.5); return; }
      const mind = foe.mind as { open?: number; times?: number } | null, once = c.lesson === 'slide' || c.lesson === 'wrap' && c.t < 3;
      if (d > 2) hand.move.y = 1;
      if (d < 2.6 && (spent || just < 0.8 || once || (mind?.open ?? 0) > 0 || ((mind?.times ?? 9) < 2 && left > 0.45))) this.tap('attack', 0.36);
      return;
    }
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
