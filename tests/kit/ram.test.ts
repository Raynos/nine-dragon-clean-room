// The sergeant with the ram-shield (src/kit/ram.ts): two answers, and what does not work
import { describe, expect, it } from 'vitest';
import { play } from '../../src/kit/bout';
import { bouts, type Lane } from '../../src/kit/bouts/ram';

const go = async (how: string, secs = 90) => { const r = await play(bouts[0], { how, secs }), g = r.game as Lane, f = r.fight.fighter; return { g, him: g.him, left: f.hp / f.maxHp, foe: g.foe.hp / g.foe.maxHp, t: r.t }; };
describe('the sergeant and his ram (M6)', () => {
  it('is beaten by whoever stops his run: the shield goes wide', async () => { const r = await go('stops'); expect(r.g.ended).toBe('done'); expect(r.him.stops).toBeGreaterThan(0); expect(r.t).toBeLessThan(60); });
  it('and by whoever slides under it and cuts his heel', async () => { const r = await go('slides'); expect(r.g.ended).toBe('done'); expect(r.him.heels).toBeGreaterThan(0); expect(r.t).toBeLessThan(60); });
  it('runs down whoever stands there', async () => { const r = await go('idle'); expect(r.g.ended).toBe('failed'); });
  it('loses little to somebody who only cuts at the shield', async () => { const a = await go('cuts', 25), b = await go('stops', 25); expect(a.foe).toBeGreaterThan(b.foe + 0.2); });
});
