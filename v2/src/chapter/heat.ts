import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import { M } from '../metrics';
import { HEAT, PRESSURE, heatGates } from '../places/stack/heat';
import type { Offer } from './chapter';

export const HEAT_FLAGS = ['heat-balanced', 'heat-cut', 'heat-crawlway', 'surge-saved', 'surge-rerouted'] as const;
export interface HeatSave { started: boolean; traced: boolean; met: boolean; valves: number }
const ALL = (1 << HEAT.valves.length) - 1;
const dist = (p: Vec, q: Vec) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

export function readHeat(value: unknown): HeatSave {
  const s = value && typeof value === 'object' ? value as Partial<HeatSave> : {};
  const started = s.started === true, traced = started && s.traced === true, met = traced && s.met === true;
  const valves = met && finite(s.valves) ? Math.max(0, Math.min(ALL, Math.floor(s.valves))) : 0;
  return { started, traced, met, valves };
}

export class Heat {
  private readonly save: HeatSave;
  private readonly unlock: () => void;
  constructor(private readonly g: Game) {
    this.save = g.save.heat = readHeat(g.save.heat);
    this.unlock = heatGates(g.fight.phys, this.open);
  }
  start(): void { if (!this.finished) this.save.started = true; }
  private get branch(): 'balanced' | 'cut' | null {
    return this.g.log.flag('heat-balanced') ? 'balanced' : this.g.log.flag('heat-cut') ? 'cut' : null;
  }
  get finished(): boolean { return this.branch !== null; }
  get open(): boolean { return this.g.log.flag('heat-crawlway') || this.finished; }
  private get phase() {
    if (this.finished) return 'done';
    if (!this.save.started) return 'idle';
    if (!this.save.traced) return 'trace';
    if (!this.save.met) return 'family';
    return this.save.valves === ALL ? 'choice' : 'valves';
  }
  get state() {
    const phase = this.phase, seconds = this.g.save.seconds;
    return { phase, branch: this.branch, open: this.open,
      valves: HEAT.valves.map((v, i) => {
        const tuned = (this.save.valves & (1 << i)) !== 0;
        const needle = tuned ? v.mark : .5 - .5 * Math.cos((seconds + v.offset) * Math.PI * 2 / 3.8);
        return { ...v, tuned, needle, ready: Math.abs(needle - v.mark) <= .16 };
      }),
    } as const;
  }
  get objective(): { at: Vec; text: string } | null {
    switch (this.phase) {
      case 'trace': return { at: HEAT.trace, text: 'Trace the vibration in the return line' };
      case 'family': return { at: HEAT.family, text: 'Check on the family above Warm Row, or close their branch' };
      case 'valves': {
        const valves = this.state.valves.filter((v) => !v.tuned).sort((a, b) => dist(a.at, this.g.hero.pos) - dist(b.at, this.g.hero.pos));
        return { at: valves[0].at, text: 'Turn each valve when its needle reaches the marked band' };
      }
      case 'choice': return { at: HEAT.latch, text: 'Secure the balanced return line' };
      default: return null;
    }
  }

  offer(add: Offer): void {
    const { g } = this, phase = this.phase;
    if (phase === 'idle' || phase === 'done' || g.framed || g.fight.fighter.down || g.fight.fighting) return;
    if (phase === 'trace') {
      add(HEAT.trace, 1.55, 'Trace the vibration in the return line', () => {
        this.save.traced = true;
        g.bark('chow.trace');
      });
      return;
    }
    add(HEAT.close, 1.5, 'Close the borrowed heat branch', () => this.finish('cut'), { hold: .85 });
    if (phase === 'family') {
      add(HEAT.family, 2, 'Check on the family’s heat', () => { this.save.met = true; g.bark('family.heat'); });
    } else if (phase === 'choice') {
      add(HEAT.latch, 1.48, 'Secure the balanced return line', () => this.finish('balanced'), { hold: .65 });
    } else {
      for (const [i, valve] of this.state.valves.entries()) {
        if (!valve.tuned) add(valve.at, 1.48, `${valve.ready ? 'Turn' : 'Watch'} the ${valve.name} valve`, () => {
          if (valve.ready) this.save.valves |= 1 << i;
          else g.say('Wait for the needle to enter the marked band.', 2);
        });
      }
    }
  }
  private finish(branch: 'balanced' | 'cut'): void {
    if (this.finished) return;
    this.g.log.raise(branch === 'balanced' ? 'heat-balanced' : 'heat-cut');
    this.g.log.raise('heat-crawlway');
    this.unlock();
    this.g.bark(branch === 'balanced' ? 'chow.tuned' : 'chow.cut');
  }
}

type Route = 0 | 1;
type Attempt = { until: number; vented: boolean };
export interface SurgeSave { next: number; route: Route; last?: 'saved' | 'missed'; run?: Attempt }
const FIRST = 105, CYCLE = 150, LIMIT = 55, FAMILY = 62;
const DRAFT = 'gauge-yard-surge';

