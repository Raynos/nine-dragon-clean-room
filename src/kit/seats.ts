// The seats that tear loose on a tilted floor (K4b: the theatre in M6, step 14). They come down it, faster and faster, and he
// has a child on each arm and has to get up it. Plain numbers and no renderer.
//
//   const seats = new Seats(hero, { from, to, lanes, tilt }, seed);   seats.tick() once a tick, after he has moved
//
// Each one shakes for most of a second before it lets go, and there is always one lane that nothing comes down. What hits him
// costs him, and throws him back down the floor; the children never have a scratch (M6, rule 7).
// Cost: a sum for each seat in a tick, no rays.
import { Rng } from '../core/rng';
import { M } from '../metrics';
import type { Carrier } from './carry';

export const SEATS = {
  /** it shakes (s), and from how soon to how soon the next lot goes (s): at first, and at the end */
  shakes: 0.85, every: [2.1, 1.35],
  /** how it gathers speed (m/s2) and how fast it can get (m/s) */
  pulls: 7, most: 8.5,
  /** half of one: across, along and up (m) */
  half: [0.62, 0.36], high: 0.95,
  /** what it costs him (pts), and how he goes back with it: this fast (m/s), so long (s); and nothing else hits him for so long (s) */
  hurts: 17, back: 6, reels: 0.4, spares: 1.1,
} as const;
export interface Seat { readonly lane: number; z: number; v: number; t: number; hit: boolean; readonly turn: number }
export interface Slope { /** top and bottom (z, the top the smaller) */ top: number; foot: number; /** the lanes' middles (x) */ lanes: readonly number[]; /** how high the floor is there */ y(z: number): number }

export class Seats {
  readonly list: Seat[] = [];
  hits = 0; t = 0;
  /** the lane nothing comes down in this lot */
  free: number;
  private next = 0.6; private reel = 0; private spare = 0;
  private readonly rng: Rng; private readonly r = (): number => this.rng.next();
  onEvent: ((e: { type: 'shakes' | 'goes' | 'hits'; seat: Seat }) => void) | null = null;
  constructor(readonly hero: Carrier, readonly slope: Slope, seed = 1, /** until when they come at their quickest (s) */ readonly grows = 14) { this.rng = new Rng(seed); this.free = Math.floor(this.r() * slope.lanes.length); }
  tick(): void {
    const DT = M.tick, { hero: h, slope } = this, n = slope.lanes.length;
    this.t += DT; this.spare -= DT;
    if ((this.next -= DT) <= 0) {
      const k = Math.min(1, this.t / this.grows);
      this.next = SEATS.every[0] + (SEATS.every[1] - SEATS.every[0]) * k;
      // (the gap goes over by one lane, and always goes: he can get to it, and he has to)
      this.free += this.free === 0 ? 1 : this.free === n - 1 ? -1 : this.r() < 0.5 ? 1 : -1;
      for (let i = 0; i < n; i++) if (i !== this.free) { const s: Seat = { lane: i, z: slope.top + 0.4 + this.r() * 0.7, v: 0, t: 0, hit: false, turn: (this.r() - 0.5) * 0.9 }; this.list.push(s); this.onEvent?.({ type: 'shakes', seat: s }); }
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i], was = s.t; s.t += DT;
      if (s.t < SEATS.shakes) continue;
      if (was < SEATS.shakes) this.onEvent?.({ type: 'goes', seat: s });
      s.v = Math.min(SEATS.most, s.v + SEATS.pulls * DT); s.z += s.v * DT;
      if (s.z > slope.foot + 3) { this.list.splice(i, 1); continue; }
      if (this.spare > 0 || s.hit || Math.abs(h.pos.x - slope.lanes[s.lane]) > SEATS.half[0] + M.bodyRadius * 0.8 || Math.abs(h.pos.z - s.z) > SEATS.half[1] + M.bodyRadius * 0.8 || h.pos.y - slope.y(s.z) > SEATS.high) continue;
      s.hit = true; this.hits++; this.reel = SEATS.reels; this.spare = SEATS.spares; h.hurt(SEATS.hurts); this.onEvent?.({ type: 'hits', seat: s });
    }
    if (this.reel > 0) { this.reel -= DT; h.drive(0, SEATS.back); }
  }
}
