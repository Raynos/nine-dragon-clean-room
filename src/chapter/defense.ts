import type { FightEvent } from '../combat/events';
import type { Vec } from '../core/hook';
import type { Attack, KindId } from '../foes/data';
import type { Foe } from '../foes/foe';
import type { Game } from '../game/game';
import { M } from '../metrics';
import { GAUGE, PURGE_SECONDS } from '../places/stack/defense';
import type { Offer } from './chapter';

export const DEFENSE_FLAGS = ['gauge-held'] as const;
export const DEFENSE_DEN = 'dragon-vein:gauge-defense';
export const DEFENSE_CONTROLS = {
  manual: 'Trip the yard’s relief gong',
  pressure: 'Open the pressure diversion',
  power: 'Power the east shutter',
} as const;
export interface DefenseSave {
  wave: 0 | 1 | 2;
  active: boolean;
  retry: boolean;
  /** One bit per rewarded attacker in the current wave. */
  paid: number;
}
export function readDefense(value: unknown): DefenseSave {
  const s = value && typeof value === 'object' ? value as Partial<DefenseSave> : {};
  const wave = s.wave === 1 || s.wave === 2 ? s.wave : 0;
  const slots = 1 << waves[wave].length;
  const paid = typeof s.paid === 'number' && Number.isInteger(s.paid) && s.paid >= 0 && s.paid < slots ? s.paid : 0;
  return { wave, active: s.active === true, retry: s.retry === true, paid };
}

type Lane = keyof typeof GAUGE.entrances;
type Enemy = { kind: KindId; lane: Lane; raid?: boolean };
const waves: readonly (readonly Enemy[])[] = [
  [ { kind: 'visor_blade', lane: 'west' }, { kind: 'runner', lane: 'east', raid: true },
    { kind: 'visor_gunner', lane: 'east' } ],
  [ { kind: 'visor_blade', lane: 'west' }, { kind: 'visor_blade', lane: 'south', raid: true },
    { kind: 'rope_dart', lane: 'south' }, { kind: 'visor_gunner', lane: 'east' } ],
  [ { kind: 'visor_blade', lane: 'west' }, { kind: 'red_pole', lane: 'south', raid: true },
    { kind: 'runner', lane: 'east', raid: true }, { kind: 'lookout', lane: 'east' }, { kind: 'visor_gunner', lane: 'south' } ],
];
const SABOTAGE: Attack = { id: 'gauge_sabotage', name: 'Strike at the copier', strike: 'arc', from: [0, 2.75],
  wind: 1.38, lock: .42, recover: 1.4, cd: 2.8, mul: .91, reach: 2.52, arc: 104, lunge: .13, knock: 4.25 };
const WARNING = 2.6, SHUT_FOR = 8;
const dist = (p: Vec, q: Vec) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);

export class YardDefense {
  private readonly save: DefenseSave;
  private readonly shutter;
  private entered = false;
  private wave: Foe[] = [];
  private pending: Enemy[] = [];
  private copied = 0;
  private integrity = 1;
  private warning = 0;
  private interval = 0;
  private disrupted = 0;
  private reset = 0;
  private lastWarning = -Infinity;
  private manual = 0;
  private pressure = 0;
  private power = 0;
  private shut = 0;

  constructor(private readonly g: Game) {
    this.save = g.save.defense = readDefense(g.save.defense);
    const { x, y, z } = GAUGE.shutter;
    this.shutter = g.fight.phys.addStatic([{ x, y: y + 1.47, z, hx: .15, hy: 1.47, hz: 1.97 }]).collider(0);
    this.shutter.setEnabled(false);
    g.fight.on((event) => this.fought(event));
    this.copied = this.save.wave / waves.length;
  }

