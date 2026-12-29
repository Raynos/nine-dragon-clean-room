import type { FightEvent } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Grip, Mind } from '../../foes/mind';
import type { WorkPoint } from '../rooms/street/work';
import { onFloor, type Start } from './floor';
import type { Beat, Partner, Style } from './partners';

export const POINTS = 3;
const LIMIT = 45;
const moves: Record<Beat, Pick<Attack, 'name' | 'does' | 'heavy' | 'low' | 'wind' | 'lock' | 'arc'>> = {
  T: { name: 'Short tap', does: 'parry', wind: .96, lock: .26, arc: 70 },
  W: { name: 'Wide swing', does: 'parry', wind: 1.18, lock: .34, arc: 155 },
  H: { name: 'Overhand', does: 'dodge', wind: 1.35, lock: .55, arc: 48, heavy: true },
  L: { name: 'Ankle sweep', does: 'jump', wind: 1.22, lock: .42, arc: 185, heavy: true, low: true },
};
const clips: Record<Style, Record<Beat, string>> = {
  baton: { T: 'swing', W: 'swing', H: 'high', L: 'swing' },
  cleaver: { T: 'chop', W: 'again', H: 'bury', L: 'again' },
  spear: { T: 'thrust', W: 'shaft', H: 'thrust', L: 'shaft' },
  knives: { T: 'cut', W: 'cut', H: 'cut', L: 'cut' },
  docker: { T: 'heave', W: 'heave', H: 'heave', L: 'heave' },
};

export type Mode = 'spar' | 'slow' | 'clean';
function calls(p: Partner, mode: Mode): Attack[] {
  const beats = [...p.rhythm] as Beat[], clean = mode === 'clean';
  return beats.map(beat => {
    const m = moves[beat];
    return {
      ...m, id: clips[p.style][beat], strike: 'arc', from: [0, 2.35], reach: 2.12,
      wind: m.wind * (clean ? .84 : mode === 'slow' ? 1.28 : 1),
      recover: clean ? 1.12 : 1.5, cd: 0, stops: true, lunge: .19, mul: .08,
    };
  });
}

export type Result = 'won' | 'lost' | 'left' | 'interrupted' | 'rest';
export interface Score { you: number; them: number; clean: boolean; tenths: number; tip: string }
const tip = (a: Attack) => a.low ? 'Jump over the sweep, then cut.' :
  a.heavy ? 'Step aside when the arm goes up. Cut as it comes down.' : 'Parry as the blow lands. A parry scores on its own.';

/** One call, at most one point. Their guarded wind-up cannot be stun-locked.
 * A parry scores immediately. A miss gives a short window to hit back. */
export class Round implements Mind, Score {
  readonly dogged = true;
  readonly foe: Foe;
  readonly clean: boolean;
  private grip!: Grip;
  readonly blows: Attack[];
  private next = 0;
  private readonly start: number;
  private tagged = -Infinity;
  private openAt = Infinity;
  private closes = -Infinity;
  private ended = false;
  private stopHearing: () => void;
  private selected?: Attack;
  you = 0;
  them = 0;
  tenths = 0;
  tip = '';
  result: Result | null = null;

  constructor(private readonly arena: Fight, private readonly q: WorkPoint, readonly person: Partner,
    start: Start, mode: Mode = 'spar') {
    this.start = arena.time;
    this.clean = mode === 'clean';
    this.blows = calls(person, mode);
    const { style, name } = person;
    const own = {
      ...OWN[style], name, asks: 'Parry or cut after a miss.', elite: true, heavy: true,
      attacks: this.blows, speed: 2.65, keep: 1.85,
      mind: (_: Foe, grip: Grip) => { this.grip = grip; return this; },
    };
    const { at, facing, nav } = start;
    this.foe = arena.spawn('cleaver_boy', arena.fighter.level, at, { own, facing, nav, unpaid: true });
    // A local opponent is never a death, a hook anchor, a recruit or a bounty.
    this.foe.change(this.blows, own.speed, 1, true);
    this.foe.rewarded = true;
    this.foe.hookRest = LIMIT + 1;
    this.stopHearing = arena.on(e => this.hear(e), this.foe);
    this.foe.wake();
  }

