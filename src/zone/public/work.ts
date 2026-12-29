// The part of a public incident that has no bodies. A press identifies a real stop. Time alone cannot win one.
import type { Vec } from '../../core/hook';
import type { StreetResult, StreetStep } from '../street-life';
import { sites, freight, freightCrew, market, type NewCause, type Address } from './sites';

export interface Hand { id: string; at: Vec; word: string; hold?: number; always?: boolean }
export const distance = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const shapes = ['one ridge', 'two studs', 'a raised ring'] as const;
const reach = 2.3;
export const FEEDS = [market(-1.6, 0.4), market(0, 2.4), market(1.6, 0.4)];
const crew = market(-3.4, -4.1);
export const warning: Record<NewCause, number> = { 'last-boat-up': 150, 'lamp-line': 120, 'the-knot': 130, payday: 160, runaway: 240, blackout: 360 };
export const handReach = (hand: string): number => hand.startsWith('feed-') ? 1.15 : reach;
type Movement = 'warning' | 'joined' | 'inspect' | 'pull' | 'carriers' | 'guard' | 'secured' | 'failed';
const moving: readonly Movement[] = ['warning', 'joined', 'inspect', 'pull', 'carriers', 'guard', 'secured', 'failed'];
const clamp = (n: number, hi: number) => Math.max(0, Math.min(hi, n));
const hand = (id: string, at: Vec, word: string, hold?: number, always?: boolean): Hand => ({ id, at, word, hold, always });

