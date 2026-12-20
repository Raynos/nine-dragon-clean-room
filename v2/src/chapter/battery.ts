import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import { M } from '../metrics';
import type { P3 } from '../places/build';
import type { Offer } from './chapter';

const at = (p: P3): Vec => vec(world(p));
export const BATTERY = {
  source: at([44, -30, 5]),
  liftLead: at([43.15, -30, 5.1]),
  theatreLead: at([44.85, -30, 5.1]),
  crank: at([32, -30, 0]),
  brake: at([44, -30, -8]),
};
export const BATTERY_FLAGS = ['battery-lift', 'battery-theatre'] as const;
type Power = 'lift' | 'theatre';
type Outcome = Power | 'missed';
type Run = { until: number; power: Power | null; operated: boolean };
export interface BatterySave { next: number; last?: Outcome; run?: Run }
const NOTICE = 37, WORK = 62, CYCLE = 175;
const initial = (): BatterySave => ({ next: 90 });
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function readBattery(value: unknown, seconds: number): BatterySave {
  const s = initial();
  if (!value || typeof value !== 'object') return s;
  const raw = value as Partial<BatterySave>, r = raw.run;
  if (finite(raw.next)) s.next = Math.max(0, Math.min(raw.next, seconds + CYCLE));
  if (raw.last === 'lift' || raw.last === 'theatre' || raw.last === 'missed') s.last = raw.last;
  if (!r || !finite(r.until) || (r.power !== null && r.power !== 'lift' && r.power !== 'theatre')) return s;
  if (r.until <= seconds) { s.last = 'missed'; s.next = Math.max(0, r.until + CYCLE); return s; }
  s.run = { until: Math.min(r.until, seconds + (r.power ? WORK : NOTICE)), power: r.power,
    operated: !!r.power && r.operated === true };
  return s;
}

export class Battery {
  private readonly save: BatterySave;
  constructor(private readonly g: Game) { this.save = g.save.battery = readBattery(g.save.battery, g.save.seconds); }
  private get now(): number { return this.g.save.seconds; }
  private get nearby(): boolean {
    const { pos } = this.g.hero;
    return Math.abs(pos.y - BATTERY.source.y) < 2.4 && gap(pos, BATTERY.source) < 27;
  }
  private get busy(): boolean {
    const { g } = this, goal = g.log.step('the-surgeon')?.goal;
    return !!(g.framed || g.box || g.shop || g.riding || g.fight.fighting || g.fight.boss.holds ||
      goal?.do === 'fight' || goal?.do === 'scene');
  }
  get objective(): { at: Vec; text: string } | null {
    const r = this.save.run;
    if (!r || !this.nearby || this.busy) return null;
    if (!r.power) return { at: BATTERY.source, text: 'Battery blackout · Choose power for the lift or theatre' };
    if (r.operated) return { at: BATTERY.source, text: 'Return to secure the battery circuit' };
    return r.power === 'lift' ? { at: BATTERY.crank, text: 'Crank the theatre’s unpowered lights' }
      : { at: BATTERY.brake, text: 'Release the evacuation lift by hand' };
  }
  get state() {
    const r = this.save.run, last = this.save.last, power = r ? r.power : last === 'lift' || last === 'theatre' ? last : null;
    const phase = r ? r.power ? 'manual' : 'blackout' : power ? 'restored' : 'idle';
    return {
      power, phase, seconds: r ? Math.max(0, r.until - this.now) : 0, at: this.objective?.at ?? null,
      liftReady: !r || r.power === 'lift' || r.operated,
      theatreLit: !r || r.power === 'theatre' || r.operated,
      operated: r?.operated ?? false,
    } as const;
  }
  tick(): void {
    const { g } = this, r = this.save.run;
    if (r && g.fight.fighter.down) { this.fail(); return; }
    if (this.busy) {
      if (r) r.until += M.tick;
      return;
    }
    if (r) {
      if (this.now >= r.until) this.fail();
      return;
    }
    if (!g.connections?.isOpen('ward') || !this.nearby || gap(g.hero.pos, BATTERY.source) > 11 || this.now < this.save.next) return;
    this.save.run = { power: null, until: this.now + NOTICE, operated: false };
    g.bark('fong.battery');
  }
  private route(power: Power): void {
    const r = this.save.run;
    if (!r || r.power === power) return;
    if (r.power === null) r.until = this.now + WORK;
    r.power = power;
    r.operated = false;
    this.g.bark(power === 'lift' ? 'fong.manual' : 'fong.brake');
  }
  private finish(): void {
    const r = this.save.run;
    if (!r?.power || !r.operated) return;
    this.save.last = r.power;
    this.save.next = this.now + CYCLE;
    this.save.run = undefined;
    this.g.log.raise(`battery-${r.power}`);
    this.g.earn(12);
    this.g.bark('fong.restored');
  }
  private fail(): void {
    this.save.run = undefined;
    this.save.last = 'missed';
    this.save.next = this.now + CYCLE;
    if (this.nearby) this.g.bark('fong.miss');
  }
  offer(add: Offer): void {
    const r = this.save.run, { g } = this;
    if (!r || this.busy || g.fight.fighter.down) return;
    if (r.power !== 'lift') add(BATTERY.liftLead, .98, 'Send power to the evacuation lift', () => this.route('lift'));
    if (r.power !== 'theatre') add(BATTERY.theatreLead, .98, 'Send power to the theatre lights', () => this.route('theatre'));
    if (!r.power) return;
    if (r.operated) {
      add(BATTERY.source, 1.1, 'Latch the restored battery circuit', () => this.finish(), { hold: .6 });
      return;
    }
    const lift = r.power === 'lift';
    add(lift ? BATTERY.crank : BATTERY.brake, 1.7, lift ? 'Crank the theatre’s emergency lights' : 'Hand-release the evacuation lift brake', () => {
      r.operated = true;
      g.say('Service restored · Return to latch the battery', 4);
    }, { hold: lift ? 1.5 : 1.3 });
  }
}
