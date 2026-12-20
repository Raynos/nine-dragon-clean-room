// Market peace is a physical route. The fishmongers can hide you before
// the ramp crew notices. Once a fight starts it stays put across reloads.
import { hanCleaverHits } from '../combat/boss';
import type { FightEvent } from '../combat/events';
import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import { TANKS } from '../places/stack/market';
import type { Offer } from './chapter';
import { storyWave } from './encounters';

export const HAN = 'west-market:han', AMBUSH = 'west-market:carp';
const HAN_SECOND = 'han-second-exchange';
export const STALL = vec(world([-49.6, -12, 24.32]));
export const WEIGHTS = [vec(world([-52.5, -12, 18.82])), vec(world([-42.31, -12, 21.42]))];
export const PUMPS = TANKS.map((t) => ({ ...t, flag: 'valve-' + t.id, pos: vec(world(t.at)) }));
const GATE = vec(world([-82, 5, 17.38])), TANK_GATE = vec(world([-80, 3.9, 54]));
const RAMP = vec(world([-39, 1.5, 13]));
const ROPES = ['weight-west', 'weight-east'];
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const POLE_FLAGS = [
  ...PUMPS.map((p) => p.flag), ...ROPES, 'pump-hint', 'market-quiet', 'market-assault', 'market-clear',
  'han-stall', 'han-delayed', 'han-weight', HAN_SECOND,
] as const;

export class MarketRun {
  readonly crash = [-Infinity, -Infinity, -Infinity];
  private readonly stall;
  private resolved = false;
  constructor(private g: Game) {
    if (g.log.flag(HAN_SECOND)) g.fight.boss.rememberPart('red_pole', HAN, 1);
    this.stall = g.log.flag('han-stall') ? null : g.fight.phys.addStatic([
      { x: STALL.x, y: STALL.y + .59, z: STALL.z, hx: 1.51, hy: .59, hz: .64 },
    ]).collider(0);
    g.fight.on((event) => this.hit(event));
  }
  get blinds(): number {
    return PUMPS.reduce((bits, next) => bits | (this.g.log.flag(next.flag) ? next.bit : 0), 0);
  }
  get open(): boolean { return this.g.log.flag('ling-free'); }
  get broken(): boolean { return this.g.log.flag('han-stall'); }
  severed(i: number): boolean { return this.g.log.flag(ROPES[i]); }
  private get searching(): boolean { return this.g.log.step('red-pole')?.goal.do === 'activity'; }
  private get atTanks(): boolean {
    const p = this.g.hero.pos;
    return p.z >= 21 && p.x < -20 && p.y > GATE.y - 9;
  }
  get objective(): { at: Vec; text: string } {
    const { log, fight, hero } = this.g;
    if (log.flag('market-assault')) {
      const foes = fight.dens.of(AMBUSH).filter((f) => f.alive).sort((a, b) => distance(hero.pos, a.pos) - distance(hero.pos, b.pos));
      return { at: foes[0]?.pos ?? this.g.at(AMBUSH), text: 'Clear the food deck' };
    }
    if (this.blinds === 3) return { at: this.g.at('west-market:ling'), text: 'Slip past the spray to Ling' };
    if (this.atTanks || this.blinds) {
      const pump = PUMPS.find((p) => !log.flag(p.flag))!;
      return { at: hero.pos.x < -83 && hero.pos.z < 48 ? TANK_GATE : pump.pos,
        text: 'Blind the cameras with spray · ' + (this.blinds ? '1' : '0') + '/2' };
    }
    return { at: hero.pos.x < RAMP.x - 2 ? RAMP : this.g.at(AMBUSH), text: 'Take the ramp or slip past the cloth stalls to the tanks' };
  }

  tick(): void {
    const { g } = this, { log, hero, fight } = g;
    if (fight.boss.foe?.den === HAN && fight.boss.part === 1) log.raise(HAN_SECOND);
    if (log.flag('han-answered') && !this.resolved) {
      this.resolved = fight.boss.resolve(log.flag('han-spared') ? 'spare' : 'finish', HAN);
    }
    if (!this.searching || g.framed) return;
    const p = hero.pos;
    if (log.flag('market-assault')) {
      storyWave(g, AMBUSH);
      if (fight.dens.cleared(AMBUSH)) {
        log.raise('market-clear'); g.bark('ling.fridge');
      }
    } else if (this.blinds === 3) {
      log.raise('market-quiet'); log.raise('market-clear');
    } else if (this.atTanks && !log.flag('pump-hint') && distance(p, TANK_GATE) < 32) {
      log.raise('pump-hint'); g.bark('ling.pump');
    } else if (p.x > -23 && p.x < -9 && p.z > 7 && p.z < 63 && Math.abs(p.y - 248) < 3.3) {
      // Includes anyone who flew straight over the gauntlet.
      storyWave(g, AMBUSH);
      fight.dens.engage(AMBUSH); log.raise('market-assault'); g.bark('boy.ramp');
    }
  }
  offer(add: Offer): void {
    const { g } = this;
    if (!this.searching || g.log.flag('market-assault')) return;
    for (const pump of PUMPS) if (!g.log.flag(pump.flag)) {
      add(pump.pos, 1.82, 'Open the spray valve', () => {
        g.log.raise(pump.flag);
        g.bark(this.blinds === 3 ? 'ling.spray' : 'ling.pump-two');
      });
    }
  }
  private hit(e: FightEvent): void {
    if (e.type === 'tell' && e.tell.foe.den === HAN && e.tell.attack.id === 'han_back' && !this.g.log.flag('han-delayed')) {
      this.g.log.raise('han-delayed'); this.g.bark('ling.late', true);
    }
    if (e.type !== 'strike' || e.tell.foe.den !== HAN) return;
    const { g } = this, { tell } = e, { log } = g;
    if (!this.broken && [-.97, 0, .97].some((x) => hanCleaverHits(tell, { ...STALL, x: STALL.x + x, y: STALL.y + 1 }, .68))) {
      this.stall?.setEnabled(false); this.crash[0] = g.time; log.raise('han-stall'); g.bark('ling.stall');
    }
    for (let i = 0; i < WEIGHTS.length; i++) {
      const p = WEIGHTS[i];
      if (!this.severed(i) && g.fight.boss.hitWeight(tell, { ...p, y: p.y + 2.32 }, .53)) {
        log.raise(ROPES[i]); this.crash[i + 1] = g.time;
        if (!log.flag('han-weight')) { g.bark('pole.broken'); log.raise('han-weight'); }
        break;
      }
    }
  }
}
