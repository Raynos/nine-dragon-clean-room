import type { Vec } from '../core/hook';
import type { KindId } from '../foes/data';
import type { Foe } from '../foes/foe';
import type { Game } from '../game/game';
import { M } from '../metrics';
import { FISH_PUMP } from '../places/stack/fish-pump';
import type { Offer } from './chapter';

export const FISH_PUMP_FLAGS = ['fish-valves', 'fish-crew'] as const;
export const PUMP_CREW = 'west-market:pump-crew';
type Valve = keyof typeof FISH_PUMP.valves;
type Source = 'intake' | 'outlet';
type Outcome = 'valves' | 'crew' | 'missed';
type Work = { until: number; window: number; first: Source; read: boolean; stage: number; fighting: boolean; cleared?: number };
export interface FishPumpSave { next: number; cycle: number; last?: Outcome; run?: Work }

const FIRST = 95, CYCLE = 170, WINDOW = 66, ASSIST = 79, CLEAR = 74;
const MAX = 96;
const order = (first: Source): readonly Valve[] => first === 'intake' ? ['intake', 'outlet', 'prime'] : ['outlet', 'intake', 'prime'];
const names = { intake: 'intake', outlet: 'return valve', prime: 'primer' } as const;
const kinds: readonly KindId[] = ['cleaver_boy', 'red_pole', 'toll_shooter'];
const ALL_CREW = (1 << kinds.length) - 1;
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export function readFishPump(value: unknown, seconds: number): FishPumpSave {
  const raw = value && typeof value === 'object' ? value as Partial<FishPumpSave> : {};
  const next = finite(raw.next) ? Math.max(0, Math.min(raw.next, seconds + CYCLE)) : FIRST;
  const cycle = finite(raw.cycle) ? Math.max(0, Math.min(1e6, Math.floor(raw.cycle))) : 0;
  const s: FishPumpSave = { next, cycle };
  if (raw.last === 'valves' || raw.last === 'crew' || raw.last === 'missed') s.last = raw.last;
  const r = raw.run;
  if (!r || !finite(r.until) || (r.first !== 'intake' && r.first !== 'outlet')) return s;
  if (r.until <= seconds) return { next: Math.max(0, r.until + CYCLE), cycle, last: 'missed' };
  const window = finite(r.window) ? Math.max(WINDOW, Math.min(MAX, r.window)) : WINDOW;
  const read = r.read === true;
  const stage = read && finite(r.stage) ? Math.max(0, Math.min(2, Math.floor(r.stage))) : 0;
  s.run = { until: Math.min(r.until, seconds + window), window, first: r.first, read, stage, fighting: r.fighting === true };
  const cleared = r.cleared;
  if (s.run.fighting && finite(cleared) && Number.isInteger(cleared) && cleared > 0 && cleared <= ALL_CREW) s.run.cleared = cleared;
  return s;
}

export class FishPump {
  private readonly save: FishPumpSave;
  private crew: Foe[] = [];
  constructor(private readonly g: Game) {
    this.save = g.save.fishPump = readFishPump(g.save.fishPump, g.save.seconds);
    g.fight.on((e) => {
      const run = this.save.run;
      if (run?.fighting && e.type === 'kill' && e.foe.den === PUMP_CREW && this.crew.includes(e.foe)) {
        run.cleared = (run.cleared ?? 0) | (1 << e.foe.place);
      }
    });
  }
  private get now(): number { return this.g.save.seconds; }
  private get assisted(): boolean { return this.g.log.flag('market-quiet') || this.g.log.flag('han-spared'); }
  private get reserved(): boolean {
    const { g } = this;
    return g.framed || !!g.box || !!g.shop || g.riding || !!g.log.step('red-pole') || !!g.log.step('forty-thousand');
  }
  private get otherFight(): boolean {
    return this.g.fight.foes.some((f) => f.awake && f.alive && f.den !== PUMP_CREW);
  }
  get objective(): { at: Vec; text: string } | null {
    const r = this.save.run;
    if (!r || this.reserved || this.otherFight) return null;
    if (r.fighting) return { at: this.crew.find((f) => f.alive)?.pos ?? FISH_PUMP.gang, text: 'Drive the Carp away from the pump owners' };
    if (!r.read) return { at: FISH_PUMP.gauge, text: 'Read the fish tanks’ dropping pressure' };
    const step = order(r.first)[r.stage];
    return { at: FISH_PUMP.valves[step].at, text: `${FISH_PUMP.valves[step].text} · ${r.stage + 1}/3` };
  }
  get state() {
    const reserved = this.reserved, r = reserved ? undefined : this.save.run, seconds = r ? Math.max(0, r.until - this.now) : 0;
    const oxygen = reserved ? 1 : r ? Math.min(1, seconds / r.window) : this.save.last === 'missed' ?
      Math.min(1, .12 + Math.max(0, this.now - (this.save.next - CYCLE)) / 31) : 1;
    const sequence = r?.read ? order(r.first) : [];
    return { phase: reserved ? 'idle' : r ? r.fighting ? 'crew' : r.read ? 'repair' : 'warning' :
      this.save.last === 'missed' ? 'missed' : this.save.last ? 'saved' : 'idle', seconds, oxygen, at: this.objective?.at ?? null,
      steps: r?.stage ?? 0, order: sequence, helpers: this.assisted, outcome: this.save.last ?? null,
      valves: sequence.map((id, i) => ({ id, at: FISH_PUMP.valves[id].at, set: i < (r?.stage ?? 0) })),
    } as const;
  }

