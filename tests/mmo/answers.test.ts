// The sign over a boss says what to do until he has answered that blow rightly twice, on hard once; after a defeat by him it says it again.
import { expect, it } from 'vitest';
import type { FightEvent, Tell } from '../../src/combat/events';
import type { Fight } from '../../src/combat/fight';
import type { Attack } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import { open, type Bout } from '../../src/kit/bout';
import { bouts, Step } from '../../src/kit/bouts/stands';
import { CUTS } from '../../src/moves/zhen';
import { Learned } from '../../src/mmo/hud/answers';
import { answer } from '../../src/mmo/hud/target';

const low = { id: 'low', name: 'For the ankles', strike: 'arc', does: 'jump' } as Attack, high = { id: 'high', name: 'For the blade', strike: 'arc', does: 'parry' } as Attack;
const man = { kind: {} } as unknown as Foe;
/** a boss of a fight with rules of its own, and one blow of his from the first sign to the end */
function stage(ease = 'normal', save = { right: {} as Record<string, number> }) {
  const foe = { name: 'Brother Shek', awake: true, act: null } as unknown as Foe, fight = { moves: {}, ease: { id: ease }, foes: [foe], time: 0, hero: { grounded: true, dodging: -1 }, fighter: { parrying: 0 } } as unknown as Fight, learned = new Learned(save);
  const blow = (a: Attack, does: (tell: Tell) => FightEvent | void): void => {
    const now = fight as { time: number }, tell = { attack: a, foe, t0: now.time, strikeAt: now.time + 1, done: false, struck: false, cancelled: false } as unknown as Tell; (foe as { act: unknown }).act = { a, tell, over: false };
    for (let i = 0; i < 9; i++) { now.time += 0.1; learned.tick(0.1, fight); } const e = does(tell); now.time += 0.1; learned.tick(0.1, fight); if (e) learned.hears(e, fight);
    Object.assign(tell, { done: true, struck: true }); (foe as { act: unknown }).act = null; Object.assign(fight.hero, { grounded: true }); Object.assign(fight.fighter, { parrying: 0 }); for (let i = 0; i < 6; i++) learned.tick(0.1, fight);
  };
  return { foe, fight, learned, save, blow, jumps: (): void => blow(low, () => void Object.assign(fight.hero, { grounded: false })), knows: (a = low): boolean => learned.knows(fight, foe, a) };
}
it('takes the answer that is written on the blow, whatever rules the fight has', () => {
  expect(answer({ moves: {} } as unknown as Fight, low, man)).toEqual(['jump', 'Jump']); expect(answer({ moves: {} } as unknown as Fight, { ...low, does: undefined }, man)).toEqual(['watch', 'For the ankles']);
});
it('has learned a blow after two right answers, on hard after one, and each blow by itself', () => {
  const s = stage(); s.jumps(); expect(s.knows()).toBe(false); s.jumps(); expect(s.knows()).toBe(true); expect(s.knows(high)).toBe(false);
  const h = stage('hard'); h.jumps(); expect(h.knows()).toBe(true);
});
it('counts neither a wrong answer nor one that did not help', () => {
  const s = stage(); for (let i = 0; i < 3; i++) { s.blow(low, () => void Object.assign(s.fight.fighter, { parrying: 0.2 })); s.blow(low, () => {}); s.blow(low, (tell) => { Object.assign(s.fight.hero, { grounded: false }); return { type: 'hurt', tell } as FightEvent; }); }
  expect(s.save.right).toEqual({});
});
it('does not count a jump that is over before the blow comes', () => {
  const s = stage(); s.jumps(); const n = s.save.right['Brother Shek/low'];
  Object.assign(s.fight.hero, { grounded: false }); s.blow(low, () => void Object.assign(s.fight.hero, { grounded: true })); expect(s.save.right['Brother Shek/low']).toBe(n);
});
it('counts a parry that the fight tells of, and one that its own rules take without a word', () => {
  const s = stage(); s.blow(high, (tell) => ({ type: 'parry', tell }) as FightEvent); s.blow(high, () => void Object.assign(s.fight.fighter, { parrying: 0.2 })); expect(s.knows(high)).toBe(true);
});
it('says a learned one again when it hits him, until he has answered it once more; on hard not', () => {
  const hits = (s: ReturnType<typeof stage>): void => s.blow(low, (tell) => ({ type: 'hurt', tell }) as FightEvent), s = stage(); for (let i = 0; i < 5; i++) s.jumps();
  expect(s.knows()).toBe(true); hits(s); expect(s.knows()).toBe(false); hits(s); s.jumps(); expect(s.knows()).toBe(true);
  const h = stage('hard'); h.jumps(); hits(h); expect(h.knows()).toBe(true);
});
it('says it all again after a defeat by him, and forgets nothing of the others', () => {
  const save = { right: { 'Brother Shek/low': 2, 'Tsang/left': 2 } }, s = stage('normal', save); expect(s.knows()).toBe(true);
  s.learned.hears({ type: 'hero_down', tell: { foe: s.foe } } as unknown as FightEvent, s.fight); expect(s.knows()).toBe(false); expect(save.right).toEqual({ 'Tsang/left': 2 });
});
it('names what still helps where he is kept on his spot: the blade up in time, or held against a heavy blow, and never a dodge', async () => {
  const s = await open(bouts.find((b) => b.id === 'step')! as unknown as Bout, 1), step = new Step(s), { foe } = step.her, says = (id: 'cut' | 'long') => answer(s.fight, CUTS[id], foe);
  expect(says('cut')).toEqual(['parry', 'Parry']); expect(says('long')).toEqual(['hold', 'Hold']);
  expect(answer(s.fight, { ...CUTS.long, strike: 'leap' }, foe)).toEqual(['watch', 'The long thrust']);
});