  start(): void { this.entered = true; }
  get checkpoint(): { at: Vec; on: string } | null {
    return this.current && this.entered && (this.save.active || this.save.retry) ? { at: GAUGE.start, on: 'dragon-vein/V5' } : null;
  }
  private get current(): boolean {
    const goal = this.g.log.step('the-engineer')?.goal;
    return goal?.do === 'activity' && goal.id === 'gauge-copy';
  }
  private get hasPower(): boolean { return this.g.log.flag('battery-lift') || this.g.log.flag('battery-theatre'); }
  private get hasPressure(): boolean { return this.g.log.flag('heat-crawlway'); }
  private get foes() { return this.g.fight.foes.filter((f) => f.den === DEFENSE_DEN); }
  private get phase() {
    if (this.g.log.flag('gauge-held')) return 'copied';
    if (!this.current || !this.entered) return 'idle';
    if (this.save.retry) return 'retry';
    if (!this.save.active) return 'ready';
    return this.warning > 0 || !this.wave.length ? 'warning' : 'fighting';
  }
  get objective(): { at: Vec; text: string } | null {
    switch (this.phase) {
      case 'ready': return { at: GAUGE.start, text: 'Connect Ling’s copier at the gauges' };
      case 'retry': return { at: GAUGE.start, text: 'Reset the copier and hold the yard again' };
      case 'warning': return { at: GAUGE.copier, text: 'Watch the approaches as Ling copies the order' };
      case 'fighting': return { at: GAUGE.copier, text: this.disrupted > 0 ? 'Drive the saboteurs away from Ling' : 'Protect Ling while the order copies' };
      default: return null;
    }
  }
  get state() {
    const phase = this.phase, live = phase === 'fighting' || phase === 'warning';
    const upcoming = this.pending.length ? this.pending : phase === 'warning' ? waves[this.save.wave] : [];
    const incoming = [...new Set(upcoming.map((e) => e.lane))].map((lane) => ({ at: GAUGE.entrances[lane].at, lane,
      seconds: this.warning, saboteur: upcoming.some((e) => e.lane === lane && e.raid) }));
    return {
      phase, wave: this.save.wave + 1, copy: this.copied, integrity: this.integrity, at: GAUGE.copier,
      incoming, interrupted: live && this.disrupted > 0, shutter: live && this.shut > 0,
      defenses: [
        { id: 'manual', at: GAUGE.manual, available: live, cooldown: this.manual },
        { id: 'pressure', at: GAUGE.pressure, available: live && this.hasPressure, cooldown: this.pressure },
        { id: 'power', at: GAUGE.power, available: live && this.hasPower, cooldown: this.power },
      ],
    } as const;
  }

  tick(): void {
    const { g } = this;
    if (g.log.flag('gauge-held') || !this.current) { this.openShutter(); return; }
    if (!this.entered || !this.save.active || g.framed || g.box || g.shop) return;
    if (g.fight.fighter.down || dist(g.hero.pos, GAUGE.start) > 59 || this.integrity <= 0) { this.fail(); return; }
    this.manual = Math.max(0, this.manual - M.tick);
    this.pressure = Math.max(0, this.pressure - M.tick);
    this.power = Math.max(0, this.power - M.tick);
    if (this.shut > 0) {
      if (this.shut <= M.tick) this.openShutter();
      else this.shut -= M.tick;
    }
    if (!this.pending.length && !this.wave.length) this.prepare();
    if (this.warning > 0) { this.warning -= M.tick; return; }
    if (this.pending.length && (this.interval -= M.tick) <= 0) this.arrive();
    if (this.disrupted > 0) this.disrupted -= M.tick;
    else this.copied = Math.min((this.save.wave + 1) / waves.length, this.copied + M.tick / 53);
    if (this.copied + 1e-6 < (this.save.wave + 1) / waves.length || this.pending.length ||
        this.foes.some((f) => f.alive && !f.gone)) return;
    if (this.save.wave < 2) {
      this.save.wave = this.save.wave === 0 ? 1 : 2;
      this.save.paid = 0;
      this.integrity = Math.min(1, this.integrity + .34);
      this.prepare();
      g.bark('ling.cover');
      return;
    }
    this.save.active = false;
    this.openShutter();
    this.g.log.raise('gauge-held');
    this.g.bark('ling.copied');
  }

  offer(add: Offer): void {
    const { g } = this, phase = this.phase;
    if (g.fight.fighter.down || g.framed) return;
    if (phase === 'ready' || phase === 'retry') {
      add(GAUGE.start, 1.65, phase === 'retry' ? 'Reset Ling’s copier' : 'Connect Ling’s copier', () => this.begin(), { hold: .53 });
      return;
    }
    if (phase !== 'warning' && phase !== 'fighting') return;
    if (this.manual <= 0) add(GAUGE.manual, 1.65, DEFENSE_CONTROLS.manual, () => {
      this.manual = 15;
      this.checkAttackers(GAUGE.copier, 5.5, 1.3);
      this.disrupted = 0;
    });
    if (this.hasPressure && this.pressure <= 0) add(GAUGE.pressure, 1.65, DEFENSE_CONTROLS.pressure, () => {
      this.pressure = PURGE_SECONDS;
      this.checkAttackers(GAUGE.blow, g.log.flag('heat-balanced') ? 10 : 7, 2.7);
    }, { hold: .4 });
    if (this.hasPower && this.power <= 0) add(GAUGE.power, 1.65, DEFENSE_CONTROLS.power, () => this.closeShutter(), { hold: .58 });
  }

