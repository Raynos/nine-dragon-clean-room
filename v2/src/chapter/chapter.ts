import type { Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import type { Step } from '../quests/types';
import { Partner } from './shan';
import { COLLECTOR, THREAD, squareCamps, storyWave } from './encounters';

export type Offer = (at: Vec, reach: number, label: string, action: () => void,
  options?: { small?: boolean; hold?: number }) => void;
export const MEMORY = ['mei-safe', 'shan-fm', 'shan-roof', 'shan-climb', 'shan-seven', 'shan-wrist',
  'thread-seen', 'thread-grip', 'switch-lit', 'ladder', 'heard-collector'] as const;

/** One instance belongs to one save. Absolutely no wall-clock timers. */
export class Chapter {
  /** For this frame only. The street keeps the actor, the shot directs the performance. */
  staged = new Map<string, import('../scene/score').ActorPose & { talk: number }>();
  readonly shan: Partner;
  constructor(readonly g: Game) {
    this.shan = new Partner(g);
    squareCamps(g);
  }
  prepare(step: Step): void {
    if (step.goal.do === 'fight') storyWave(this.g, step.goal.den);
    if (this.g.log.flag('shot')) this.shan.remove();
  }
  tick(look: Look): void {
    const { g } = this, { log, fight, hero } = g;
    if (g.framed) return;
    this.shan.tick(look);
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
      log.raise('thread-grip'); g.earn(35); g.say('Red Thread · Braided grip recovered');
    }
  }
  offer(add: Offer): void {
    const { g } = this;
    const c = g.fight.dens.of(COLLECTOR)[0];
    if (c && c.alive && !c.awake) add(c.pos, 3.1, 'Intervene at the shutter', () => g.fight.dens.engage(COLLECTOR));
    const thread = g.fight.dens.of(THREAD)[0];
    if (thread && !thread.awake) add(thread.pos, 5, 'Challenge Red Thread', () => g.fight.dens.engage(THREAD));
  }
}
