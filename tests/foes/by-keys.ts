// The person with a keyboard of tools/zone/by-keys.mjs, on the fight's own clock: he sees the one sign that is nearest to landing, knows it after his delay,
// misses some, presses a little early or late, and strikes whenever he is near and nothing is about to land. The bot (src/combat/bot.ts) steps out of
// a blow's reach and reads two at once: he wins fights that this one loses.
import { Rng } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import type { Ring } from '../combat/ring';

/** s until he knows a sign, s he is off by, and the share he misses (HANDS there) */
export interface Keys { react: number; error: number; miss: number; /** s that the picture and the keys take on the page: he aims without knowing of it, so all he does comes so much later */ lag?: number }
export const FAIR: Keys = { react: 0.28, error: 0.065, miss: 0.2 }, SLOW: Keys = { react: 0.38, error: 0.1, miss: 1 / 3 };
/** The slow hand as it is on the page. Without the delay it slid from 59 of Tsang's blows in 100, by keys on the page from 42; with it from 44. How hard a fight is, is counted with this one */
export const PAGED: Keys = { ...SLOW, lag: 0.07 };
const AHEAD = 0.13, TURN = 3.5;
/** before each tick of the ring: what his hands do now, against this one */
export function byKeys(r: Ring, foe: Foe, { react, error, miss, lag = 0 }: Keys, seed: number): () => void {
  const rng = new Rng(`keys ${seed}`), gauss = (): number => Math.sqrt(-2 * Math.log(1 - rng.next())) * Math.cos(2 * Math.PI * rng.next()); let act: object | null = null, t0 = 0, done = true, at = 0, cut = -9, gap = 0.42, busy = 0, back = 0;
  return () => {
    const { hand, look, hero, fight } = r, now = fight.time, a = foe.act; hand.move.x = 0; hand.move.y = 0;
    if ((back -= M.tick) > 0) { hand.move.y = -1; return; } if ((busy -= M.tick) > 0) return; hand.release('parry');
    if (a && a !== act && !a.tell.struck) { act = a; t0 = now; done = rng.chance(miss); at = Math.max(now + react, a.tell.strikeAt - AHEAD + lag + error * gauss()); }
    const comes = !!a && a === act && !a.tell.struck && !done, waits = (s: number): boolean => comes && now - t0 >= react && at - now < s;
    if (comes && now >= at) { done = true; if (a.a.does === 'parry' || a.a.does === 'hold') { hand.press('parry'); busy = 0.08; } else if (a.a.does === 'jump') hand.tap('jump'); else { hand.tap('dodge'); hand.move.y = -1; back = 0.06; } return; }
    const dx = foe.pos.x - hero.pos.x, dz = foe.pos.z - hero.pos.z, d = Math.hypot(dx, dz), to = Math.atan2(-dx, -dz) - look.yaw, off = Math.atan2(Math.sin(to), Math.cos(to)), most = TURN * M.tick; look.yaw += Math.max(-most, Math.min(most, off));
    if (d > 2.1 && Math.abs(off) < 0.7 && !waits(0.16)) hand.move.y = 1;
    if (d < 2.1 && Math.abs(off) < 0.6 && now - cut > gap && !waits(0.26)) { cut = now; gap = 0.36 + rng.next() * 0.16; hand.tap('attack'); }
  };
}
