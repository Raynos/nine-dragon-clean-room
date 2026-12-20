import type { FightEvent, Tell } from '../combat/events';
import type { Vec } from '../core/hook';
import type { Ride } from '../core/rides';
import { isOpenGround } from '../core/safe-ground';
import type { Game } from '../game/game';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import { M } from '../metrics';
import type { P3 } from '../places/build';
import { SWITCH, switchGate, type SwitchState } from '../places/stack/switch-house';
import type { Offer } from './chapter';
import { BREAKER, placeWave } from './encounters';

export const SWITCH_FLAGS = ['switch-seen', 'switch-sun-down', 'switch-lit', 'switch-peace', 'switch-fight', 'switch-tested', 'switch-clean'] as const;
const BRAKE = 12;
const PULSE = 2.5;
const STREET = 'dragon-gate-square:fuse';
const at = (p: P3): Vec => vec(world(p));
const floor = at([0, SWITCH.rail.y, 0]).y;
const near = (a: Vec, b: Vec, r: number): boolean => Math.hypot(a.x - b.x, a.z - b.z) <= r && Math.abs(a.y - b.y) < 1.8;

/** The service circuit is kept independently of the residents' power. */
export interface SwitchRun {
  stage: 'shutter' | 'lift' | 'vent';
  brake: number;
  crossing: boolean;
  hooked: boolean;
  test: boolean;
  clean: boolean;
  car: 0 | 1;
}

const start = (test = false): SwitchRun => ({ stage: 'shutter', brake: 0, crossing: false, hooked: false, test, clean: true, car: 0 });
export function readSwitch(value: unknown, powered: boolean): SwitchRun | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const s = value as Partial<SwitchRun>, test = powered && s.test === true;
  const stage = powered && !test ? 'vent' : s.stage === 'vent' || s.stage === 'lift' ? s.stage : 'shutter';
  return {
    stage, test,
    brake: stage === 'lift' && typeof s.brake === 'number' && Number.isFinite(s.brake) ? Math.max(0, Math.min(BRAKE, s.brake)) : 0,
    crossing: stage === 'lift' && s.crossing === true,
    hooked: test && s.hooked === true,
    clean: s.clean !== false,
    car: stage !== 'shutter' && s.car === 1 ? 1 : 0,
  };
}

export class SwitchPuzzle {
  private run: SwitchRun;
  private readonly gate: (open: boolean) => void;
  private readonly lift?: Ride;
  private pulse?: { tell: Tell; until: number };
  private warning?: Tell;
  private counter = 0;
  private hinted = false;
  private galleryHint = false;

  constructor(private readonly g: Game) {
    const powered = this.powered;
    this.run = readSwitch(g.save.switch, powered) ?? { ...start(), stage: powered ? 'vent' : 'shutter' };
    this.gate = switchGate(g.fight.phys);
    this.lift = g.rides.rides.find((r) => r.spec.id === SWITCH.liftId);
    const ride = this.lift;
    if (ride && this.run.car !== 0) ride.load({ ...ride.save(), at: SWITCH.liftStops[this.run.car] });
    this.sync();
    const canHook = g.hero.canHook;
    g.hero.canHook = (a) => (!canHook || canHook(a)) && (a.id !== SWITCH.hookId ||
      (this.state.braked === true && near(g.hero.pos, at(SWITCH.westLip), 4.5)));
    if (!powered && !g.log.flag('switch-sun-down')) {
      const den = placeWave(g, BREAKER, at(SWITCH.guard), { name: 'Dimming Sun', level: 2, guards: ['visor_blade'], variant: 'dimming_sun', width: 5 });
      g.fight.dens.add({ ...den, once: true, passive: true });
    }
    g.fight.on((e) => this.fought(e));
  }

  private get powered(): boolean { return this.g.log.flag('switch-lit'); }
  get state(): SwitchState {
    const vent = this.run.stage === 'vent';
    const isolated = vent || this.g.fight.time < this.counter;
    return {
      lift: this.run.stage !== 'shutter', vent, isolated,
      charged: !isolated && !!this.pulse && this.g.fight.time < this.pulse.until,
      shortcut: this.powered || this.g.log.flag('fuse-door'),
      braked: vent || this.run.brake > 0,
      warning: !isolated && !!this.warning && !this.warning.done && !this.warning.foe.gone,
    };
  }

  private sync(): void {
    const { lift, vent } = this.state;
    if (vent) this.stopPulse();
    this.gate(vent);
    this.lift?.setShut(!lift, SWITCH.liftStops[1]);
    this.g.save.switch = this.run;
  }

