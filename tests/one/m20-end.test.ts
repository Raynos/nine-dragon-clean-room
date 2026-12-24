// The end of mission 20, as far as numbers can say: the lever wants both hands for as long as the script says and goes back up when he lets go, and the city's answer has its seven pictures in
// forty seconds. How it looks and plays is for the walks (tools/walks/both-hands-end.mjs).
import { expect, it } from 'vitest';
import { C12, pictureAt } from '../../src/one/m20/answers';
import { Pull, PULL } from '../../src/one/m20/lever';

const DT = 1 / 60, runs = (p: Pull, secs: number, held: boolean): void => { for (let i = 0; i < Math.round(secs / DT); i++) p.tick(DT, held); };
it('the lever: held to the catch it stays there by itself; let go before that, it goes all the way back up and he begins again', () => {
  const p = new Pull(); runs(p, PULL.down * 0.5, true); expect(p.k).toBeGreaterThan(0.4); expect(p.cut).toBe(true); runs(p, 1, false); expect(p.k).toBe(0); expect(p.cut).toBe(false); expect(p.lost).toBe(0);
  runs(p, PULL.down + PULL.catches - 0.2, true); expect(p.k).toBe(1); expect(p.caught).toBe(false); runs(p, 1, false); expect(p.k).toBe(0); expect(p.lost).toBe(1);
  runs(p, PULL.down + PULL.catches + 0.2, true); expect(p.caught).toBe(true); runs(p, 1, false); expect(p.k).toBe(2); expect(p.over).toBe(false); runs(p, PULL.over, false); expect(p.over).toBe(true);
});
it('the city answers in seven pictures and forty seconds', () => { expect(C12.ends).toHaveLength(7); expect(C12.ends.at(-1)).toBe(40); expect(pictureAt(0)).toEqual({ n: 1, k: 0 }); expect(pictureAt(C12.ends[0]).n).toBe(2); expect(pictureAt(39.9).n).toBe(7); expect(pictureAt(60).n).toBe(7); });
