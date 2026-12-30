// A fight on something that moves (row P8). The deck is one flat top of one car: its foes find their way on it, and it takes
// them, their shots and the marks of their blows along. Everything is worked out in the car's own frame.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { fromCar, toCar, type Ride } from '../core/rides';
import { angDiff, clamp } from '../core/rng';
import type { Nav, Way } from '../foes/nav';
import { M } from '../metrics';
import { SafetyLine } from './line';

const MARGIN = M.bodyRadius + M.bodySkin + 0.1;
/** who is so far over or under the deck (m) is not on it */
const OVER = 6, UNDER = 0.65;

export class Deck implements Nav {
  constructor(readonly ride: Ride, readonly car: number, readonly y: number, readonly hx = ride.spec.car.hx, readonly hz = ride.spec.car.hz) {}
  get pose() { return this.ride.cars[this.car].pose; }
  /** a place on it, in its own frame */
  point(x: number, z: number): Vec { return fromCar(this.pose, { x, y: this.y, z }); }
  /** Where a boot touches the sheet, allowing for sole probes up to 10 cm high. */
  surface(p: Vec): Vec | null {
    const l = toCar(this.pose, p);
    return Math.abs(l.x) <= this.hx && Math.abs(l.z) <= this.hz && Math.abs(l.y - this.y) <= .12 ? this.point(l.x, l.z) : null;
  }
  nearest(p: Vec, r = Infinity): Vec | null {
    const l = toCar(this.pose, p), q = this.point(clamp(l.x, MARGIN - this.hx, this.hx - MARGIN), clamp(l.z, MARGIN - this.hz, this.hz - MARGIN));
    return Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) <= r ? q : null;
  }
  path(_from: Vec, to: Vec): Way[] | null { const p = this.nearest(to, 1.6); return p && [p]; }
  lineClear(from: Vec, to: Vec): boolean { return this.on(from) && this.on(to); }
  /** over it, by so much at most */
  on(p: Vec, before = false, rim = 0): boolean {
    const car = this.ride.cars[this.car], l = toCar(before ? car.prev : car.pose, p);
    return Math.abs(l.x) <= this.hx + rim && Math.abs(l.z) <= this.hz + rim && l.y > this.y - UNDER && l.y < this.y + OVER;
  }
}

/** the company's own, as they come in the opening */
export const GUARDS = ['baton', 'baton', 'baton', 'shield', 'baton', 'baton', 'rifle'] as const;
/** a safety line for somebody on this deck, clipped to the middle of it beside him: thrown over the side he hangs, and climbs back */
export function clip(deck: Deck, p: Vec): SafetyLine {
  const l = toCar(deck.pose, p), hx = deck.hx + 0.5, hz = deck.hz + 0.5;
  return new SafetyLine(deck.point(0, clamp(l.z, 1 - deck.hz, deck.hz - 1)), deck.hx + 1.6, (at) => {
    const q = toCar(deck.pose, at), dx = hx - Math.abs(q.x), dz = hz - Math.abs(q.z);
    if (dx <= 0 || dz <= 0) return;
    if (dx < dz) q.x = q.x < 0 ? -hx : hx; else q.z = q.z < 0 ? -hz : hz;
    Object.assign(at, fromCar(deck.pose, q));
  });
}

export class DeckFight {
  constructor(readonly fight: Fight, readonly deck: Deck) {}
  /** is he on it? Then the whole fight is moved together, at the end of its tick (FightSetup.aboard) */
  get aboard(): boolean { return this.deck.ride.aboard === this.deck.car; }
  /** right after the rides have moved */
  moved(): void {
    const { fight, deck } = this, car = deck.ride.cars[deck.car];
    // (once he stands on it its hatch is shut for good: else it opened under the men each time he fell)
    if (!deck.ride.lidKept && fight.hero.grounded && deck.on(fight.hero.pos)) deck.ride.lidKept = true;
    if (car.prev === car.pose) return;
    const move = (p: Vec): Vec => fromCar(car.pose, toCar(car.prev, p)), yaw = angDiff(car.prev.yaw, car.pose.yaw);
    if (this.aboard) {
      if (!fight.hero.grounded) Object.assign(fight.heroGround, move(fight.heroGround));
      if (fight.fighter.act) fight.fighter.act.yaw += yaw;
    }
    for (const f of fight.foes) if (!f.gone && f.nav === deck) {
      // (his line's clip rides on the deck, and he with it for as long as he hangs)
      if (f.line) Object.assign(f.line.at, move(f.line.at));
      if (f.line?.guide) Object.assign(f.line.guide, move(f.line.guide));
      if (f.line?.held || deck.on(f.pos, true, 0.3)) f.carry(move, yaw);
    }
    for (const s of fight.shots.live) {
      if (!deck.on(s.p, true, 0.4)) continue;
      const tip = move({ x: s.p.x + s.d.x, y: s.p.y + s.d.y, z: s.p.z + s.d.z });
      s.p = move(s.p); s.d = { x: tip.x - s.p.x, y: tip.y - s.p.y, z: tip.z - s.p.z };
    }
  }
}