  private begin(): void {
    if (this.save.active || !this.current) return;
    this.save.active = true;
    this.save.retry = false;
    this.copied = this.save.wave / waves.length;
    this.integrity = 1;
    this.disrupted = this.manual = this.pressure = this.power = 0;
    this.prepare();
    this.g.bark('ling.copy');
    if (this.hasPressure || this.hasPower) this.g.bark('chow.defend');
  }
  private prepare(): void {
    this.pending = [...waves[this.save.wave]];
    this.wave = [];
    this.warning = WARNING;
    this.interval = 0;
  }
  private arrive(): void {
    const { g } = this, plan = this.pending[0];
    const { at, lane } = GAUGE.entrances[plan.lane];
    const options = [at, lane].flatMap((p) => [p, { ...p, z: p.z + 1.55 }, { ...p, z: p.z - 1.55 }]);
    const hasSpace = (p: Vec) => dist(p, g.hero.pos) > 2.5 && this.wave.every((f) => !f.alive || dist(p, f.pos) > 1.4);
    const spawn = options.map((p) => g.nav.nearest(p, 1)).find((p) => p && Math.abs(p.y - at.y) < .75 && g.fight.ready(p) && hasSpace(p));
    if (!spawn) { this.interval = .35; return; }
    const foe = g.fight.spawn(plan.kind, this.save.wave === 2 ? 6 : 5, spawn, { den: DEFENSE_DEN, committed: true });
    foe.rewarded = !!(this.save.paid & (1 << this.wave.length));
    if (plan.raid) foe.raidTarget(GAUGE.target, SABOTAGE);
    foe.wake();
    this.wave.push(foe);
    this.pending.shift();
    this.interval = this.save.wave === 2 ? .52 : .72;
  }
  private checkAttackers(at: Vec, radius: number, pause: number): void {
    for (const f of this.foes) if (f.alive && !f.gone && dist(f.pos, at) <= radius) f.crack(pause);
  }
  private closeShutter(): void {
    const p = GAUGE.shutter, { g } = this;
    const blocks = (q: Vec) => Math.abs(p.x - q.x) < .66 && Math.abs(p.y - q.y) < 2.8 && Math.abs(p.z - q.z) < 2.52;
    if (blocks(g.hero.pos) || g.fight.foes.some((f) => f.alive && blocks(f.pos))) {
      g.say('The shutter needs a clear track.');
      return;
    }
    this.shut = SHUT_FOR;
    this.power = 18;
    this.shutter.setEnabled(true);
    g.fight.phys.refreshQueries();
  }
  private openShutter(): void {
    if (this.shut <= 0) return;
    this.shut = 0;
    this.shutter.setEnabled(false);
    this.g.fight.phys.refreshQueries();
  }
  private fail(): void {
    for (const f of new Set([...this.foes, ...this.wave])) {
      this.g.fight.shots.discard(f);
      this.g.fight.remove(f);
    }
    this.wave = [];
    this.pending = [];
    this.save.active = false;
    this.save.retry = true;
    this.copied = this.save.wave / waves.length;
    this.openShutter();
    if (this.g.time >= this.reset) { this.reset = this.g.time + 3; this.g.bark('ling.again'); }
  }
  private fought(e: FightEvent): void {
    if (e.type === 'kill' && e.credited && e.foe.den === DEFENSE_DEN) {
      const slot = this.wave.indexOf(e.foe);
      if (slot >= 0) this.save.paid |= 1 << slot;
    }
    if (e.type !== 'raid_strike' || e.tell.foe.den !== DEFENSE_DEN || !this.current || !this.save.active) return;
    this.integrity = Math.max(0, this.integrity - (this.save.wave === 2 ? .28 : .23));
    this.disrupted = 2.7;
    if (this.g.time - this.lastWarning > 5) { this.lastWarning = this.g.time; this.g.bark('ling.interrupt'); }
  }
}