  tick(): void {
    const { g, run } = this, { hero, fight } = g, p = hero.pos;
    run.brake = Math.max(0, run.brake - M.tick);
    if (this.lift?.at === 0 || this.lift?.at === 1) run.car = this.lift.at;
    if (!g.log.flag('switch-seen') && near(p, at(SWITCH.entrance), 4.5)) this.discover();
    if (!this.galleryHint && run.stage === 'lift' && near(p, at(SWITCH.westLip), 3)) {
      this.galleryHint = true;
      g.bark('guard.vent');
    }
    if (!this.hinted && !this.powered && !g.log.flag('switch-sun-down') && !g.speaking && near(p, at(SWITCH.groundBreaker), 7)) {
      this.hinted = true;
      g.bark('guard.name');
    }
    if (run.crossing && hero.grounded && near(p, at(SWITCH.land), 4.2) && p.y > floor + 2.5) run.crossing = false;
    if (run.test && hero.zip?.a.id === SWITCH.hookId) run.hooked = true;
    if (run.crossing && (fight.fighter.down || (hero.grounded && p.y < floor + 1))) {
      run.clean = false;
      run.crossing = false;
      g.say('Walk back round the fan fence to the lift. The brake resets at the gallery.');
    }
    if (this.pulse && (fight.fighter.down || fight.time >= this.pulse.until || this.pulse.tell.foe.gone)) this.stopPulse();
    const { rail } = SWITCH;
    if (this.state.charged && this.pulse && hero.grounded && Math.abs(p.y - floor) < .35 &&
      p.x >= rail.x[0] && p.x <= rail.x[1] && p.z >= rail.z[0] && p.z <= rail.z[1]) {
      fight.fighter.hurt(this.pulse.tell, .85, { x: 0, y: 0, z: -1 }, 2, true);
    }
  }

  keepSpot(): void {
    const { g } = this, { hero, fight } = g;
    if (fight.fighting || fight.fighter.down) return;
    const p = hero.grounded && !g.riding ? hero.pos : g.rescue.lastSafe;
    if (!p || p.x < -78 || p.x > -40 || p.z < -46 || p.z > -24 || p.y < floor - .2 || p.y > at(SWITCH.breaker).y + .3) return;
    if (isOpenGround(fight.phys, p.x, p.y, p.z)) g.save.spot = { at: { ...p }, on: 'dragon-gate-square:switch-house' };
  }

  /** Technical controls they may reach while riding or during the breaker fight. */
  offer(add: Offer): void {
    const { g, lift, run } = this, { hero } = g, { stage, test } = run;
    const { shortcut } = this.state;
    if (lift && lift.aboard !== null) {
      if (lift.at === 0 && stage !== 'shutter') add(at(SWITCH.liftBase), 2.2, 'Ride to the fan gallery', () => lift.send(SWITCH.liftStops[1]));
      if (lift.at === 1) add(at(SWITCH.liftTop), 2.2, 'Ride to the feeder room', () => lift.send(SWITCH.liftStops[0]));
      return;
    }
    if (g.fight.fighting) {
      if (shortcut) add(at(SWITCH.ladder), 1.5, 'Climb to Covered Road', () => this.climb(SWITCH.exit));
      if (this.state.charged || this.state.warning) add(at(SWITCH.groundBreaker), 1.8, 'Ground the live rail', () => this.ground());
      return;
    }

    if (shortcut) {
      add(at(SWITCH.ladder), 1.6, 'Climb to Covered Road', () => this.climb(SWITCH.exit));
      add(at(SWITCH.exit), 1.6, 'Climb into the Switch House', () => this.climb(SWITCH.ladder));
    }
    if (test) add(at(SWITCH.entrance), 2, 'End the switch test', () => this.endTest(false));
    else if (!this.powered) {
      add(g.at(STREET), 2.3, 'Read the feeder sketch', () => this.discover(true), { small: true });
      add(at(SWITCH.entrance), 2, 'Read the Switch House plate', () => this.discover());
    }

    if (stage === 'shutter') add(at(SWITCH.selector), 1.85, 'Divert the shutter feed to the lift', () => this.select());
    else if (stage === 'lift') {
      add(at(SWITCH.westLip), 1.9, 'Brake the fan · 12 seconds', () => this.brake());
      add(at(SWITCH.vent), 1.7, 'Open the vent and isolate the rail', () => this.vent());
    } else if (test || !this.powered) {
      add(at(SWITCH.breaker), 1.65, test ? 'Complete the switch test' : 'Restore residential power', () => test ? this.endTest(true) : this.complete('switch-peace'));
    } else add(at(SWITCH.selector), 1.85, 'Run the switch test', () => this.beginTest());

    if (!this.powered) {
      const sun = g.fight.dens.of(BREAKER)[0];
      if (sun?.alive && !sun.awake) add(sun.pos, 3.4, 'Challenge Dimming Sun', () => g.fight.dens.engage(BREAKER));
      if (g.log.flag('switch-sun-down')) add(at(SWITCH.groundBreaker), 1.8, 'Restore residential power', () => this.complete('switch-fight'));
    }
  }

