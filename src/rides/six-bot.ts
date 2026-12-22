// Somebody who has ridden all six before, with a stick and four buttons. `wild`: somebody who has not, and presses everything.
import type { Vec } from '../core/hook';
import { toCar } from '../core/rides';
import { clamp, Rng } from '../core/rng';
import { M } from '../metrics';
import { Bot, Hand } from '../combat/bot';
import { Sledge, SLEDGE, WHEEL, type Six } from './six';

export class SixBot {
  hand = new Hand(); private readonly own = this.hand; private readonly man: Bot; readonly look: { yaw: number; pitch: number };
  private n = 0; private readonly rng: Rng; private to = { x: 0, z: 0 };
  constructor(readonly run: Six, readonly wild = false, seed: number | string = 'six') { this.look = { yaw: run.station.facing + Math.PI, pitch: -0.15 }; this.rng = new Rng(seed); this.man = new Bot(run.fight, undefined, seed); this.man.look = this.look; }
  private go(x: number, z: number, near = 0.12): boolean { const l = Math.hypot(x, z), m = this.hand.move; if (l < near) { m.x = m.y = 0; return true; } const s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw), k = clamp(l * 2.5, 0.35, 1) / l; m.x = (c * x - s * z) * k; m.y = (-s * x - c * z) * k; return false; }
  think(): void {
    const { run, hand } = this, h = run.hero, p = h.pos, ride = run.rides.rides[0], on = run.rides.carrying, middle = (q: Vec, near = 0.25): boolean => this.go(q.x - p.x, q.z - p.z, near);
    hand.now += M.tick; this.n++; hand.move.x = hand.move.y = 0;
    if (this.wild) return this.anything();
    // men on it with him: he fights them as anybody would
    if (run.fight.foes.some((f) => f.alive)) { this.man.think(); this.hand = this.man.hand; return; }
    this.hand = this.own; const often = this.n % 30 === 0;
    switch (run.id) {
      case 'cloud': if (ride.at === 0) { if (middle(ride.cars[0].pose) && often) hand.tap('interact'); } else if (ride.at === 1 && !run.there) this.go(0, 1); break;
      case 'lift': {
        const y = ride.cars[0].pose.y;
        if (!on && p.y < 20) { if (y > 8 || p.z < -10.5) this.go(0, 1); if (p.z > -7.8 && h.grounded && y > 8) hand.tap('jump'); } else if (on && ride.at === 1) this.go(1, 0); else if (on && !run.guards) middle({ x: 1.6, y: 0, z: 1.8 }, 0.4);
        break;
      }
      case 'sledge': {
        const { pose } = ride.cars[0], l = toCar(pose, p);
        if (ride.at === 1) break;
        if (ride.at === 0) { if (!middle(pose) && !on && h.grounded && Math.hypot(l.x, l.z) < 2.2) hand.tap('jump'); else if (on && often) hand.tap('interact'); break; }
        const works = run.works as Sledge, next = works.next(), bend = works.line.bends.find((b) => b.to > ride.s), left = bend ? bend.from - ride.s : 99, stops = (ride.v ** 2 - SLEDGE.bend ** 2) / 4.4;
        if (ride.v > SLEDGE.bend && left < stops + 1.5) hand.press('parry'); else if (ride.v < SLEDGE.bend - 1 || left > stops + 4) hand.release('parry');
        if (next?.what === 'root' && next.t < 0.35) hand.tap('dodge'); if (next?.what === 'gap' && next.t < 0.3) hand.tap('jump');
        break;
      }
      case 'wheel':
        if (on) { const q = on.cars[0].pose; if (Math.abs(q.y - WHEEL.low - 2 * WHEEL.r) < 0.25 && Math.abs(q.x) < 3) this.go(0, 1); else middle(q); }
        else if (p.y < 5) { const b = run.rides.rides.find((x) => { const q = x.cars[0].pose; return Math.abs(q.y - WHEEL.low) < 0.3 && Math.abs(q.x - p.x) < 0.6; }); if (b) this.go(0, -1); else this.go(-p.x, WHEEL.step + 0.8 - p.z); }
        break;
      case 'cable': if (!on) { this.go(-p.x * 2, 1); if (h.grounded && p.z > -0.9 && p.y > 50) hand.tap('jump'); } break;
      case 'weight': {
        const { y } = ride.cars[0].pose;
        if (on) { if (ride.at === 1) this.go(1, 0); } else if (p.y < 20) { if (Math.abs(p.z) > 0.2) this.go(0, -p.z); else if (y < p.y + 0.3 && y > p.y - 1.6 && ride.v > 1) { this.go(-1, 0); hand.tap('jump'); } }
      }
    }
  }
  /** the stick anywhere, and anything pressed, on and round the ride: for the checks that nobody goes through it */
  private anything(): void {
    const { rng, hand, run } = this, h = run.hero, p = h.pos;
    if (this.n % 24 === 1) {
      const near = run.rides.rides.map((r) => r.cars[0].pose).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) - Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z))[0], k = rng.next();
      this.to = k < 0.5 ? { x: near.x - p.x, z: near.z - p.z } : { x: rng.next() * 2 - 1, z: rng.next() * 2 - 1 };
      if (rng.next() < 0.45) hand.tap('jump'); if (rng.next() < 0.2) hand.tap('dodge'); if (rng.next() < 0.35) hand.tap('interact'); if (rng.next() < 0.15) hand.tap('attack'); if (rng.next() < 0.15) hand.press('parry'); else hand.release('parry');
    }
    this.go(this.to.x, this.to.z, 0.05);
  }
}
