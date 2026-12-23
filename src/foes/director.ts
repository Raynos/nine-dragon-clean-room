// Who may attack. Every attack of every kind, melee, shots, smoke, marks, calls, elites and all, asks here
// and holds one of two places from the first sign of its telegraph until its last bullet is gone. Two blows
// are never planned for the same moment, and level 1 gets more breath between them than level 6.
import { lerp } from '../core/rng';
import { tellLive, type Tell } from '../combat/events';
import { FOES, afar, type Attack } from './data';
import type { Foe } from './foe';

export class Director {
  readonly tells: Tell[] = [];
  private asks: { foe: Foe; attack: Attack; wind: number }[] = [];
  /** since when each foe has been asking: the longest wait goes first */
  private since = new Map<Foe, number>();
  /** when each camp last had a turn: of two that are awake, the one that has waited longer goes first */
  private turns = new Map<string | null, number>();
  private last = -Infinity;
  /** who would strike now, but is not in the picture: the camera goes to find them (combat/framing.ts) */
  waiting: Foe | null = null;

  /** how many may attack at once: a beginner learns one blow at a time (docs/v2/POLISH.md) */
  static slots(level: number): number { return level <= 3 ? 1 : FOES.slots; }
  /** foes attacking now */
  get attackers(): number { return new Set(this.tells.filter(tellLive).map((t) => t.foe)).size; }

  /** a blow was turned aside: whoever waits need not wait for the breath between two blows, and begins his, with its whole warning, while the hero strikes back */
  opens(): void { this.last = -Infinity; }
  ask(foe: Foe, attack: Attack, wind: number, now: number): void {
    this.asks.push({ foe, attack, wind });
    if (!this.since.has(foe)) this.since.set(foe, now);
  }

  /** A second attacker must leave the player alive even if both warnings are missed.
   *  A shot already fired still counts until it actually hits something or expires. */
  lethalPair(foe: Foe, attack: Attack): boolean {
    if (!this.tells.length || !attack.mul) return false;
    const margin = foe.fight.fighter.hp - foe.damageOf(attack);
    return this.tells.some((t) => t.foe !== foe && tellLive(t) && t.attack.mul > 0 && t.foe.damageOf(t.attack) >= margin);
  }

  /** the first moment, no sooner than `wind` from now, that is clear of every other foe's blow */
  clearOf(foe: Foe, wind: number, now: number, attack?: Attack): number {
    let at = now + wind;
    const burst = attack ? ((attack.shots ?? 1) - 1) * (attack.every ?? 0) : 0;
    for (const t of [...this.tells].sort((a, b) => a.strikeAt - b.strikeAt)) {
      if (t.foe === foe || !tellLive(t)) continue;
      const until = t.strikeAt + ((t.attack.shots ?? 1) - 1) * (t.attack.every ?? 0);
      if (at + burst > t.strikeAt - FOES.apart && at < until + FOES.apart) at = until + FOES.apart;
    }
    return at;
  }

  /** hands out the free places at the end of a tick */
  grant(now: number, level: number, start: (foe: Foe, attack: Attack, strikeAt: number) => void, inView: (foe: Foe) => boolean = () => true): void {
    for (let i = this.tells.length - 1; i >= 0; i--) if (!tellLive(this.tells[i])) this.tells.splice(i, 1);
    // Whoever has struck goes to the back, and his camp with him. (By the wait alone the camp that stood nearer had every turn: a
    // foe who has to come closer first does not ask for a moment, and was a newcomer again each time.)
    const turn = (f: Foe) => this.turns.get(f.den ?? null) ?? -Infinity, order = (x: number, y: number) => (x === y ? 0 : x - y);
    const asks = this.asks.sort((a, b) => order(turn(a.foe), turn(b.foe)) || this.since.get(a.foe)! - this.since.get(b.foe)! || a.foe.id - b.foe.id);
    this.asks = [];
    for (const f of this.since.keys()) if (!asks.some((a) => a.foe === f)) this.since.delete(f);
    const high = Math.min(1, (level - 1) / 5), breath = lerp(FOES.breath[0], FOES.breath[1], high), behind = lerp(FOES.behind[0], FOES.behind[1], high);
    this.waiting = asks.find((a) => !inView(a.foe))?.foe ?? null;
    for (const a of asks) {
      if (this.attackers >= Director.slots(level) || now - this.last < breath) return;
      // who is not in the picture lets those who are go first, and strikes from there only when it has waited long
      if (now - this.since.get(a.foe)! < (!afar(a.attack) ? behind : level <= FOES.fairShot ? Infinity : behind * FOES.behindShot) && !a.foe.bound && !inView(a.foe)) continue;
      if (!a.foe.open || a.foe.gone || this.tells.some((t) => t.foe === a.foe && t.lingering) || this.lethalPair(a.foe, a.attack)) continue;
      const at = now + a.wind;
      if (this.clearOf(a.foe, a.wind, now, a.attack) > at + 1e-9) continue;
      this.last = now;
      this.since.delete(a.foe); this.turns.set(a.foe.den ?? null, now);
      start(a.foe, a.attack, at);
    }
  }
  clear(): void { this.tells.length = 0; this.asks = []; this.since.clear(); this.turns.clear(); this.waiting = null; this.last = -Infinity; }
}