export class Work {
  index = 0; due = 0; shape = 0; faults = 0; dark = 0;
  mode: Movement = 'warning';
  /** Time on the current pull, time in this gust or the strain since someone last took the line. */
  wind = 0;
  result?: StreetResult;
  private now = 0;
  private aid = false;
  private foes = false;
  readonly route: readonly Address[];
  constructor(readonly id: NewCause, readonly porters = false) {
    this.route = porters ? freight : sites[id];
  }
  get joined(): boolean { return this.mode !== 'warning'; }
  get rallied(): boolean { return this.mode === 'carriers'; }
  get stop(): Address {
    // A broken lamp is the current task, including the spoken place, timer and Wire destination.
    return this.route[Math.min(this.index - this.dark, this.route.length - 1)]!;
  }
  get boats(): number { return this.index >= 6 ? 6 : this.index >= 4 ? 5 : this.index >= 2 ? 1 : 0; }
  get haul(): number { return this.porters ? 8 : this.index === 3 ? 28 : 14; }
  get passes(): number { return Math.floor(this.wind / 12); }
  get swing(): number { return (this.wind % 12) / 12; }
  get catchable(): boolean { return Math.abs(this.wind % 12 - 6) <= (this.aid ? 2.9 : 1.65); }
  begin(now: number, seed: number): void {
    this.mode = 'warning'; this.index = this.faults = this.wind = this.dark = 0;
    this.now = now; this.due = now + warning[this.id]; this.shape = seed % 3;
    this.result = undefined; this.foes = this.aid = false;
  }
  save(): StreetStep {
    return { step: this.mode, where: this.stop.landmark, progress: this.index, due: this.due, grace: null,
      windup: Math.round(60 * this.wind) / 60, who: this.porters ? 'freight' : this.id === 'blackout' ? String(this.shape) : '',
      load: String(this.id === 'lamp-line' ? this.dark : this.faults) };
  }
  restore(s: Readonly<StreetStep>): void {
    this.mode = moving.find(m => m === s.step) ?? 'warning';
    this.index = clamp(Math.floor(s.progress ?? 0), this.route.length - 1);
    this.wind = s.windup ?? 0; this.due = s.due ?? 0;
    this.shape = clamp(Math.floor(Number(s.who) || 0), 2);
    if (this.id === 'lamp-line') this.dark = clamp(Math.floor(Number(s.load) || 0), Math.min(3, this.index));
    else this.faults = clamp(Math.floor(Number(s.load) || 0), 3);
    if (this.mode === 'secured') { this.index = this.route.length; this.result = 'won'; }
    if (this.mode === 'failed') this.result = 'lost';
  }
  /** A new group only at a handoff. A resumed stop brings its saved survivors instead. */
  waves(): readonly string[] {
    if (!this.joined || this.result) return [];
    switch (this.id) {
      case 'last-boat-up': return this.mode !== 'pull' && this.index % 2 === 1 ? (this.index === 3 ? ['hookman', 'runner'] : ['hookman']) : [];
      case 'lamp-line': return [1, 3, 5].includes(this.index) ? ['lampbreaker', 'slinger'] : [];
      case 'the-knot': return this.index === 1 ? ['cleaver'] : this.index === 2 ? ['docker', 'runner'] : [];
      case 'payday': return this.index === 2 ? ['rifle', 'rifle'] : [];
      case 'blackout': return this.mode === 'guard' ? ['docker'] : [];
      case 'runaway': return [];
    }
  }
  /** A damaged search lamp can be recovered before carrying the next. The emergency feed has a touchable shape. */
  actions(): Hand[] {
    const { at, action } = this.stop;
    if (this.result || this.mode === 'pull') return [];
    switch (this.id) {
      case 'last-boat-up': return [hand('work', at, action, this.index % 2 ? 1.4 : 0.7, true)];
      case 'lamp-line':
        if (this.dark) return [hand('relight', at, 'Replace the broken lamp', 1.1, true)];
        return [hand('work', at, action, this.index ? 0.9 : undefined, true)];
      case 'the-knot': return [hand('work', at, action, this.index ? 1.25 : undefined, true)];
      case 'payday':
      case 'runaway': {
        const catchIt = this.index === 2;
        return [hand('work', at, catchIt && !this.catchable ? this.id === 'payday' ? 'Watch for the brass band' : 'Wait for the slack' : action, this.index === 3 ? 1.6 : undefined, true)];
      }
      case 'blackout':
        if (this.porters) {
          if (this.index === 2) return [hand('work', at, this.catchable ? action : 'Watch for the white loop')];
          if (this.index === 3 && this.mode !== 'guard') return [
            hand('rally', freightCrew, 'Call two porters onto the brake', 1.3),
            hand('work', at, 'Challenge the freight collector'),
          ];
          return [hand('work', at, action, this.index ? 1.15 : undefined)];
        }
        if (this.mode === 'inspect') return FEEDS.map((p, i) => hand('feed-' + i, p, 'Isolate ' + shapes[i], 0.45));
        if (this.index === 2 && this.mode !== 'guard') return [
          hand('rally', crew, 'Ask the carriers to stand together', 1.4),
          hand('work', at, 'Stand up to the toll man'),
        ];
        return [hand('work', at, action, this.index ? 1.15 : undefined)];
    }
  }
  get line(): string {
    if (this.porters) {
      if (this.mode === 'pull') return 'Stay with the wheel while the freight lamp rises';
      if (this.index === 2) return this.catchable ? 'Catch the white loop now' : 'Watch for the white loop · ' + (3 - this.faults) + ' brake pins';
      if (this.index === 3 && this.mode !== 'guard') return 'Rally two porters outside or confront the collector at the drum';
      if (this.index === 4) return 'Hook up to the dry goods gallery · throw the contact';
      return this.stop.action;
    }
    if (this.mode === 'pull') return 'Hold the wheel until the lashings clear the rail';
    if (this.id === 'lamp-line' && this.dark) return 'Replace the broken lamps before three go dark together';
    if (this.id === 'the-knot' && this.joined && this.wind > 9) return 'Take up the slack at the next cleat';
    if (this.index === 2 && (this.id === 'payday' || this.id === 'runaway')) {
      const cue = this.id === 'payday' ? 'Brass band between the jaws' : 'Wait for the pennant to drop';
      return this.catchable ? this.stop.action + ' now' : cue + ' · ' + (3 - this.passes) + ' passes left';
    }
    if (this.mode === 'inspect') return 'Feel for ' + shapes[this.shape] + ' · ' + (3 - this.faults) + ' spare fuses';
    if (this.id === 'blackout' && this.index === 2) return this.mode === 'guard' ? 'Clear the deck, then connect the spare feed' : 'Rally the carriers by the scale or face the toll man';
    if (this.id === 'blackout' && this.index >= 3) return 'Hook up the hoist · ' + this.stop.action;
    return this.stop.action;
  }
  private finish(how: StreetResult): void {
    this.result = how;
    if (how !== 'left') this.mode = how === 'won' ? 'secured' : 'failed';
  }
  private forward(): boolean {
    this.index++; this.wind = 0;
    if (this.index >= this.route.length) this.finish('won');
    else if (!this.rallied) this.mode = 'joined';
    return true;
  }
  act(id: string, hero: Vec): boolean {
    const action = this.actions().find(h => h.id === id);
    if (!action || distance(action.at, hero) > handReach(id) || this.now >= this.due) return false;
    if (!this.joined && this.id !== 'blackout') this.due = this.now + (this.id === 'runaway' ? 540 : 420);
    switch (this.id) {
      case 'last-boat-up':
        if (this.index % 2) { this.mode = 'pull'; this.wind = 0; return true; }
        break;
      case 'lamp-line':
        if (id === 'relight') { this.dark--; this.wind = 0; return true; }
        break;
      case 'payday':
      case 'runaway':
        if (this.index === 2 && !this.catchable) return false;
        break;
      case 'blackout':
        if (!this.porters && !this.joined) { this.mode = 'inspect'; return true; }
        if (this.porters && this.index === 1) { this.mode = 'pull'; this.wind = 0; return true; }
        if (this.porters && this.index === 2 && !this.catchable) {
          if (++this.faults === 3) this.finish('lost');
          return false;
        }
        if (this.mode === 'inspect' && id !== 'feed-' + this.shape) {
          if (++this.faults >= 3) this.finish('lost');
          return false;
        }
        if (this.index === (this.porters ? 3 : 2)) {
          if (id === 'rally' || this.aid) this.mode = 'carriers';
          else if (this.mode !== 'guard') { this.mode = 'guard'; return true; }
          else if (this.foes) return false;
        }
        break;
    }
    return this.forward();
  }
  tick(dt: number, now: number, hero: Vec, foes: boolean, aid: boolean): void {
    this.now = now; this.aid = aid; this.foes = foes;
    if (this.result) return;
    if (now >= this.due) { this.finish(this.joined ? 'lost' : 'left'); return; }
    if (!this.joined) return;
    if ((this.id === 'last-boat-up' || this.porters) && this.mode === 'pull') {
      if (distance(hero, this.stop.at) <= 3.5 && !foes) this.wind += dt * (aid ? 1.35 : 1);
      if (this.wind >= this.haul) this.forward();
    } else if (this.porters && this.index === 2) {
      this.wind = (this.wind + dt) % 12;
    } else if (this.id === 'lamp-line') {
      if (foes && !aid) this.wind += dt;
      while (this.wind >= 10) {
        this.wind -= 10; this.dark = Math.min(this.index, this.dark + 1);
        if (this.dark >= 3) { this.finish('lost'); break; }
      }
    } else if (this.id === 'the-knot') {
      const braced = distance(hero, this.stop.at) <= reach || aid;
      this.wind = Math.max(0, this.wind + (braced ? -2 : foes ? 1.5 : 1) * dt);
      if (this.wind >= 24) this.finish('lost');
    } else if ((this.id === 'payday' || this.id === 'runaway') && this.index === 2) {
      this.wind += dt;
      if (this.passes >= 3) this.finish('lost');
    }
  }
}
