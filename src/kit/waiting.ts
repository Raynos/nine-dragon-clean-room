// People who wait to be carried, and where they are to be set down (K7). One list for a whole place; the mission says who.
import type { Vec } from '../core/hook';
import type { Carrier, Person } from './carry';
import { K } from './numbers';
import type { Buttons } from './pad';
import type { Offer } from './room';

export interface Waiting { person: Person; at: Vec; facing: number; /** as they wait: standing, sitting, or down with their arms over their head */ as?: 'stand' | 'sit' | 'cower'; text?: string }
/** `ids`: only these may be set down here; without it anybody */
export interface SetDown { at: Vec; r: number; ids?: readonly string[] }

export class Waiters {
  /** set down where they were to go */
  readonly safe: string[] = [];
  onSafe: ((id: string) => void) | null = null;
  constructor(readonly list: Waiting[], readonly spots: readonly SetDown[] = [], /** may he set somebody down anywhere? */ readonly anywhere = true) {}
  /** the one he would take now */
  near(h: Carrier): Waiting | null {
    let best: Waiting | null = null, least = K.liftReach;
    for (const w of this.list) {
      if (this.safe.includes(w.person.id) || !h.room(w.person) || Math.abs(w.at.y - h.pos.y) > 1) continue;
      const dx = w.at.x - h.pos.x, dz = w.at.z - h.pos.z, d = Math.hypot(dx, dz);
      // (behind his back a little less far)
      if (d < least * (dx * Math.sin(h.facing) + dz * Math.cos(h.facing) < 0 ? 0.6 : 1)) { least = d; best = w; }
    }
    return best;
  }
  spot(h: Carrier): SetDown | null {
    const last = h.people[h.people.length - 1];
    return last ? this.spots.find((s) => Math.hypot(s.at.x - h.pos.x, s.at.z - h.pos.z) < s.r && Math.abs(s.at.y - h.pos.y) < 1.2 && (!s.ids || s.ids.includes(last.id))) ?? null : null;
  }
  offer(h: Carrier): Offer | null {
    if (h.busy || h.rooted) return null;
    const w = this.near(h);
    if (w) return { press: 'interact', text: w.text ?? 'Pick up' };
    return h.people.length && h.grounded && (this.anywhere || this.spot(h)) ? { press: 'interact', text: 'Set down' } : null;
  }
  /** once a tick */
  tick(h: Carrier, c: Buttons): void {
    if (!this.offer(h) || !c.consume('interact')) return;
    const w = this.near(h);
    if (w) { if (h.take(w.person)) this.list.splice(this.list.indexOf(w), 1); return; }
    const there = this.spot(h), put = h.giveBack();
    if (!put) return;
    for (const { who, at } of put) {
      this.list.push({ person: who, at, facing: h.facing + Math.PI, as: 'stand' });
      if (there) { this.safe.push(who.id); this.onSafe?.(who.id); }
    }
  }
}