export function readSurge(value: unknown, seconds: number): SurgeSave {
  const raw = value && typeof value === 'object' ? value as Partial<SurgeSave> : {};
  const next = finite(raw.next) ? Math.max(0, Math.min(raw.next, seconds + CYCLE)) : FIRST;
  const s: SurgeSave = { next, route: raw.route === 1 ? 1 : 0 };
  if (raw.last === 'saved' || raw.last === 'missed') s.last = raw.last;
  if (!finite(raw.run?.until)) return s;
  if (raw.run.until <= seconds) {
    return { next: Math.max(0, raw.run.until + CYCLE), route: s.route === 0 ? 1 : 0, last: 'missed' };
  }
  s.run = { until: Math.min(raw.run.until, seconds + FAMILY), vented: raw.run.vented === true };
  return s;
}

export class Surge {
  private readonly save: SurgeSave;
  private drafted = false;
  constructor(private readonly g: Game) { this.save = g.save.surge = readSurge(g.save.surge, g.save.seconds); }
  private get now(): number { return this.g.save.seconds; }
  private get route() { return PRESSURE.routes[this.save.route]; }
  private get busy(): boolean {
    const { g } = this, hawk = g.log.step('hawk')?.goal;
    return g.framed || !!g.box || !!g.shop || g.fight.fighting || g.fight.boss.holds ||
      !!g.log.step('the-engineer') || !!g.log.step('forty-thousand') ||
      (hawk?.do === 'fight' && hawk.den === 'dragon-vein:hawk');
  }
  get objective(): { at: Vec; text: string } | null {
    const r = this.save.run;
    if (!r || this.busy) return null;
    if (this.g.hero.pos.y >= this.route.wheel.y - 1) return { at: this.route.wheel, text: 'Hold the relief wheel open' };
    return { at: this.route.at, text: r.vented ? `Ride the steam and steer ${this.route.heading} above the rail` : 'Open the emergency steam vent' };
  }
  get state() {
    const r = this.save.run, helpers = [
      { at: this.route.supply, who: this.g.log.flag('heat-balanced') ? 'family' as const : 'worker' as const, valve: 'supply' as const },
      { at: this.route.district, who: 'worker' as const, valve: 'district' as const },
    ];
    return {
      phase: r ? r.vented ? 'active' : 'warning' : this.save.last ?? 'idle', seconds: r ? Math.max(0, r.until - this.now) : 0,
      route: this.save.route, draft: this.drafted, vent: this.route.at, wheel: this.route.wheel,
      landing: this.route.landing, helpers: r || this.save.last === 'missed' ? helpers : [],
    } as const;
  }

  tick(): void {
    const { g } = this, r = this.save.run;
    if (r && g.fight.fighter.down) { this.end(false); return; }
    if (this.busy) {
      if (r) r.until += M.tick;
      this.draft(false);
      return;
    }
    if (r) {
      if (this.now >= r.until) { this.end(false); return; }
      this.draft(r.vented);
      return;
    }
    if (!g.connections?.isOpen('vein') || g.riding || this.now < this.save.next || dist(g.hero.pos, PRESSURE.yard) > 17) return;
    this.save.run = { until: this.now + (g.log.flag('heat-balanced') ? FAMILY : LIMIT), vented: false };
    g.bark('chow.surge');
  }
  offer(add: Offer): void {
    const r = this.save.run;
    if (!r || this.busy || this.g.fight.fighter.down) return;
    add(this.route.at, 1.9, r.vented ? 'Feel the lift of the relief vent' : 'Open the emergency steam vent', () => {
      if (this.save.run !== r) return;
      r.vented = true;
      this.draft(true);
      this.g.say(`Jump and hold the umbrella open in the steam. Steer ${this.route.heading} over the rail at the top.`, 5);
    }, { hold: r.vented ? 0 : .5 });
    add(this.route.wheel, 1.75, 'Hold the relief wheel open', () => this.end(true), { hold: 1.25 });
  }
  private draft(on: boolean): void {
    if (on === this.drafted) return;
    this.drafted = on;
    const at = this.route.at;
    this.g.hero.place.setDraft(DRAFT, on ? { ...at, r: 1.75, y0: at.y - .2, y1: at.y + 29.5, lift: 9.5, keeps: 3.4 } : null);
  }
  private end(saved: boolean): void {
    if (!this.save.run) return;
    this.draft(false);
    delete this.save.run;
    this.save.next = this.now + CYCLE;
    this.save.last = saved ? 'saved' : 'missed';
    if (!saved) this.save.route = this.save.route === 0 ? 1 : 0;
    this.g.log.raise(saved ? 'surge-saved' : 'surge-rerouted');
    this.g.bark(saved ? 'chow.relieved' : 'chow.rerouted');
  }
}
