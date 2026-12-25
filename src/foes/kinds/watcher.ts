// The watcher drone has no weapon. It has a lamp. The round of light on the ground comes after you slower than you run, and
// if it stays on you for a second you are marked: the next line you throw is cut, and every gun drone knows where you are.
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { flat } from '../field';
import { Flight, over } from '../flight';
import type { Blow, Foe } from '../foe';
import type { Grip, Mind, OwnKind, Shown } from '../mind';

/** how high it hangs (m); how fast its light goes (m/s), how wide it is, and how long it takes (s) */
const HIGH = 3.9, /** before a narrow picture, whose upper third is the screen's own */ LOW = 2.8, LIGHT = 4.3, WIDE = 1.5, SURE = 1.1, DT = 1 / 60;

export class Watcher implements Mind {
  readonly look: Shown = { stance: 'hover', spot: null, hot: 0 };
  readonly dogged = true;
  readonly flight: Flight;
  private round = 0;
  /** where a narrow picture looks (the way round him, rad): it hangs there and sways, for going all round him it would be out of the picture most of the time */
  ahead: (() => number | null) | null = null;
  private told = -9;
  /** it has seen enough: it puts its light out and flies off, away from him and up */
  leaves = false;
  readonly stays = true;
  constructor(private f: Foe, private b: Grip) { this.flight = new Flight(f, b, 6.5); this.round = f.id * 2.4; }
  tick(): void {
    const { f, look } = this;
    if (f.st === 'fight' || !this.flight.up) { if (!this.flight.up) { look.spot = null; look.hot = 0; } return; }
    look.hot = Math.max(0, look.hot! - DT * 2);
  }
  fight(): boolean {
    const { f, b, look, flight } = this, { fight } = f, h = fight.hero.pos;
    // round you, never over you: from straight above there would be no light to run out of
    if (this.leaves) { const x = f.pos.x - h.x, z = f.pos.z - h.z, d = Math.hypot(x, z) || 1; look.spot = null; look.hot = 0; flight.want(over(f, h.x + (x / d) * 16, h.z + (z / d) * 16, HIGH + 4)); return true; }
    this.round += DT * 0.45;
    const front = this.ahead?.() ?? null, at = front === null ? this.round : front + Math.sin(this.round * 2) * 0.28;
    flight.want(over(f, h.x + Math.sin(at) * 5.5, h.z + Math.cos(at) * 5.5, front === null ? HIGH : LOW));
    b.face(h, 3);
    if (fight.markedBy) { look.spot = null; look.hot = 0; return true; }
    const g = fight.heroGround, near = flat(f.pos, h) < 13;
    if (!near) { look.spot = null; look.hot = 0; return true; }
    // it starts under the machine and comes across
    const s: Vec = look.spot ??= { ...over(f, f.pos.x, f.pos.z, 0) }, x = g.x - s.x, z = g.z - s.z, d = Math.hypot(x, z), step = Math.min(d, LIGHT * DT);
    if (d > 1e-3) { s.x += (x / d) * step; s.z += (z / d) * step; }
    s.y = g.y;
    const seen = d < WIDE && fight.clear(f.chest, { x: h.x, y: h.y + 1.2, z: h.z }) && !fight.inSmoke(g);
    // (heard once, not at every step along its rim)
    if (seen && !look.hot && fight.time > this.told + SURE) { this.told = fight.time; fight.emit({ type: 'lit', foe: f }); }
    look.hot = clamp(look.hot! + (seen ? DT / SURE : -DT / 0.6), 0, 1);
    if (look.hot >= 1) { fight.mark(f); look.hot = 0; look.spot = null; }
    return true;
  }
  struck(b: Blow): void { this.flight.knocked(b); this.look.hot = 0; }
  move(): boolean { return this.flight.move(); }
}

export const kind: OwnKind = {
  id: 'watcher', family: 'machine', name: 'Watcher drone', zh: '監視機', levels: [7, 20], outline: 'A flat ring in the air with one round eye hung under it, and a beam from the eye to the ground.',
  asks: 'Keep out of its light. The hook brings it down where a blade can reach.',
  hp: 0.62, speed: 6.5, keep: 6, poise: 1, radius: 0.5, height: 0.5,
  attacks: [], mind: (f, b) => new Watcher(f, b),
};
