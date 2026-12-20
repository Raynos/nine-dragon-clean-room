import type { Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import type { Step } from '../quests/types';
import { RACK, rackHook } from '../places/stack/rack';
import { Airwaves, SIGNAL_FLAGS } from './receiver';
import { Shoes, SHOE_FLAGS } from './shoes';
import { FishPump, FISH_PUMP_FLAGS } from './fish-pump';
import { Escape, ESCAPE_FLAGS } from './escape';
import { YardDefense, DEFENSE_FLAGS } from './defense';
import { Heat, Surge, HEAT_FLAGS } from './heat';
import { Battery, BATTERY_FLAGS } from './battery';
import { Archive, ARCHIVE_FLAGS } from './archive';
import { Hawk, HAWK_FLAGS } from './hawk';
import { Surgery, SURGERY_FLAGS } from './surgery';
import { Trolley, TROLLEY_FLAGS } from './trolley';
import { StepsFire, STEPS_FIRE_FLAGS } from './steps-fire';
import { Kite, KITE_FLAGS } from './kite';
import { MarketRun, POLE_FLAGS } from './market';
import { Station, STATION_FLAGS } from './station';
import { Hunts, HUNT_FLAGS } from './hunts';
import { Blackout } from './blackout';
import { Finds, FIND_FLAGS } from './finds';
import { Laundry } from './laundry';
import { Carriage } from './carriage';
import { Contracts } from './contracts';
import { SwitchPuzzle } from './switch';
import { Partner } from './shan';
import { COLLECTOR, THREAD, squareCamps, storyWave } from './encounters';

export type Offer = (at: Vec, reach: number, label: string, action: () => void,
  options?: { small?: boolean; hold?: number }) => void;
export const MEMORY = [...FISH_PUMP_FLAGS, ...ESCAPE_FLAGS, ...DEFENSE_FLAGS, ...HEAT_FLAGS, ...HAWK_FLAGS, ...BATTERY_FLAGS, ...SHOE_FLAGS, ...ARCHIVE_FLAGS, ...SURGERY_FLAGS, ...TROLLEY_FLAGS, 'brace', ...STEPS_FIRE_FLAGS, ...KITE_FLAGS, ...POLE_FLAGS, ...STATION_FLAGS, ...HUNT_FLAGS, ...FIND_FLAGS, ...SIGNAL_FLAGS, 'mei-safe', 'shan-fm', 'shan-roof', 'shan-climb', 'shan-seven', 'shan-wrist',
  'thread-seen', 'thread-grip', 'switch-lit', 'ladder', 'heard-collector', 'price-wave-one', 'price-wave-two'] as const;

/** One instance belongs to one save. Absolutely no wall-clock timers. */
export class Chapter {
  /** For this frame only. The street keeps the actor, the shot directs the performance. */
  staged = new Map<string, import('../scene/score').ActorPose & { talk: number }>();
  readonly shan: Partner;
  readonly shoes: Shoes;
  readonly fishPump: FishPump;
  readonly escape: Escape;
  readonly defense: YardDefense;
  readonly heat: Heat;
  readonly surge: Surge;
  readonly battery: Battery;
  readonly archive: Archive;
  readonly hawk: Hawk;
  private hawkResolved = false;
  private maGone = false;
  readonly surgery: Surgery;
  readonly trolley: Trolley;
  readonly stepsFire: StepsFire;
  readonly kite: Kite;
  readonly station: Station;
  readonly market: MarketRun;
  readonly hunts: Hunts;
  readonly blackout: Blackout;
  readonly finds: Finds;
  readonly signals: Airwaves;
  readonly carriage: Carriage;
  readonly contracts: Contracts;
  readonly laundry: Laundry;
  readonly switchPuzzle: SwitchPuzzle;
  constructor(readonly g: Game) {
    this.shan = new Partner(g);
    const rack = g.rides.get(RACK.id);
    if (rack) rackHook(g.hero, rack);
    squareCamps(g);
    this.kite = new Kite(g);
    this.shoes = new Shoes(g);
    this.fishPump = new FishPump(g);
    this.escape = new Escape(g);
    this.defense = new YardDefense(g);
    this.heat = new Heat(g);
    this.surge = new Surge(g);
    this.battery = new Battery(g);
    this.archive = new Archive(g);
    this.hawk = new Hawk(g);
    this.surgery = new Surgery(g);
    this.trolley = new Trolley(g);
    this.stepsFire = new StepsFire(g);
    this.station = new Station(g);
    this.market = new MarketRun(g);
    this.hunts = new Hunts(g);
    this.carriage = new Carriage(g);
    this.contracts = new Contracts(g);
    this.finds = new Finds(g);
    this.blackout = new Blackout(g);
    this.laundry = new Laundry(g);
    this.signals = new Airwaves(g);
    this.switchPuzzle = new SwitchPuzzle(g);
    if (g.log.flag('thread-grip')) g.prize('red-thread');
    if (g.log.flag('switch-lit')) g.prize('switch-house');
  }
  objective(id: Extract<Step['goal'], { do: 'activity' }>['id']) {
    switch (id) {
      case 'empty-shoes': return this.shoes.objective;
      case 'escape': return this.escape.objective;
      case 'gauge-copy': return this.defense.objective;
      case 'borrowed-heat': return this.heat.objective;
      case 'voices-below': return this.archive.objective;
      case 'kite': return this.kite.objective;
      case 'food-deck': return this.market.objective;
      case 'last-passenger': return this.station.objective;
    }
  }
  prepare(step: Step): void {
    if (step.goal.do === 'fight') {
      storyWave(this.g, step.goal.den);
      if (step.goal.den === 'eighteen-steps:shield-wall') {
        storyWave(this.g, 'eighteen-steps:upper-gunner');
        storyWave(this.g, 'eighteen-steps:lower-gunner');
      }
    }
    if (this.g.log.flag('shot')) this.shan.remove();
  }
  tick(look: Look): void {
    const { g } = this, { log, fight, hero } = g;
    if (!this.maGone && log.flag('charge-fired')) {
      g.folk.put('ma', { x: -1000, y: -5000, z: -1000 }, 0);
      this.maGone = true;
    }
    this.carriage.tick();
    if (log.step('last-passenger')?.goal.do === 'activity' && !this.station.phase && !this.station.completed) this.station.start();
    this.station.tick();
    if (log.step('above-the-scales')?.goal.do === 'activity' && this.kite.phase === 'idle' && !this.kite.completed) this.kite.start();
    this.kite.tick();
    this.trolley.tick();
    this.surgery.tick();
    this.hawk.tick();
    if (log.flag('hawk-answered') && !this.hawkResolved) {
      this.hawkResolved = fight.boss.resolve(log.flag('hawk-spared') ? 'spare' : 'finish', 'dragon-vein:hawk');
    }
    if (log.step('voices-below')?.goal.do === 'activity' && this.archive.phase === 'idle' && !this.archive.completed) this.archive.start();
    this.archive.tick();
    if (log.step('borrowed-heat')?.goal.do === 'activity') this.heat.start();
    if (log.step('the-engineer')?.goal.do === 'activity') this.defense.start();
    this.escape.tick();
    this.defense.tick();
    this.surge.tick();
    this.battery.tick();
    this.shoes.tick();
    if (log.flag('brake-strap') && !this.trolley.repaired) this.trolley.repair();
    if (!log.flag('brace') && log.step('eighteen-down')?.goal.do === 'fight' && hero.pos.x > 27 &&
        Math.hypot(hero.pos.x - 49.5, hero.pos.y - 230, hero.pos.z - 69) < 21) {
      log.raise('brace');
      if (!this.trolley.breached) g.bark('visor.lock');
    }
    this.stepsFire.tick();
    this.market.tick();
    this.fishPump.tick();
    this.blackout.tick();
    this.hunts.tick();
    if (g.framed) return;
    this.shan.tick(look);
    this.contracts.tick();
    this.laundry.tick();
    this.signals.advance();
    this.switchPuzzle.tick();
    if (fight.dens.cleared(COLLECTOR) && !log.flag('mei-safe')) {
      log.raise('mei-safe'); g.earn(7);
      g.bark('mei.gone');
      if (!log.flag('shot')) { g.bark('shan.mei-ok'); g.bark('mei.bill'); }
    }
    const collector = fight.dens.of(COLLECTOR)[0];
    if (collector && !log.flag('heard-collector') && !fight.fighting && !g.saying &&
        Math.hypot(hero.pos.x - collector.pos.x, hero.pos.y - collector.pos.y, hero.pos.z - collector.pos.z) < 6) {
      log.raise('heard-collector'); g.bark('mei.help');
    }
    const thread = fight.dens.of(THREAD)[0];
    if (thread && !log.flag('thread-seen') && Math.hypot(hero.pos.x - thread.pos.x, hero.pos.y - thread.pos.y, hero.pos.z - thread.pos.z) < 12) {
      log.raise('thread-seen'); g.say('Red Thread · Cut the line when it glints');
    }
    if (fight.dens.cleared(THREAD) && !log.flag('thread-grip')) {
      log.raise('thread-grip'); g.earn(35); g.prize('red-thread'); g.bark('guard.red-done');
    }
  }
  offer(add: Offer): void {
    const { g } = this;
    this.kite.offer(add);
    this.shoes.offer(add);
    this.trolley.offer(add);
    this.heat.offer(add);
    this.surge.offer(add);
    this.battery.offer(add);
    this.stepsFire.offer(add);
    this.market.offer(add);
    this.fishPump.offer(add);
    this.blackout.offer(add);
    this.finds.offer(add);
    this.contracts.offer(add);
    this.signals.offer(add);
    for (const lock of g.connections?.doors ?? []) {
      const b = lock.bounds, h = g.hero.pos;
      if (g.connections!.isOpen(lock.to) || Math.abs(h.y - lock.at.y) > 1.9 ||
          Math.abs(h.x - b.x) > b.hx + 3 || Math.abs(h.z - b.z) > b.hz + 3) continue;
      const near = { x: Math.max(b.x - b.hx, Math.min(h.x, b.x + b.hx)), y: lock.at.y,
        z: Math.max(b.z - b.hz, Math.min(h.z, b.z + b.hz)) };
      add(near, 2.8, lock.destination + ' · Closed', () => {
        g.say(lock.reason, 5);
        if (lock.to === 'station') g.bark('guard.standby');
      }, { small: true });
    }
    const seven = g.folk.of('seven');
    const ask = g.log.step('price-on-your-arm')?.goal;
    if (!(ask?.do === 'use' && ask.at === 'dragon-gate-square:seven') && !g.wants('seven')) add(seven.pos, 2.9, 'Trade with Auntie Seven', () => g.visit('seven'));
    add(g.at('dragon-gate-square:square-shop'), 2.8, 'Browse the workshop', () => g.visit('smith'));
    const c = g.fight.dens.of(COLLECTOR)[0];
    if (c && c.alive && !c.awake) add(c.pos, 3.1, 'Intervene at the shutter', () => g.fight.dens.engage(COLLECTOR));
    const thread = g.fight.dens.of(THREAD)[0];
    if (thread && !thread.awake) add(thread.pos, 5, 'Challenge Red Thread', () => g.fight.dens.engage(THREAD));
  }
}
