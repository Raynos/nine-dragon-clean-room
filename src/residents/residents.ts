// All who live in a part of the city, by the clock. It hands the people near somebody to whoever draws them (crowd/view.ts); those
// far off are looked after a few at a time. Nothing here draws, and nothing is kept.
import { hash2 } from '../core/rng';
import type { Vec } from '../core/hook';
import type { Live } from '../crowd/view';
import type { Clock } from '../zone/clock';
import { doing } from './doings';
import { since, type Days, type Resident, type Where } from './day';

/** who they are to look at, and to listen to */
export interface Person extends Resident { voice: Live['who']['voice']; kind?: Live['who']['kind']; role?: Live['who']['role']; body?: string; wears?: Live['wears'] }

/** nobody is drawn farther off than this; so much farther they are followed every tick; and so many ticks to see to all the others */
const FAR = 140, AHEAD = 12, TURNS = 30;
class One implements Live {
  readonly who: Live['who']; readonly pos: Vec = { x: 0, y: 0, z: 0 }; readonly vel: Vec = { x: 0, y: 0, z: 0 };
  facing = 0; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = Infinity; idle = false; act: Live['act'] = null; job: Live['job'] = null; seat: number | undefined;
  pose: Live['pose'] = null; holds: Live['holds'] = []; readonly body?: string; readonly wears?: Live['wears'];
  leg: ReturnType<Days['leg']> | null = null; where!: Where;
  constructor(readonly person: Person) {
    this.who = { id: person.id, role: person.role ?? 'stroller', kind: person.kind, voice: person.voice, seed: person.seed, pace: person.pace, stops: [], walks: [] };
    this.body = person.body; this.wears = person.wears;
  }
  put(days: Days, now: number): void {
    if (!this.leg || now < this.leg.from || now >= this.leg.to) this.leg = days.leg(this.person, now);
    const w = (this.where = days.at(this.person, this.leg, now)), d = doing(w.hour.do), how = w.pace ? d.way ?? {} : d;
    Object.assign(this.pos, w.pos); this.facing = w.facing; this.vel.x = Math.sin(w.facing) * w.pace; this.vel.z = Math.cos(w.facing) * w.pace;
    this.doing = w.pace ? 'walk' : w.seat !== undefined ? 'sit' : 'stand'; this.seat = w.seat; this.idle = !w.pace && !w.inside;
    this.pose = how.pose ?? null; this.job = how.job ?? null; this.holds = how.holds ?? [];
  }
}

export class Residents {
  private readonly all: One[]; private readonly byId = new Map<string, One>(); private turn = 0; private last = -Infinity;
  /** those near him who can be seen: the same list every time */
  readonly street: Live[] = [];
  constructor(private readonly days: Days, private readonly clock: Clock, people: readonly Person[]) {
    this.all = people.map((p) => new One(p));
    for (const o of this.all) this.byId.set(o.person.id, o);
  }
  get count(): number { return this.all.length; }
  /** somebody by name, as they are at this moment, near or far */
  one(id: string): (Live & { readonly where: Where }) | null { const o = this.byId.get(id); if (!o) return null; o.put(this.days, since(this.clock)); return o; }
  /** Once a tick, after the clock. `eye`: where nearness is counted from */
  tick(eye: Vec, far = FAR): readonly Live[] {
    const now = since(this.clock), { all, street } = this, jump = Math.abs(now - this.last) > 2; this.last = now; this.turn = (this.turn + 1) % TURNS;
    street.length = 0;
    for (let i = 0; i < all.length; i++) {
      const o = all[i];
      if (jump || o.far < far + AHEAD || i % TURNS === this.turn) { o.put(this.days, now); o.far = Math.hypot(o.pos.x - eye.x, o.pos.y - eye.y, o.pos.z - eye.z); }
      if (o.far < far && !o.where.inside) street.push(o);
    }
    return street;
  }
}
export const paceOf = (seed: number, of: number): number => of * (0.9 + 0.2 * hash2(seed, 17));
