// A beat that waits for somebody to be beaten, and nobody is left to fight in it (src/zone/stories/alone.ts).
import { expect, it } from 'vitest';
import type { Playing } from '../../pages/one/types';
import type { FightEvent } from '../../src/combat/events';
import type { Fight } from '../../src/combat/fight';
import type { Foe } from '../../src/foes/foe';
import { ALONE, Alone, MOST } from '../../src/zone/stories/alone';
import { Beats, type BeatPart } from '../../src/zone/stories/beats';

const DT = 1 / 60; type Man = { -readonly [K in 'den' | 'alive' | 'awake' | 'yielded' | 'gone' | 'rewarded']: Foe[K] };
/** a mission of one talk and one fight; `now`: what the page asks of the fight */
function mission(now: Partial<Playing> = { duel: true }, at?: string) {
  const foes: Man[] = [], log: string[] = [], said: string[] = [], fighter = { alive: true }; let hears: (e: FightEvent) => void = () => undefined, over = false, falls = false;
  const man = (): Man => { const f = { den: '', alive: true, awake: true, yielded: false, gone: false, rewarded: false }; foes.push(f); return f; }, off = (f: Man): void => { f.gone = true; if (foes.includes(f)) foes.splice(foes.indexOf(f), 1); };
  const dies = (f: Man, credited: boolean, cause: 'lost' | 'fall' = 'lost'): void => { f.alive = false; hears({ type: 'kill', foe: f as Foe, cause: credited ? 'hero' : cause, credited, xp: 0 }); off(f); };
  const parts: BeatPart[] = [{ id: 'talk', start: () => ({ tick: () => (over ? 'done' : 'on'), stop() {} }) }, { id: 'fight', start(fresh) { log.push(fresh ? 'fresh' : 'on'); const own = man(); return Object.defineProperties({ tick: () => 'on', stop: () => off(own) } as Playing, Object.getOwnPropertyDescriptors(now)); } }];
  const beats = new Beats(parts, at ? { at } : {}), alone = new Alone({ foes, fighter, on: (f: (e: FightEvent) => void) => { hears = f; return () => undefined; } } as unknown as Fight, (s) => said.push(s));
  /** as the page does it: first the fight, then whoever looks after the beat, then the beat */
  const goes = (secs: number): void => { for (let t = 0; t < secs; t += DT) { if (falls && foes[0]) { falls = false; dies(foes[0], false); } alone.tick(DT, beats.playing); beats.playing.tick(DT); } };
  return { foes, log, said, fighter, beats, goes, dies, off, man, ends: () => { over = true; }, lets: () => { falls = true; } };
}
it('begins a duel anew when she is taken out of it, and says so', () => {
  for (const how of ['lost', 'cleared away', 'asleep'] as const) {
    const m = mission({ duel: true }, 'fight'); m.goes(3); expect(m.log).toEqual(['fresh']); const her = m.foes[0]!; if (how === 'lost') m.dies(her, false); else if (how === 'asleep') her.awake = false; else m.off(her);
    m.goes(ALONE - .2); expect(m.log, how).toEqual(['fresh']); m.goes(.4); expect(m.log, how).toEqual(['fresh', 'fresh']); expect(m.foes, how).toHaveLength(1); expect(m.foes[0]).not.toBe(her); expect(m.said[0]).toMatch(/^set in anew: .*"fight"/); m.goes(30); expect(m.log, 'and once is enough').toHaveLength(2);
  }
});
it('sees it when she is gone in the first tick of the beat, as on floor forty', () => { const m = mission(); m.goes(1); m.ends(); m.lets(); m.goes(ALONE + .3); expect(m.beats.beat).toBe('fight'); expect(m.log).toEqual(['on', 'fresh']); expect(m.foes).toHaveLength(1); });
it('does so for men who are waited for, but not while others are there or sleep, and not where nobody is waited for', () => {
  const waits = { still: { text: 'Beat the last guard', have: 1, of: 2 } } as Partial<Playing>, a = mission(waits, 'fight'); a.goes(1); a.dies(a.foes[0]!, false); a.goes(ALONE + .2); expect(a.log).toHaveLength(2);
  const b = mission(waits, 'fight'), other = b.man(); other.awake = false; b.goes(1); b.dies(b.foes[0]!, false); b.goes(20); expect(b.log).toHaveLength(1);
  const d = mission(waits, 'fight'); d.goes(1); d.dies(d.foes[0]!, false, 'fall'); d.goes(20); expect(d.log).toHaveLength(1);
  const c = mission({}, 'fight'); c.goes(1); c.dies(c.foes[0]!, false); c.goes(20); expect(c.log).toHaveLength(1);
});
it('leaves alone whoever has won, is beaten, looks on, or fights on', () => {
  const won = mission({ duel: true }, 'fight'); won.goes(1); won.dies(won.foes[0]!, true); won.goes(20); expect(won.log).toHaveLength(1);
  const gives = mission({ duel: true }, 'fight'); gives.goes(1); Object.assign(gives.foes[0]!, { yielded: true, awake: false }); gives.goes(20); expect(gives.log).toHaveLength(1);
  // (floor thirty-one, 24 December 2026: the Cleaver Boy has given up and is cleared away while they talk, or before)
  for (const how of ['off', 'dies'] as const) { const boy = mission({ duel: true }, 'fight'); boy.goes(1); const he = boy.foes[0]!; Object.assign(he, { yielded: true }); boy.goes(.5); if (how === 'off') boy.off(he); else boy.dies(he, false); boy.goes(20); expect(boy.log, how).toHaveLength(1); expect(boy.said).toEqual([]); }
  const film = mission({ duel: true, hands: 'none' }, 'fight'); film.goes(1); film.dies(film.foes[0]!, false); film.goes(20); expect(film.log).toHaveLength(1);
  const down = mission({ duel: true }, 'fight'); down.goes(1); down.foes[0]!.awake = false; down.fighter.alive = false; down.goes(20); expect(down.log).toHaveLength(1);
  const street = mission({ duel: true }, 'fight'), thug = street.man(); thug.den = 'corner'; street.goes(1); street.dies(thug, false); street.goes(20); expect(street.log).toHaveLength(1);
});
it('does not go on for ever', () => { const m = mission({ duel: true }, 'fight'); for (let i = 0; i < 5; i++) { m.goes(1); if (m.foes[0]) m.dies(m.foes[0], false); m.goes(ALONE + .2); } expect(m.log).toHaveLength(1 + MOST); });