  get opening(): boolean { return this.arena.time >= this.openAt && this.arena.time < this.closes; }
  private point(mine: boolean): void {
    if (this.result) return;
    if (mine) this.you++; else this.them++;
    this.tagged = this.arena.time;
    this.openAt = Infinity;
    this.foe.hp = Math.max(1, Math.round(this.foe.maxHp * (1 - this.you / POINTS)));
    if (this.you === POINTS || this.them === (this.clean ? 1 : POINTS)) {
      this.result = mine ? 'won' : 'lost';
      this.tenths = Math.round((this.arena.time - this.start) * 10);
      this.foe.hold(Infinity);
    }
  }
  private hear(e: FightEvent): void {
    if (this.ended) return;
    if (e.type === 'hit' && e.hit.foe === this.foe && !e.hit.blocked && this.opening) this.point(true);
    // A normal parry can break a guard and arm a healing finisher. There
    // are no finishers here. Return the partner to the next call.
    if (e.type === 'broken' && e.foe === this.foe) {
      this.selected = undefined;
      this.foe.change(this.blows, this.foe.kind.speed, 1, true);
    }
    if (!('tell' in e) || !e.tell || e.tell.foe !== this.foe) return;
    if (e.type === 'tell') {
      this.next = (this.next + 1) % this.blows.length;
      this.openAt = Infinity;
    } else if (e.type === 'strike') {
      // Leave the engine's full 100 ms sweep live before calling a miss.
      this.openAt = this.arena.time + .11;
      this.closes = this.arena.time + e.tell.attack.recover;
    } else if (e.type === 'parry') this.point(true);
    else if (e.type === 'hurt') {
      // As in the opening duel, 'hurt' runs before Fighter.falls. Give
      // back exactly this tap, even at one HP. No shield, heal or revive
      // for a fall, an outsider's blow or any other source of damage.
      const { fighter } = this.arena;
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + e.amount);
      this.tip = tip(e.tell.attack);
      this.point(false);
    }
  }

  // Some calls use the same animation with different arcs. Hand only
  // this call to the Director, so it always announces the right one.
  fight(): boolean {
    const { arena, foe, grip, person } = this, h = arena.hero.pos;
    grip.face(h, 7);
    if (this.result || arena.time - this.start < .7 || arena.time - this.tagged < .8) return true;
    const dx = h.x - foe.pos.x, dz = h.z - foe.pos.z, d = Math.hypot(dx, dz);
    const side = this.next === 1 ? -person.side : person.side;
    if (d > 2.18) grip.step(dx / d, dz / d, foe.kind.speed);
    else if (foe.stT < person.pause) {
      if (d > .1) grip.step(-side * dz / d, side * dx / d, .92);
    } else {
      const a = this.blows[this.next]!;
      if (a !== this.selected) {
        this.selected = a;
        foe.change([a], foe.kind.speed, 1, true);
      }
      grip.ask(a.id);
    }
    return true;
  }
  blow(b: Blow) {
    if (!this.opening || b.bolt) {
      return { amount: 0, poise: 0, knock: 0, blocked: true,
        weak: { word: b.bolt ? 'Blade only' : 'Guard up', line: b.bolt ? 'Use your blade here.' : 'Parry or cut after a miss.' } };
    }
    return { amount: this.foe.maxHp / POINTS, poise: 0, knock: 0 };
  }
  get count(): string {
    const remaining = Math.ceil(LIMIT - (this.arena.time - this.start));
    const a = this.foe.act?.tell;
    const cue = this.result === 'won' ? 'Won' : this.result === 'lost' ? 'Round over' :
      this.opening ? 'Cut now' : a && !a.struck ? (a.attack.low ? 'Jump' : a.attack.heavy ? 'Dodge' : 'Parry') :
      remaining <= 10 ? remaining + 's' : 'Ready';
    return `${this.you}–${this.them} · ${cue}`;
  }
  /** Only during a round. Walking out and being interrupted are no contest. */
  outcome(): Result | null {
    const { arena, foe } = this;
    if (this.ended || foe.gone || !foe.alive || !foe.awake || arena.fighter.down ||
        !arena.ready(this.q.at) || arena.foes.some(f => f !== foe && f.awake && f.alive)) return 'interrupted';
    if (!onFloor(this.q, arena.hero.pos) || !onFloor(this.q, foe.pos)) return 'left';
    if (this.result) return arena.time - this.tagged >= .55 ? this.result : null;
    if (arena.time - this.start >= LIMIT) return 'rest';
    return null;
  }
  end(): void {
    if (this.ended) return;
    this.ended = true;
    this.stopHearing();
    if (!this.foe.gone) {
      this.foe.hold(Infinity);
      this.arena.remove(this.foe);
    }
  }
}