  private discover(sketch = false): void {
    const { g } = this;
    if (!g.log.flag('switch-seen')) { g.log.raise('switch-seen'); g.bark(sketch ? 'mei.clue' : 'guard.door'); }
    g.say('Switch House · Follow the double flashes to the feeder selector.', 5);
  }

  private select(): void {
    this.run.stage = 'lift';
    this.sync();
    this.g.bark('guard.relay');
    this.g.say('Shutter unpowered · Lift in service. Ride to the fan gallery.', 5);
  }

  private brake(): void {
    const { g, run } = this;
    if (run.brake <= 0) g.bark('guard.fan');
    run.brake = BRAKE;
    run.crossing = true;
    g.say('Fan braked for 12 seconds · Hook to the striped rail across the gap.', 5);
  }

  private vent(): void {
    this.run.stage = 'vent';
    this.run.crossing = false;
    this.sync();
    this.g.say('Rail isolated · The shutter opened. The residential breaker is ahead.', 5);
  }

  private complete(outcome: 'switch-peace' | 'switch-fight'): void {
    const { g } = this;
    if (this.powered) return;
    g.log.raise(outcome);
    g.log.raise('switch-lit');
    g.log.raise('fuse-door');
    this.run.stage = 'vent';
    this.sync();
    if (outcome === 'switch-peace') g.bark('guard.bypass');
    g.bark('mei.power');
    g.bark('guard.right');
    g.bark('guard.power');
    g.say('Residential power restored · Ladder shortcut and switch test open.', 5);
    g.prize('switch-house');
  }

  private beginTest(): void {
    this.run = { ...start(true), car: this.run.car };
    this.sync();
    this.lift?.send(SWITCH.liftStops[0]);
    this.g.bark('guard.retry');
    this.g.say('The flats stay on. Cross the fan without falling to earn the breaker stripe.', 6);
  }

  private endTest(finished: boolean): void {
    const { g } = this, clean = finished && this.run.clean && this.run.hooked;
    if (finished) g.log.raise('switch-tested');
    if (clean) g.log.raise('switch-clean');
    this.run = { ...start(), stage: 'vent', car: this.run.car };
    this.sync();
    g.say(clean ? 'Clean switch test · Breaker stripe earned.' : finished ? 'Switch test complete · Retry for a clean crossing.' : 'Switch test ended · Residential power on.', 5);
  }

  private climb(to: P3): void {
    const { g } = this, p = at(to);
    g.hero.teleport({ ...p, y: p.y + M.bodySkin });
    g.rescue.placed();
  }

  private ground(): void {
    this.counter = this.g.fight.time + 6;
    this.stopPulse();
    this.warning = undefined;
    this.g.say('Rail grounded for six seconds · Close in from the side.');
  }

  private stopPulse(): void {
    if (!this.pulse) return;
    this.pulse.tell.lingering = false;
    this.pulse = undefined;
  }

  private fought(e: FightEvent): void {
    const { g } = this;
    if (e.type === 'kill' && e.foe.den === BREAKER) {
      g.log.raise('switch-sun-down');
      this.stopPulse();
      this.warning = undefined;
      g.say('Dimming Sun is down · Restore power at the ground breaker.', 5);
    }
    if ((e.type !== 'tell' && e.type !== 'tell_off' && e.type !== 'strike') || e.tell.foe.den !== BREAKER || e.tell.attack.id !== 'live_rail') return;
    if (e.type === 'tell_off') {
      if (this.warning === e.tell) this.warning = undefined;
    } else if (!this.state.isolated) {
      if (e.type === 'tell') {
        this.warning = e.tell;
        g.bark('guard.sun', true);
        g.say('Dimming Sun is charging the copper · Step off the rail or ground it.', 4);
      } else {
        this.warning = undefined;
        this.stopPulse();
        e.tell.lingering = true;
        this.pulse = { tell: e.tell, until: g.fight.time + PULSE };
      }
    }
  }
}
