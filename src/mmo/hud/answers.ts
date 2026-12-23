// What he has learned of each boss's blows. The sign over a boss says what to do, with its key, until he has answered that blow rightly twice, on
// hard once; from then on only its name and its colour. When that boss beats him, the answers are back; when a blow he had learned hits him, that one is (not on hard).
import type { FightEvent, Tell } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Attack } from '../../foes/data';
import type { Foe } from '../../foes/foe';
import type { AnswersSave } from '../../zone/parts/answers';
import { answer, named, type Answer } from './target';

/** the right answers it takes; how long after the blow it is settled that it did not hurt him, and how long before it a dodge still counts (s) */
const NEEDS = { easy: 2, normal: 2, hard: 1 } as const, SETTLES = 0.3, BEFORE = 0.45;
/** somebody whose blows one learns: one of the story, or whoever has an answer written on his blow */
export const teaches = (f: Foe, a: Attack): boolean => named(f) || !!a.does;
interface Blow { foe: Foe; is: Answer; did: boolean; /** s since it came down */ since: number }

export class Learned {
  private readonly blows = new Map<Tell, Blow>();
  constructor(private readonly save: AnswersSave = { right: {} }) {}
  private key(f: Foe, a: Attack): string { return `${f.name}/${a.id}`; }
  knows(fight: Fight, f: Foe, a: Attack): boolean { return (this.save.right[this.key(f, a)] ?? 0) >= NEEDS[fight.ease.id]; }
  hears(e: FightEvent, fight: Fight): void {
    if (e.type === 'hurt') {
      this.blows.delete(e.tell); const { foe, attack } = e.tell, k = this.key(foe, attack);
      // (it had gone, and he is hit by it: it is back until he has answered it once more. On hard only a defeat brings it back)
      if (fight.ease.id !== 'hard' && this.knows(fight, foe, attack)) this.save.right[k] = NEEDS[fight.ease.id] - 1;
    }
    // (harm without a blow's name, as from Kang's bar: whatever comes down just then was not answered)
    else if (e.type === 'scathed') { for (const [tell, b] of this.blows) if (b.since || Math.abs(tell.strikeAt - fight.time) < BEFORE) this.blows.delete(tell); }
    else if (e.type === 'parry' || e.type === 'evade') { const b = this.blows.get(e.tell); if (b && (e.type === 'parry' ? b.is === 'parry' || b.is === 'hold' : b.is !== 'parry')) b.did = true; }
    else if (e.type === 'hero_down') { this.blows.clear(); const by = new Set([...fight.foes.filter((f) => f.awake && named(f)), ...(e.tell ? [e.tell.foe] : [])].map((f) => f.name)); for (const k of Object.keys(this.save.right)) if (by.has(k.slice(0, k.lastIndexOf('/')))) delete this.save.right[k]; }
  }
  tick(dt: number, fight: Fight): void {
    const { hero, fighter, time } = fight;
    for (const foe of fight.foes) { const act = foe.act; if (!act || act.over || act.tell.done || act.a.feint || this.blows.has(act.tell) || !teaches(foe, act.a)) continue; const is = answer(fight, act.a, foe)?.[0]; if (is && is !== 'watch') this.blows.set(act.tell, { foe, is, did: false, since: 0 }); }
    for (const [tell, b] of this.blows) {
      if (tell.cancelled) { this.blows.delete(tell); continue; }
      // (a fight with rules of its own may take the blow without a word: then what he was doing as it came counts. A dodge may be over by then: it took him out of the way)
      if (!tell.struck && !tell.done && tell.strikeAt - time < BEFORE) b.did = b.is === 'parry' ? fighter.parrying > 0 : b.is === 'jump' ? !hero.grounded : b.did || b.is === 'clear' || b.is === 'hold' || hero.dodging >= 0;
      if (!tell.done || (b.since += dt) < (tell.attack.strike === 'shot' ? 4 : 1) * SETTLES) continue;
      this.blows.delete(tell); if (b.did && tell.struck) { const k = this.key(b.foe, tell.attack); this.save.right[k] = (this.save.right[k] ?? 0) + 1; }
    }
  }
  clear(): void { this.blows.clear(); }
}
