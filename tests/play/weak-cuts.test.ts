import { expect, it } from 'vitest';
import type { FightEvent, Weak } from '../../src/combat/events';
import { Yiu } from '../../src/foes/bosses/yiu';
import { AGAIN, STAYS, WeakCuts } from '../../src/play/weak-cuts';

const WEAK: Weak = { word: 'Bounced', line: 'Wait.' }, one = {}, other = {};
function open() { let ear!: (e: FightEvent) => void; const w = new WeakCuts({ on: (f) => { ear = f; } }); return { w, cut: (weak?: Weak, foe: object = one) => { ear({ type: 'hit', hit: { foe, amount: 2, ...(weak && { weak }) } } as unknown as FightEvent); } }; }
it('says after the third weak cut in a row what to do, and not again at once', () => {
  const { w, cut } = open(); cut(WEAK); cut(WEAK); expect(w.now).toBeNull(); cut(WEAK); expect(w.now?.say).toBe('Wait.'); w.tick(STAYS + 0.1); expect(w.now).toBeNull();
  for (let i = 0; i < 3; i++) cut(WEAK); expect(w.now).toBeNull(); w.tick(AGAIN); for (let i = 0; i < 3; i++) cut(WEAK); expect(w.now?.say).toBe('Wait.');
  // (whoever has read it twice is left alone twice as long)
  w.tick(STAYS + 0.1); w.tick(AGAIN); for (let i = 0; i < 3; i++) cut(WEAK); expect(w.now).toBeNull(); w.tick(AGAIN); for (let i = 0; i < 3; i++) cut(WEAK); expect(w.now?.say).toBe('Wait.');
});
it('begins anew after one that told, and with another foe', () => { const { w, cut } = open(); cut(WEAK); cut(WEAK); cut(); cut(WEAK); cut(WEAK); expect(w.now).toBeNull(); cut(WEAK, other); cut(WEAK, other); expect(w.now).toBeNull(); });
it('Yiu: bounced on a light floor, and not while she is open', () => {
  const blow = { amount: 100, poise: 1, knock: 1, heavy: false, dx: 0, dz: -1 }, she = { phase: 'light', open: 0, grace: 1, sat: true }, does = (o: object) => Yiu.prototype.blow.call({ ...she, ...o } as never, blow) as { amount: number; weak?: Weak };
  expect(does({}).weak?.word).toBe('Bounced'); expect(does({ phase: 'heavy' }).weak).toBeUndefined(); expect(does({ open: 1 })).toMatchObject({ amount: 140 }); expect(does({ open: 1 }).weak).toBeUndefined();
});
it('what the beat itself has to say goes first, with its button, for as long as it stands', () => {
  const tip = { id: 'a', say: 'Hide.', way: 'attack' } as const, fight: { on(f: (e: FightEvent) => void): void; tip: typeof tip | null } = { on: () => { /* nobody strikes */ }, tip: null }, w = new WeakCuts(fight); expect(w.now).toBeNull(); fight.tip = tip; expect(w.now).toBe(tip); w.tick(STAYS * 3); expect(w.now).toBe(tip); fight.tip = null; expect(w.now).toBeNull();
});
