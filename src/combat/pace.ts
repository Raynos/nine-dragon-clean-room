// Who may strike, and when, on easy, normal and hard (row P18): the Director's own rules, asked as the level of ease has it.
// On normal it is the Director and nothing else.
import { afar, type Attack } from '../foes/data';
import { Director } from '../foes/director';
import type { Foe } from '../foes/foe';
import { eased, fullFor, warned, type Ease } from './ease';
import { tellLive } from './events';

export class Pace extends Director {
  /** no turns are given before this (fight seconds) */
  private until = -Infinity;
  /** who would strike, but he does not see them */
  private behind: Foe | null = null;
  // A city fight lasts across districts and rematches. Membership matters
  // during grant, but a retired attacker and its floor must be collectible.
  private close = new WeakSet<Foe>();
  private granting = false;
  constructor(private readonly ease: () => Ease, private readonly seen: (f: Foe) => boolean) { super(); }
  /** s between the blows of two different men, over what the director asks: a place sets it for whoever has just begun */
  apart: (() => number) | null = null;
  private blow: { id: number; at: number } | null = null;
  /** a blow has landed on him */
  landed(now: number): void { this.until = Math.max(this.until, now + this.ease().lets); }

  override ask(foe: Foe, attack: Attack, wind: number, now: number): void {
    const e = this.ease();
    if (now < this.until) return; const gap = this.apart?.() ?? 0; if (gap && this.blow && this.blow.id !== foe.id && now + wind < this.blow.at + gap) return;
    if (e.unseen === 'never' && !this.seen(foe)) { this.behind ??= foe; return; }
    if (!afar(attack)) this.close.add(foe); else this.close.delete(foe);
    // (one who can only strike from out of the picture has a warning of his own, foes/idle.ts: hard does not shorten that)
    super.ask(foe, attack, e.warns === 1 ? wind : foe.bound && !this.seen(foe) ? Math.max(wind, warned(e, wind)) : warned(e, wind), now);
  }
  /** the second blow of two is not asked for: a foe begins it by himself, once he has heard from here when (foes/foe.ts) */
  override clearOf(foe: Foe, wind: number, now: number, attack?: Attack): number {
    const e = this.ease();
    return super.clearOf(foe, this.granting || e.warns === 1 ? wind : warned(e, wind), now, attack);
  }
  override lethalPair(foe: Foe, attack: Attack): boolean {
    if (foe.fight.time < this.until) return true; // (nor does he begin it when the first has landed, on easy)
    const e = this.ease(), { hp, maxHp, level } = foe.fight.fighter, takes = (f: Foe, a: Attack): number => eased(e, f.damageOf(a), fullFor(maxHp, f.level, level));
    if (!this.tells.length || !attack.mul) return false;
    const margin = hp - takes(foe, attack);
    return this.tells.some((t) => t.foe !== foe && tellLive(t) && t.attack.mul > 0 && takes(t.foe, t.attack) >= margin);
  }
  override grant(now: number, level: number, start: (foe: Foe, attack: Attack, strikeAt: number) => void, inView: (foe: Foe) => boolean = () => true): void {
    const e = this.ease();
    // (a shot from out of the picture is still not fired up to level 6: nobody could know of it)
    this.granting = true;
    super.grant(now, e.pace(level), (foe, a, at) => { this.blow = { id: foe.id, at }; start(foe, a, at); }, e.unseen === 'strikes' ? (f) => this.close.has(f) || inView(f) : inView);
    this.granting = false;
    // the camera still goes to find whoever waits out there
    this.waiting ??= this.behind;
    this.behind = null;
  }
  override clear(): void { super.clear(); this.until = -Infinity; this.behind = null; this.blow = null; this.close = new WeakSet(); }
}
