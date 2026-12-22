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

/** nobody is drawn farther off than this; and so many ticks to see to all who walk beyond it */
const FAR = 140, AHEAD = 12, TURNS = 30;
/** nearer than this a walker is put exactly where he is in every tick (m). Beyond it in every so-manieth, and goes straight on between them */
const CLOSE = 25, EVERY = 6;
/** so many may set out for something new in one tick. Whoever comes after them sets out a tick later */
const SET_OUT = 12;
type Holds = NonNullable<Live['holds']>;
type Held = Holds[number];
const NOTHING: Holds = [];
class One implements Live {
  /** what the hour puts in their hands, and that with what they wear besides */ private bare: Holds | null = null; private full: Holds = [];
  readonly who: Live['who']; readonly pos: Vec = { x: 0, y: 0, z: 0 }; readonly vel: Vec = { x: 0, y: 0, z: 0 };
  facing = 0; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = Infinity; d2 = Infinity; idle = false; act: Live['act'] = null; job: Live['job'] = null; seat: number | undefined;
  pose: Live['pose'] = null; holds: Live['holds'] = []; readonly body?: string; readonly wears?: Live['wears'];
  leg: ReturnType<Days['leg']> | null = null; where!: Where;
  constructor(readonly person: Person, private readonly has: (p: Person) => Held | null) {
    this.who = { id: person.id, role: person.role ?? 'stroller', kind: person.kind, voice: person.voice, seed: person.seed, pace: person.pace, stops: [], walks: [] };
    this.body = person.body; this.wears = person.wears;
  }
  /** has the thing they were at ended? */
  ends(now: number): boolean { return !this.leg || now < this.leg.from || now >= this.leg.to; }
  put(days: Days, now: number): void {
    if (!this.leg || this.ends(now)) this.leg = days.leg(this.person, now);
    const w = (this.where = days.at(this.person, this.leg, now)), d = doing(w.hour.do), how = w.pace ? d.way ?? {} : d;
    Object.assign(this.pos, w.pos); this.facing = w.facing; this.vel.x = Math.sin(w.facing) * w.pace; this.vel.z = Math.cos(w.facing) * w.pace;
    this.doing = w.pace ? 'walk' : w.seat !== undefined ? 'sit' : 'stand'; this.seat = w.seat; this.idle = !w.pace && !w.inside;
    this.pose = how.pose ?? null; this.job = how.job ?? null; const bare = how.holds ?? NOTHING; this.holds = bare;
    const has = this.has(this.person); if (has) { if (this.bare !== bare || !this.full.includes(has)) { this.bare = bare; this.full = [...bare, has]; } this.holds = this.full; }
  }
}

export class Residents {
  private readonly all: One[]; private readonly byId = new Map<string, One>(); private turn = 0; private last = -Infinity;
  /** those near him who can be seen: the same list every time */
  readonly street: Live[] = [];
  constructor(private readonly days: Days, private readonly clock: Clock, people: readonly Person[], /** something they have on them at every hour: a cut hat. Asked anew whenever they are placed */ has: (p: Person) => Held | null = () => null) {
    this.all = people.map((p) => new One(p, has));
    for (const o of this.all) this.byId.set(o.person.id, o);
  }
  get count(): number { return this.all.length; }
  /** somebody by name, as they are at this moment, near or far */
  one(id: string): (Live & { readonly where: Where }) | null { const o = this.byId.get(id); if (!o) return null; o.put(this.days, since(this.clock)); return o; }
  /** Everybody put in their place, before anything is shown: the first tick does what later ones do for a few people at a time (10 to
   *  30 ms for 200 of them). Call it behind the loading screen */
  settle(eye: Vec): void { this.last = -Infinity; this.tick(eye); this.tick(eye); }
  /** Once a tick, after the clock. `eye`: where nearness is counted from */
  tick(eye: Vec, far = FAR): readonly Live[] {
    const now = since(this.clock), { all, street, days } = this, dt = now - this.last, jump = dt < 0 || dt > 2, turn = (this.turn = (this.turn + 1) % (TURNS * EVERY));
    this.last = now; street.length = 0;
    const far2 = far * far, ahead2 = (far + AHEAD) ** 2; let set = 0;
    for (let i = 0; i < all.length; i++) {
      const o = all[i], w = o.where;
      if (jump || !w) o.put(days, now);
      else if (!w.pace) { if (now >= w.till && (!o.ends(now) || set++ < SET_OUT)) o.put(days, now); }
      else if (o.ends(now) ? set++ < SET_OUT : o.d2 > ahead2 ? i % TURNS === turn % TURNS : dt > 0.1 || w.climbs || o.d2 < CLOSE * CLOSE || i % EVERY === turn % EVERY) o.put(days, now);
      else if (o.d2 <= ahead2) { o.pos.x += o.vel.x * dt; o.pos.z += o.vel.z * dt; }
      const x = o.pos.x - eye.x, y = o.pos.y - eye.y, z = o.pos.z - eye.z; o.d2 = x * x + y * y + z * z;
      if (o.d2 < far2 && !o.where.inside) { o.far = Math.sqrt(o.d2); street.push(o); }
    }
    return street;
  }
}
export const paceOf = (seed: number, of: number): number => of * (0.9 + 0.2 * hash2(seed, 17));
