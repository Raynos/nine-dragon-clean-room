// Bowls up a rope (src/life/hoist.ts): what a steady hand reaches, what each fault costs, and that no load is out of reach.
import { describe, expect, it } from 'vitest';
import { Hoist, HOIST, LOADS, medalOf, type Load, type Tells } from '../../src/life/hoist';

const AT = { window: 8.6, pulley: 10.4, secs: 45 }, MIX: readonly Load[] = ['rice', 'soup', 'buns', 'rice', 'buns', 'soup'], DT = 1 / 60;
/** lets go when the tray would come to rest so far from the window's middle; `late`: ticks his hand needs */
function plays(aim: (n: number) => number, late = 0, loads = MIX): { q: Hoist; first: number; told: Tells[] } {
  const q = new Hoist(AT, loads), told: Tells[] = [], hand: boolean[] = Array.from({ length: late }, () => false); let first = 0, t = 0;
  while (!q.over) {
    const rests = q.high + q.speed ** 2 / (2 * LOADS[q.load].runs), wants = q.does === 'hangs' && rests < AT.window + aim(q.given + q.spilt) && /* (over the window he lets it sink) */ !(q.speed < 0 && q.high > AT.window - HOIST.reach); hand.push(wants);
    const s = q.tick(DT, hand.shift()!); t += DT; if (s) told.push(s); if (s === 'taken' && !first) first = t; if (t > 200) throw new Error('it never ends');
  }
  return { q, first, told };
}
describe('bowls up to a window', () => {
  it('gives a steady hand the first bowl within ten seconds, and gold in reach but not for nothing', () => {
    const { q, first } = plays(() => 0); expect(first).toBeLessThan(5); expect(q.spilt).toBe(0); expect(q.given).toBeGreaterThanOrEqual(9); expect(q.given).toBeLessThan(13);
  });
  it('forgives a hand a tenth of a second late', () => { const { q } = plays(() => -0.25, 6); expect(q.given).toBeGreaterThanOrEqual(8); });
  it.each(Object.keys(LOADS) as Load[])('can be done with %s alone', (load) => { const { q } = plays(() => 0, 0, [load]); expect(q.given).toBeGreaterThan(6); expect(q.spilt).toBe(0); });
  it('tips over in the pulley for whoever never lets go, and that costs time and not the round', () => {
    const { q, told } = plays((n) => (n === 0 ? 99 : 0)); expect(told.filter((x) => x === 'tipped')).toHaveLength(1); expect(q.given).toBeGreaterThanOrEqual(7); expect(q.given).toBeLessThan(plays(() => 0).q.given);
  });
  it('sinks back to the window from above, and is taken then', () => { const { q, told } = plays((n) => (n === 0 ? 1 : 0)); expect(told[1]).toBe('taken'); expect(q.spilt).toBe(0); });
  it('stays where it is under the window, and goes on with the next pull', () => {
    const q = new Hoist(AT, ['rice']); q.tick(DT, false); for (let i = 0; i < 60; i++) q.tick(DT, true); for (let i = 0; i < 90; i++) q.tick(DT, false);
    const { high } = q; expect(high).toBeGreaterThan(1); for (let i = 0; i < 60; i++) q.tick(DT, false); expect(q.high).toBe(high); for (let i = 0; i < 20; i++) q.tick(DT, true); expect(q.high).toBeGreaterThan(high);
  });
  it('waits with the clock for the first pull, and does not take the press that began it for one', () => {
    const q = new Hoist(AT, MIX); for (let i = 0; i < 120; i++) q.tick(DT, true); expect(q.high).toBe(0); expect(q.left).toBe(AT.secs);
    for (let i = 0; i < 60; i++) q.tick(DT, false); expect(q.left).toBe(AT.secs); q.tick(DT, true); expect(q.left).toBeLessThan(AT.secs);
  });
  it('says over once, and does nothing after it', () => { const { q, told } = plays(() => 0); expect(told.filter((x) => x === 'over')).toHaveLength(1); const { given } = q; for (let i = 0; i < 200; i++) expect(q.tick(DT, true)).toBeNull(); expect(q.given).toBe(given); });
  it('has a medal for so many bowls', () => { const m = { bronze: 4, silver: 6, gold: 9 }; expect([undefined, 3, 4, 8, 9].map((n) => medalOf(m, n))).toEqual([null, null, 'bronze', 'silver', 'gold']); expect(HOIST.reach).toBeLessThan((AT.pulley - AT.window) / 2); });
});
