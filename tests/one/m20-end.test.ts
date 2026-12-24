// The end of mission 20, as far as numbers can say: the lever wants both hands for as long as the script says and goes back up when he lets go, the city's answer has its seven pictures in
// forty seconds, his evening is as long whatever he did, and the last window goes out and comes back as it is written. How it looks and plays is for the walks (tools/walks/both-hands-end.mjs).
import { expect, it } from 'vitest';
import { C12, pictureAt } from '../../src/one/m20/answers';
import { climbs, HOME, onWay } from '../../src/one/m20/evening';
import { LAST, lampAt, shadowAt } from '../../src/one/m20/last';
import { Pull, PULL } from '../../src/one/m20/lever';

const DT = 1 / 60, runs = (p: Pull, secs: number, held: boolean): void => { for (let i = 0; i < Math.round(secs / DT); i++) p.tick(DT, held); };
it('the lever: held to the catch it stays there by itself; let go before that, it goes all the way back up and he begins again', () => {
  const p = new Pull(); runs(p, PULL.down * 0.5, true); expect(p.k).toBeGreaterThan(0.4); expect(p.cut).toBe(true); runs(p, 1, false); expect(p.k).toBe(0); expect(p.cut).toBe(false); expect(p.lost).toBe(0);
  runs(p, PULL.down + PULL.catches - 0.2, true); expect(p.k).toBe(1); expect(p.caught).toBe(false); runs(p, 1, false); expect(p.k).toBe(0); expect(p.lost).toBe(1);
  runs(p, PULL.down + PULL.catches + 0.2, true); expect(p.caught).toBe(true); runs(p, 1, false); expect(p.k).toBe(2); expect(p.over).toBe(false); runs(p, PULL.over, false); expect(p.over).toBe(true);
});
it('the city answers in seven pictures and forty seconds', () => { expect(C12.ends).toHaveLength(7); expect(C12.ends.at(-1)).toBe(40); expect(pictureAt(0)).toEqual({ n: 1, k: 0 }); expect(pictureAt(C12.ends[0]).n).toBe(2); expect(pictureAt(39.9).n).toBe(7); expect(pictureAt(60).n).toBe(7); });
it('his evening is as long in all three, and everything that is said in it is said before its end', () => {
  for (const way of ['cut', 'turn', 'hand'] as const) { const all = Object.values(HOME[way]).flat().filter((x): x is number => typeof x === 'number'); expect(Math.max(...all), way).toBeLessThan(HOME.ends - 2); }
  const said = { cut: [HOME.cut.names, HOME.cut.oranges, HOME.cut.owe], turn: [HOME.turn.orange, HOME.turn.leave, HOME.turn.owe], hand: [HOME.hand.bill, HOME.hand.owe, HOME.hand.one] }; for (const [way, at] of Object.entries(said)) for (const [i, t] of at.slice(1).entries()) expect(t - at[i]!, `${way}: one after the other`).toBeGreaterThan(3);
});
it('the last window: on, a shadow goes across, out, a count of three, and on again until it is black', () => {
  const on = (t: number): boolean => lampAt(t), [a, b] = LAST.crosses; expect([0, LAST.on + 0.1, LAST.out + 0.1, LAST.again - 0.1, LAST.again + 0.1, LAST.black].map(on)).toEqual([false, true, false, false, true, true]); expect(LAST.again - LAST.out).toBeCloseTo(3);
  expect(shadowAt(a - 0.1)).toBeNull(); expect(shadowAt(a)).toBe(-1); expect(shadowAt(b)).toBeCloseTo(1); expect(shadowAt(b + 0.1)).toBeNull(); expect(a).toBeGreaterThan(LAST.on); expect(b).toBeLessThan(LAST.out); expect(LAST.title).toBeGreaterThan(LAST.black); expect(LAST.over).toBeGreaterThan(LAST.title + 3);
});
it('a way with corners is walked to its end, and the stair by the river goes up', () => { const way = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }, { x: 3, y: 0, z: 2 }]; expect(onWay(way, 1)).toMatchObject({ x: 0, z: 1, over: false }); expect(onWay(way, 3)).toMatchObject({ x: 1, z: 2, over: false }); expect(onWay(way, 9)).toMatchObject({ x: 3, z: 2, over: true }); expect(climbs(-99)).toBe(0); expect(climbs(1)).toBeGreaterThan(climbs(0)); });
