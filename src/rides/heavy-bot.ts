// Somebody who knows the four grey rooms. `wild`: somebody who does not, and presses everything.
import { Hand } from '../combat/bot';
import { toCar } from '../core/rides';
import { clamp, Rng } from '../core/rng';
import { M } from '../metrics';
import { crankOf, GATE, IRON, PUMP, STORM, type HeavyRun } from './heavy';

export class HeavyBot {
  readonly hand = new Hand(); readonly look: { yaw: number; pitch: number };
  private n = 0; private readonly rng: Rng; private to = { x: 0, z: 0 };
  constructor(readonly run: HeavyRun, readonly wild = false, seed: number | string = 'heavy') { this.look = { yaw: run.station.facing + Math.PI, pitch: -0.15 }; this.rng = new Rng(seed); }
  /** the stick towards a place in the room; true when he is there */
  private to_(x: number, z: number, near = 0.15): boolean { const { pos: p } = this.run.hero; return this.go(x - p.x, z - p.z, near); }
  private go(x: number, z: number, near = 0.12): boolean { const l = Math.hypot(x, z), m = this.hand.move; if (l < near) { m.x = m.y = 0; return true; } const s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw), k = clamp(l * 2.5, 0.35, 1) / l; m.x = (c * x - s * z) * k; m.y = (-s * x - c * z) * k; return false; }
  think(): void {
    const { run, hand } = this, h = run.hero, p = h.pos; hand.now += M.tick; this.n++; hand.move.x = hand.move.y = 0; if (this.wild) return this.anything();
    switch (run.id) {
      case 'gate': {
        const wind = crankOf(run)!, [, steel] = run.rides.rides;
        if (!wind.asking.done) { if (this.to_(GATE.crank.x, GATE.crank.z - 0.35, 0.3)) hand.press('interact'); return; }
        hand.release('interact'); if (p.z < 1) { if (Math.abs(p.x) > 0.6 && p.z > -1.6) this.to_(p.x + 0.1, -2.2); else if (Math.abs(p.x) > 0.3) this.to_(0, -2.2, 0.3); else this.to_(0, 2); } else if (steel.at === null && Math.abs(p.z - GATE.steel.z) > 0.2 && steel.s > 2.1) this.to_(0.4, GATE.steel.z);
        return;
      }
      case 'pumps': {
        const on = run.rides.carrying, mine = run.rides.rides.slice(0, PUMP.n).filter((r) => r.at === null && r.cars[0].pose.z > -22).sort((a, b) => a.s - b.s)[0]; if (run.there) return;
        if (on) { if (h.grounded) { const l = toCar(on.cars[0].pose, p); if (l.y < 1.8) { this.go(-Math.sign(l.x), 0); if (this.n % 40 === 0) hand.tap('jump'); } else this.go(-l.x, -l.z * 0.4, 0.3); } else this.go(-Math.sign(p.x), 0); return; }
        if (!mine) { this.to_(0.3, -10); return; }
        // he lets the first one push him; and gets on the next, from the side
        const { z } = mine.cars[0].pose, first = mine === run.rides.rides[0] && z < 8; if (first) { if (z < -14) this.to_(0.3, -8); return; }
        if (Math.abs(p.z - z) > 1.4) this.to_(Math.abs(p.x) < 1.9 ? 2.6 : Math.max(2.3, p.x), Math.abs(p.x) < 1.9 ? p.z : z + 0.8, 0.3); else { this.go(-1, 0.15); if (h.grounded && p.x < 2 && this.n % 30 === 0) hand.tap('jump'); }
        return;
      }
      case 'iron': if (this.to_(IRON.hinge.x + 0.9, 1.9, 0.2) && this.n % 30 === 0) hand.tap('interact'); return;
      case 'storm': { const small = run.rides.rides[2]; if (small.at !== 2) { if (small.at === null && small.to === 1 || small.at === 0) { if (small.s < 6) this.to_(0.2, -0.2); } else this.to_(STORM.small.x, -2.5); } else if (Math.abs(p.x - STORM.small.x) > 0.25 && p.z < 1) this.to_(STORM.small.x, -2.5); else this.to_(STORM.small.x, 4); }
    }
  }
  /** the stick anywhere, and mostly at what moves; and anything pressed */
  private anything(): void {
    const { rng, hand, run } = this, h = run.hero, p = h.pos;
    if (this.n % 24 === 1) {
      const near = run.rides.rides.map((r) => r.cars[0].pose).filter((q) => q.y > -20).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), it = near[Math.floor(rng.next() * Math.min(2, near.length))], k = rng.next();
      this.to = it && k < 0.6 ? { x: it.x - p.x + (rng.next() - 0.5) * 2, z: it.z - p.z + (rng.next() - 0.5) } : { x: rng.next() * 2 - 1, z: rng.next() * 2 - 1 };
      if (rng.next() < 0.4) hand.tap('jump'); if (rng.next() < 0.25) hand.tap('dodge'); if (rng.next() < 0.35) hand.press('interact'); else hand.release('interact'); if (rng.next() < 0.15) hand.tap('attack'); if (rng.next() < 0.15) hand.press('parry'); else hand.release('parry');
    }
    this.go(this.to.x, this.to.z, 0.05);
  }
}
