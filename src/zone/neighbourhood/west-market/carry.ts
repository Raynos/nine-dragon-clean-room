import type { Vec } from '../../../core/hook';
import type { Person } from '../../../kit/carry';
import type { Zone } from '../../open';
import type { Visit } from '../../visit';
import type { Life, Ticket, Work } from '../work';
import { POLE, TOWEL, goods, landings } from './jobs';
import { stops } from './stops';
import { along, endOf, startOf } from './turns';

const carrying = new WeakMap<Visit, Pack>();
interface Pack {
  who: Person; work: Work; leg: number; upper: boolean;
  occurrence: number; reached: number; before: Vec; arm: boolean;
}
export const handsOf = (visit: Visit) => carrying.get(visit);
const weights = { shutter: 18, rail: 23, yoke: 13 };
export const lift = (step: string) => step.startsWith('lift') || step === 'take';

function rest(id: string, step: string) {
  if (id === TOWEL) {
    if (step === 'snag') return { step: 'lift', where: 'hook' };
    if (step === 'back') return { step: 'take', where: 'towel' };
  }
  if (id === POLE && step.startsWith('go')) {
    const n = Number(step.slice(2));
    if (Number.isInteger(n) && n >= 0 && n < 6) return { step: 'lift' + n, where: landings[n] };
  }
}

export class Carry {
  private air = 0;
  constructor(private readonly o: Zone, private readonly life: Life) {}
  get pack() { return handsOf(this.o.visit); }

  /** A save keeps the last fork. It never puts weight onto a stranger's arms
   * or relies on the transient player pose to prove a delivery. */
  parked(id: string): void {
    const entry = this.life.read(id);
    if (!entry || entry.result || this.pack?.work.id === id) return;
    const last = rest(id, entry.step);
    if (last && this.life.advance(id, entry.occurrence, last)) this.o.soon();
  }

  pick(work: Work, ticket: Ticket): boolean {
    const { o } = this, { game } = o, h = game.hero;
    if (this.pack || !o.calm || o.film || !h.grounded || h.how) return false;
    const long = ticket.id === POLE, leg = long ? Number(ticket.step.slice(4)) : -1;
    const { occurrence } = ticket;
    const who: Person = { id: ticket.id, kilos: long ? weights[goods(occurrence)] : 11, how: 'front' };
    if (!h.room(who) || !h.take(who, true)) return false;
    carrying.set(o.visit, {
      work, who, leg, occurrence, upper: this.life.read(work.id)?.who === 'upper',
      reached: long ? startOf(leg) : 0, before: { ...h.pos }, arm: game.armed,
    });
    this.air = 0;
    game.armed = false;
    return true;
  }

  free(): void {
    const { o, pack } = this;
    if (!pack) return;
    carrying.delete(o.visit);
    const { game } = o, h = game.hero;
    const index = h.people.indexOf(pack.who);
    if (index < 0) return;
    if (h.people.length > 1) h.people.splice(index, 1);
    else {
      h.empty();
      if (!o.film && !o.played) game.armed = pack.arm;
    }
  }
  reset(): void {
    const id = this.pack?.work.id;
    this.free();
    if (id) this.parked(id);
  }

  /** Crouching, hesitating and walking back to a rest are free. Leaving a
   * flight, flying or skipping a bend puts it on the last pair of forks. */
  steady(dt: number): boolean {
    const { pack, o } = this;
    if (!pack) return true;
    const { hero } = o.game, p = hero.pos;
    const receipt = this.life.read(pack.work.id);
    if (receipt?.occurrence !== pack.occurrence || receipt.result ||
        !o.calm || o.film || !hero.people.includes(pack.who)) return false;
    this.air = hero.grounded ? 0 : this.air + dt;
    const old = pack.before;
    if (this.air > .38 || Math.hypot(p.x - old.x, p.y - old.y, p.z - old.z) > 1.25) return false;
    Object.assign(old, p);
    if (pack.leg < 0)
      return p.x > stops.hook.x - 1.8 && p.x < stops.towel.x + 1.8 &&
        Math.abs(p.z - stops.hook.z) < 1.86 && Math.abs(p.y - stops.hook.y) < .64;
    const { s, gap } = along(pack.leg, p);
    if (gap > 1.48 || s > pack.reached + 1.62) return false;
    pack.reached = Math.max(s, pack.reached);
    return true;
  }

  ready(ticket: Ticket): boolean {
    const { pack } = this;
    if (lift(ticket.step)) return !pack;
    if (pack?.work.id !== ticket.id || pack.occurrence !== ticket.occurrence) return false;
    return pack.leg < 0 || (ticket.step === 'go' + pack.leg && pack.reached >= endOf(pack.leg) - 1.3);
  }
}
