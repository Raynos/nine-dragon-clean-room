// The last wheel of mission 19 (src/one/m19/last.ts): both ways as the script has them. That he turns it himself in both, that her hand has to be lifted off first in
// one, and that nobody says a word there. How it looks, this doesn't say.
import { expect, it } from 'vitest';
import type { Beat, Cue, Game } from '../../pages/one/types';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m19';
import { hallOf, TURN } from '../../src/one/m19/hall';
import { LAST, sixth, streetsOf } from '../../src/one/m19/last';
import { HALL, VALVES } from '../../src/one/m19/valves';
import type { Goes } from '../../src/one/plain';
import { open } from './m12-bare';
import talk from '../../story/talks/m19/the-last-wheel.json';

type On = Goes & { sixth(): { part: string; kills: boolean } };
async function begins(way: 'kill' | 'can') {
  const g = await open(mission, 'valves', 19), said: string[] = [], game = Object.assign(g, { chose: () => way, says: (id: string) => { said.push(id); return () => {}; }, cue: (id: string) => { said.push(id); }, talk: () => { throw new Error('nobody talks here'); } }) as unknown as Game;
  const p = (await (sixth as Beat)({ game, place: g, fresh: true, tries: 0 } as unknown as Cue)) as On, look = g.cam as unknown as { yaw: number; pitch: number }; let t = 0;
  const step = (): string => { t += M.tick; g.hand.now += M.tick; g.fight.tick(p.hands === 'none' ? ({ move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false } as never) : g.hand, look as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); return p.tick(M.tick) as string; };
  const walks = (): void => { for (let k = 0; k < 60 * 8; k++) { const dx = HALL.wheels[5] - g.hero.pos.x, dz = HALL.z0 + 0.8 - g.hero.pos.z; if (Math.hypot(dx, dz) < 0.5) break; look.yaw = Math.atan2(-dx, -dz); g.hand.move.y = 1; step(); } g.hand.move.y = 0; };
  return { g, p, said, step, walks, get t() { return t; }, game, until(is: () => boolean, most: number) { for (const end = t + most; t < end && !is();) step(); expect(is(), `${p.sixth().part} after ${t.toFixed(1)} s`).toBe(true); } };
}
it('kill: the picture stays on the tag, her hand has to be lifted off, then he turns it, and nobody says a word', { timeout: 120_000 }, async () => {
  const b = await begins('kill'), { fong } = hallOf(b.game); expect(b.p.sixth().kills).toBe(true); expect(b.p.lens?.(0)).not.toBeNull(); b.until(() => b.p.sixth().part === 'hand', LAST.tag + 0.5); expect(b.p.lens?.(0)).toBeNull(); expect(fong.st.contact?.weight).toBe(1);
  // (her hand is still on it: holding on does not turn the wheel before it is off)
  b.walks(); b.g.hand.press('interact'); for (let k = 0; k < 60 * (LAST.lifts * 0.6); k++) b.step(); expect(TURN[5]).toBe(0); expect(b.p.sixth().part).toBe('hand'); b.until(() => b.p.sixth().part === 'wheel', 2); expect(fong.st.contact).toBeUndefined();
  for (let k = 0; k < 90; k++) b.step(); expect(TURN[5], 'the wheel wants a hold of its own').toBe(0); b.g.hand.release('interact'); b.step(); b.g.hand.press('interact'); b.until(() => b.p.sixth().part === 'open', VALVES.hold + 0.3); let how = ''; for (let k = 0; k < 60 * 4 && how !== 'done'; k++) how = b.step(); expect(how).toBe('done'); expect(TURN[5]).toBe(1); expect(b.said).toEqual([]);
});
it('can: she goes to the end of the queue, the old woman moves her can up a foot, she steps forward, and he turns the wheel', { timeout: 120_000 }, async () => {
  const b = await begins('can'), { fong } = hallOf(b.game), q = streetsOf(b.game), last = q.last.pos.x; expect(b.p.sixth().kills).toBe(false); b.until(() => q.moved > 0, 25); expect(fong.pos.x).toBeLessThan(q.last.pos.x); const x = fong.pos.x;
  b.until(() => b.p.sixth().part === 'wheel', 6); expect(q.moved).toBe(1); expect(q.last.pos.x).toBeCloseTo(last + LAST.foot); expect(fong.pos.x).toBeCloseTo(x + LAST.foot, 1); expect(TURN[5]).toBe(0);
  b.walks(); b.g.hand.press('interact'); b.until(() => b.p.sixth().part === 'open', 2); expect(hallOf(b.game).open).toBe(6); expect(b.said).toEqual([]);
});
it('asks it as a choice that is held, with both ways as deeds, and not a word after the cut', () => {
  const choice = (talk.steps as { choice?: string; changes?: number; replies?: { id: string; deed?: boolean; then: { text?: string }[] }[] }[]).find((s) => s.choice === 'mrs-fong')!; expect(choice.changes).toBe(1.5); expect(choice.replies!.map((r) => [r.id, r.deed, r.then.filter((s) => s.text).length])).toEqual([['kill', true, 0], ['can', true, 3]]);
});