  tick(): void {
    const { g } = this, r = this.save.run;
    if (r?.cleared === ALL_CREW && this.now < r.until && !this.reserved) { this.end('crew'); return; }
    if (r && g.fight.fighter.down) { this.end('missed'); return; }
    if (this.reserved || this.otherFight) {
      if (r) r.until += M.tick;
      if (this.reserved && this.crew.length) this.clearCrew();
      return;
    }
    if (r) {
      if (this.now >= r.until) { this.end('missed'); return; }
      if (r.fighting) {
        if (!this.crew.length && dist(g.hero.pos, FISH_PUMP.gang) < 12) this.spawnCrew(r.cleared ?? 0);
      }
      return;
    }
    if (!g.log.isDone('red-pole') || !g.connections?.isOpen('market') || this.now < this.save.next ||
        dist(g.hero.pos, FISH_PUMP.gauge) > 17) return;
    const window = this.assisted ? ASSIST : WINDOW;
    this.save.run = { until: this.now + window, window, first: this.save.cycle % 2 ? 'outlet' : 'intake', read: false, stage: 0, fighting: false };
    g.bark('ho.pump');
  }

  offer(add: Offer): void {
    const { g } = this, r = this.save.run;
    if (!r || this.reserved || this.otherFight || g.fight.fighter.down || r.fighting) return;
    add(FISH_PUMP.gang, 2.05, 'Confront the Carp leaning on the fishmongers', () => {
      if (this.save.run !== r) return;
      r.fighting = true;
      r.window = Math.max(r.window, CLEAR);
      r.until = Math.max(r.until, this.now + CLEAR);
      g.bark('ho.pump-lean');
    });
    add(FISH_PUMP.gauge, 1.6, r.read ? 'Read the three valve marks' : 'Check the failed pump gauge', () => {
      if (this.save.run !== r) return;
      r.read = true;
      const [a, b] = order(r.first);
      g.say(`Work the ${names[a]} first, then the ${names[b]}, then the primer.`, 5);
    });
    if (!r.read) return;
    for (const [i, key] of order(r.first).entries()) {
      if (i < r.stage) continue;
      const v = FISH_PUMP.valves[key];
      add(v.at, 1.62, v.text, () => this.turn(r, key), { hold: key === 'prime' ? .76 : .46 });
    }
  }
  private turn(r: Work, valve: Valve): void {
    if (this.save.run !== r || r.fighting) return;
    if (order(r.first)[r.stage] !== valve) {
      r.stage = 0;
      r.until -= this.assisted ? 3 : 7;
      this.g.say('Air blew back into the lines. Check the gauge and start again.', 4);
      return;
    }
    r.stage++;
    if (r.stage === 3) this.end('valves');
  }
  private spawnCrew(cleared: number): void {
    const { g } = this;
    const spots: { at: Vec; index: number }[] = [];
    for (const [index, p] of FISH_PUMP.crew.entries()) {
      if (cleared & (1 << index)) continue;
      const patch = [p, { ...p, z: p.z - 1.1 }, { ...p, z: p.z + 1.1 }, { ...p, x: p.x + 1.4 }];
      const at = patch.map((q) => g.nav.nearest(q, .8)).find((q) => q && g.fight.ready(q) &&
        dist(q, g.hero.pos) > 1.45 && spots.every((s) => dist(s.at, q) > 1.3));
      if (!at) return;
      spots.push({ at, index });
    }
    this.crew = spots.map(({ at, index }) => {
      const f = g.fight.spawn(kinds[index], 3, at, { den: PUMP_CREW });
      f.place = index;
      f.wake();
      return f;
    });
  }
  private clearCrew(): void {
    for (const f of this.crew) { this.g.fight.shots.discard(f); this.g.fight.remove(f); }
    this.crew = [];
  }
  private end(result: Outcome): void {
    if (!this.save.run) return;
    delete this.save.run;
    this.save.last = result;
    this.save.cycle++;
    this.save.next = this.now + CYCLE;
    if (result === 'missed') {
      this.clearCrew();
      if (dist(this.g.hero.pos, FISH_PUMP.gauge) < 34) this.g.bark('ho.pump-miss');
      return;
    }
    this.crew = [];
    this.g.log.raise(result === 'crew' ? 'fish-crew' : 'fish-valves');
    this.g.earn(result === 'crew' ? 7 : 10);
    this.g.bark(result === 'crew' ? 'ho.pump-crew' : 'ho.pump-ready');
  }
}
