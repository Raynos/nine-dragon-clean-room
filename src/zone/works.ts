// Contracts that are no fight, or not only one: something is brought from here to there, somebody is asked for, a way is run against the clock, a place is
// held. What there is, and where, stands in the grounds of the districts (Job.work): this knows no place by name. The contract itself, its pay and its rest
// are the grounds' (src/zone/grounds.ts). The save keeps steps and the delivery deadline. Runs and holds start at their marks.
import type { Vec } from '../core/hook';
import type { DenFoe } from '../foes/dens';
import type { Mark } from '../mmo/state';
import { hands, no, yes } from './aside/aside';
import { Instrument, type Tool } from './neighbourhood/hands';
import type { Offer, Zone } from './open';

/** a place of it, and the word on the button there */
interface Stop { at: Vec; word: string; /** only while this is so can he: what lives may not let him yet */ lets?: () => boolean }
export type Work =
  /** taken at one place and given at another. `secs`: it is wanted hot, or not at all; `to`: the line in the tracker once he has it */
  | { kind: 'bring'; take: Stop; give: Stop; to: string; secs?: number; /** who wants to know how far it is, for what is brought may live: 0 it is to be fetched, 1 he has it, 2 it is given */ tells?: (have: number) => void }
  /** somebody at one of these places knows it, another one each time. `no`: what is said to him at the others */
  | { kind: 'find'; prepare?: Stop & { guide: string; tool: Tool }; at: readonly Vec[]; word: string; /** what a wrong one says, or each of them its own */ no: string | readonly string[]; /** and the right one */ yes?: string; /** He knocks instead of asking: what one hears, and from where it is answered, three times, when it was the right one: from there itself, if nothing else is said, and with the same sound */ knocks?: { sound: string; answers?: Vec; back?: string } }
  /** from the first of these places over all the others, in order, before the time is up */
  | { kind: 'run'; word: string; through: readonly Vec[]; secs: number }
  /** He stays on this ground so long, and somebody wants him off it: two of these come from where he doesn't look, then two more */
  | { kind: 'hold'; at: Vec; word: string; reach: number; secs: number; level: number; from: readonly Vec[]; men: readonly NonNullable<DenFoe['own']>[] };

/** m: so near to a point of the way he has passed it; so far from the ground he holds he has given it up (times its reach) */
const PASSES = 2.6, LEAVES = 2.5;
/** s from the first two to the next, and how late they come at last although he watches their places */
const NEXT = 14, LATE = 8;
/** s until somebody knocks back, and between his knocks */
const ANSWERS = 1.4, BETWEEN = .55;
const clock = (s: number): string => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
/** the steps of it: so many has the contract (Job.of) */
export const stepsOf = (w: Work): number => (w.kind === 'bring' || (w.kind === 'find' && w.prepare) ? 2 : 1);
/** all the places he has to reach for it, in the order he may come by */
export const pointsOf = (w: Work): readonly Vec[] => (w.kind === 'bring' ? [w.take.at, w.give.at] : w.kind === 'find' ? (w.prepare ? [w.prepare.at, ...w.at] : w.at) : w.kind === 'run' ? w.through : [w.at]);

export class Doing {
  /** for the tracker, the maps and the use button */
  lines: { text: string }[] = []; at: Vec | null = null; marks: readonly Mark[] = []; offers: readonly Offer[] = []; /** he has it on his back */ carries = false;
  private left = Infinity; private next = 0; private on = false; private readonly asked = new Set<number>(); private wave = 0; private since = 0; /** s since he knocked at the right one, whose answer comes first */ private heard: number | null = null; private readonly dens: string[] = []; private may = true;
  constructor(readonly id: string, private readonly name: string, private readonly text: string, readonly work: Work, /** steps behind him */ private have: number, /** another one each time: who knows it */ private readonly turn: number,
    private readonly o: Zone | Pick<Zone, 'fight' | 'game' | 'mmo' | 'haul'> & Partial<Pick<Zone, 'voice' | 'film'>>, private readonly steps: (have: number) => void, remaining?: number) {
    if (work.kind === 'bring' && have) this.left = remaining ?? work.secs ?? Infinity;
    this.shows();
  }

