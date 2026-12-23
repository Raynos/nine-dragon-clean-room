// People cut while their place is still being built: each is handed over once, and whoever was not cut ahead is cut as before.
import { afterEach, expect, it } from 'vitest';
import { cast, castAhead, forgetsAhead } from '../../src/crowd/making';
import { HER, nightRoster } from '../../src/crowd/wardrobe';

const all = nightRoster(24).filter((o) => o.key !== HER).slice(0, 3), got = async (): Promise<Map<number, unknown>> => { const m = new Map<number, unknown>(); await cast(all, (c, n) => { expect(m.has(n)).toBe(false); expect(c.key).toBe(all[n]!.key); m.set(n, c); }); return m; };
afterEach(forgetsAhead);
it('gives everybody once, whether cut ahead or not', async () => {
  castAhead(all.slice(0, 2)); const first = await got(); expect([...first.keys()].sort()).toEqual([0, 1, 2]);
  const second = await got(); expect(second.size).toBe(3); for (const [n, c] of second) expect(c).not.toBe(first.get(n));
});
it('asked twice ahead it cuts them once, and forgets whom nobody wanted', async () => { castAhead(all); castAhead(all); forgetsAhead(); expect((await got()).size).toBe(3); });
