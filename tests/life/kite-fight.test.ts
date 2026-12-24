// Kites against each other (src/life/kite-fight.ts): what crosses and what cuts, that a good hand gets all three and no hand none, and that it always ends.
import { describe, expect, it } from 'vitest';
import { FLYERS, Kite, KiteFight, KITES, crossed, medalOf } from '../../src/life/kite-fight';

const DT = 1 / 60, dice = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
type Hand = (q: KiteFight) => { side: number; pulls: boolean };
function plays(hand: Hand, seed = 7): { cut: number; secs: number; touches: number } { const q = new KiteFight(dice(seed)); let t = 0, touches = 0; while (!q.over) { const { side, pulls } = hand(q); if (q.tick(DT, side, pulls) === 'touch') touches++; t += DT; if (t > 400) throw new Error('it never ends'); } return { cut: q.cut, secs: t, touches }; }
/** comes with a long line, pulls while they are crossed, and gets out while his own is short */
const good = (): Hand => { let comes = false; return ({ his, rival, crossed: x }) => { if (his.line > 19) comes = true; else if (his.line < KITES.least + .5) comes = false; return { side: comes ? Math.sign(rival.lean + .25 - his.lean) : Math.sign(rival.lean - .6 - his.lean), pulls: comes && x }; }; };
const mean = (hand: () => Hand): number => { const all = Array.from({ length: 20 }, (_, i) => plays(hand(), i * 97 + 3).cut); return all.reduce((a, b) => a + b, 0) / all.length; };
describe('kites against each other', () => {
  it('crosses the lines only when each kite is on the other\'s side', () => { const a = new Kite(-1.8), b = new Kite(1.8); expect(crossed(a, b)).toBe(false); a.lean = .4; b.lean = -.2; expect(crossed(a, b)).toBe(true); a.line = 2; expect(crossed(a, b)).toBe(false); });
  it('cuts by pulling, and only while they are crossed', () => { const q = new KiteFight(dice(5)); for (let i = 0; i < 60; i++) q.tick(DT, -1, true); expect(q.rival.string).toBe(1); expect(q.his.string).toBe(1); expect(q.his.line).toBeCloseTo(KITES.least); });
  it('gives a good hand most of the three, and whoever never moves none', () => { expect(mean(good)).toBeGreaterThan(2); expect(mean(() => () => ({ side: 0, pulls: false }))).toBeLessThan(.3); });
  it('is not won by holding the button', () => { expect(mean(() => () => ({ side: 0, pulls: true }))).toBeLessThan(.6); expect(mean(() => () => ({ side: 1, pulls: true }))).toBeLessThan(1); });
  it('is over in a minute or two', () => { for (const s of [1, 2, 3, 4]) { const { secs, cut } = plays(good(), s); expect(secs).toBeLessThan(130); expect(secs).toBeGreaterThan(cut * 5); } });
  it('forgives a hand a third of a second late', () => { const late = (): Hand => { const h = good(), line: { side: number; pulls: boolean }[] = Array.from({ length: 20 }, () => ({ side: 0, pulls: false })); return (q) => { line.push(h(q)); return line.shift()!; }; }; expect(mean(late)).toBeGreaterThan(1); });
  it('has a medal for each kite', () => { const m = { bronze: 1, silver: 2, gold: 3 }; expect([undefined, 0, 1, 2, 3].map((n) => medalOf(m, n))).toEqual([null, null, 'bronze', 'silver', 'gold']); expect(FLYERS).toHaveLength(3); });
});