  private far(p: Vec): number { const h = this.o.game.hero.pos; return Math.hypot(p.x - h.x, p.z - h.z) + (Math.abs(p.y - h.y) > 2.2 ? 99 : 0); }
  private says(text: string): void { this.o.mmo.note({ type: 'say', text }); }
  private step(): void { this.have++; if (this.work.kind === 'bring') this.work.tells?.(this.have); this.steps(this.have); }
  /** back to the beginning of it, and he is told why */
  private again(why: string): void { this.says(why); this.on = false; this.left = Infinity; this.next = 0; this.wave = 0; this.clears(); if (this.have) { this.have = 0; this.steps(0); } }
  private clears(): void { for (const d of this.dens.splice(0)) this.o.fight.dens.remove(d); }

  private shows(): void {
    const { work: w, id, name, have, left } = this, goal = (at: Vec, n = 0): Mark => ({ id: `${id}.${n}`, kind: 'goal', at, name, rim: true }), /* (in front: on a phone a fight leaves this one line, cut at its end) */ time = left < Infinity ? `${clock(Math.max(0, left))} ` : '', offer = (n: string, s: Stop, press: () => void): Offer => ({ id: `${id}.${n}`, at: s.at, reach: 1.8, word: s.word, shut: 'Not while they\'re after you', press });
    this.carries = w.kind === 'bring' && have === 1; this.offers = [];
    if (w.kind === 'bring') {
      w.tells?.(have); const to = have ? w.give : w.take; this.lines = [{ text: `${time}${have ? w.to : this.text}` }]; this.at = to.at; this.marks = [goal(to.at)];
      this.may = to.lets?.() ?? true;
      if (this.may) {
        const action: Offer = offer(have ? 'give' : 'take', to, () => {
          if (this.offers[0] !== action || this.have !== have || this.left <= 0 || !(to.lets?.() ?? true)) return;
          this.o.game.sound('cloth', this.o.game.hero.pos); hands(this.o, id, have ? 1 : 0, to.at);
          if (!have) this.left = w.secs ?? Infinity;
          this.step();
          if (this.have < 2) this.shows();
          else this.offers = [];
        });
        this.offers = [action];
      }
      return;
    }
    if (w.kind === 'find') {
      if (w.prepare && !have) {
        const p = w.prepare, { o } = this;
        this.lines = [{ text: p.guide }]; this.at = p.at; this.marks = [goal(p.at)];
        const active = () => this.offers[0] === prep && !this.have && this.far(p.at) < 2.65;
        const prep: Offer = offer('prepare', p, () => {
          if (!('plays' in o) || !active() || !o.calm || o.film) return;
          const hand = new Instrument(id, p.tool);
          o.plays(hand.use(o,p.at), how => {
            if (how !== 'done' || !hand.done || !active() || o.film || o.fight.fighting) return;
            this.step();
            this.shows();
            this.says(this.text);
          });
        });
        this.offers = [prep];
        return;
      }
      if (this.heard !== null) { this.lines = [{ text: this.text }]; this.at = null; this.marks = []; return; }
      const open = w.at.map((at, i) => ({ at, i })).filter(({ i }) => !this.asked.has(i)); this.lines = [{ text: this.text }]; this.at = open.reduce((a, b) => (this.far(b.at) < this.far(a.at) ? b : a)).at; this.marks = open.map(({ at, i }) => goal(at, i));
      this.offers = open.map(({ at, i }) => {
        const ask: Offer = offer(`ask${i}`, { at, word: w.word }, () => {
          if (w.prepare && (!this.offers.includes(ask) || this.far(at) > 2.5 ||
            this.o.film || this.o.fight.fighting)) return;
          if (w.knocks) this.o.game.sound(w.knocks.sound, at);
          if (i === this.turn % w.at.length) {
            if (w.knocks) { this.heard = 0; this.shows(); }
            else {
              if (w.yes) this.says(w.yes); else yes(this.o, id, at);
              if (w.prepare) this.offers = [];
              this.step();
            }
            return;
          }
          this.asked.add(i);
          const text = typeof w.no === 'string' ? w.no : w.no[i] ?? w.no[0]!;
          this.says(text);
          if (!w.knocks) no(this.o, id, text, at);
          this.shows();
        });
        return ask;
      });
      return;
    }
    if (w.kind === 'run') {
      const at = w.through[this.next]!; this.lines = [{ text: `${time}${this.text}` }]; this.at = at; this.marks = [goal(at)];
      if (!this.on) this.offers = [offer('go', { at, word: w.word }, () => { this.on = true; this.next = 1; this.left = w.secs; this.shows(); })]; return;
    }
    this.lines = [{ text: `${time}${this.text}` }]; this.at = w.at; this.marks = [goal(w.at)]; if (!this.on) this.offers = [offer('hold', { at: w.at, word: w.word }, () => { this.on = true; this.left = w.secs; this.since = 0; this.shows(); })];
  }
  /** two of them, from the farthest place of theirs where he doesn't see them come; and if he looks at all of them for so long, from the farthest all the same: else the door is never his */
  private comes(w: Extract<Work, { kind: 'hold' }>): boolean {
    const { fight, haul } = this.o, late = this.since >= this.wave * NEXT + LATE, from = w.from.filter((p) => (late || !fight.seesAt(p)) && this.far(p) > 6).sort((a, b) => this.far(b) - this.far(a))[0]; if (!from) return false;
    const den = `${this.id}.men.${this.wave}`, half = w.reach + Math.max(...w.from.map((p) => Math.hypot(p.x - w.at.x, p.z - w.at.z))) + 3, to = Math.atan2(w.at.x - from.x, w.at.z - from.z), side = { x: Math.cos(to), z: -Math.sin(to) };
    fight.dens.remove(den); this.dens.push(den);
    fight.dens.add({ id: den, name: this.name, level: Math.min(w.level, haul.level), once: true, /* (else they may stand at their corner for good, and he loses the door when he fetches them) */ coming: true, box: { min: { x: w.at.x - half, y: w.at.y - 2, z: w.at.z - half }, max: { x: w.at.x + half, y: w.at.y + 3, z: w.at.z + half } },
      foes: [-0.7, 0.7].map((d, i) => ({ kind: 'cleaver_boy' as const, own: w.men[(this.wave * 2 + i) % w.men.length]!, at: { x: from.x + side.x * d, y: from.y, z: from.z + side.z * d }, facing: to })) }); return true;
  }
  tick(dt: number, remaining?: number): void {
    const { work: w } = this, was = Math.ceil(this.left);
    if (w.kind === 'bring') {
      if (this.have < 2 && ((this.have ? w.give : w.take).lets?.() ?? true) !== this.may) this.shows();
      if (this.have === 1) {
        this.left = remaining ?? this.left - dt;
        if (this.left <= 0) { this.again('Too late. Fetch it again'); this.shows(); return; }
      }
    }
    if (w.kind === 'find' && w.knocks && this.heard !== null) { const n = Math.floor((this.heard - ANSWERS) / BETWEEN); this.heard += dt; const now = Math.floor((this.heard - ANSWERS) / BETWEEN); if (now > n && now >= 0 && now < 3) this.o.game.sound(w.knocks.back ?? w.knocks.sound, w.knocks.answers ?? w.at[this.turn % w.at.length]!); if (now >= 4) { this.heard = null; if (w.yes) this.says(w.yes); this.step(); return; } }
    if (w.kind === 'run' && this.on) {
      this.left -= dt; if (this.left <= 0) { this.again('Out of time. Try it again'); this.shows(); return; }
      if (this.far(w.through[this.next]!) < PASSES) { this.o.game.sound('coin', this.o.game.hero.pos); if (++this.next >= w.through.length) { this.on = false; this.left = Infinity; this.step(); return; } this.shows(); return; }
    }
    if (w.kind === 'hold' && this.on) {
      const d = this.far(w.at); if (d > w.reach * LEAVES) { this.again('You left. They have it back'); this.shows(); return; }
      this.since += dt; if (this.wave < 2 && this.since >= this.wave * NEXT && this.comes(w)) this.wave++;
      // (nobody has it before both pairs have been sent away)
      if (d < w.reach) this.left = Math.max(this.wave < 2 || this.dens.some((x) => this.o.fight.dens.of(x).some((f) => f.alive && !f.yielded)) ? 1 : 0, this.left - dt); if (this.left <= 0) { this.on = false; this.left = Infinity; this.clears(); this.step(); return; }
    }
    if (Math.ceil(this.left) !== was) this.shows();
  }
  end(): void { this.offers = []; this.clears(); }
}
