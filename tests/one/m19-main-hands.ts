// Whoever climbs the water main (src/one/m19/main19.ts) in its test and in the walk by keys: he has the stick and the jump, sees the next place he is to go to, and waits before a
// mouth that knocks. No test is in here.
import type { Vec } from '../../src/core/hook';
import { type Climbs, WAY } from '../../src/one/m19/main19';
import type { Doorway } from '../../src/one/m3/where';

interface Hands { move: { x: number; y: number }; isHeld(a: 'jump'): boolean; press(a: 'jump'): void; release(a: 'jump'): void; tap(a: 'interact'): void }
interface Body { readonly pos: Vec; readonly vel: Vec; readonly grounded: boolean }
/** one tick of it; `t` in s. In the place's own metres: in the city `door` is where it lies there */
export function climbs19(o: { hero: Body; hand: Hands; look: { yaw: number } }, door: Doorway | null = null): (p: Climbs, t: number) => void {
  let left = -9, second = false, asked = -9; return (p, t) => {
    const { hero, hand, look } = o, h = door ? { pos: door.from(hero.pos), vel: hero.vel, grounded: hero.grounded } : hero, turn = door?.out ?? 0, { to, by: goes } = WAY[p.leg]!, /* (off the pipe: up on it again) */ by = goes === 'run' && h.pos.y < to.y - 0.8 ? 'leap' : goes, dx = to.x - h.pos.x, dz = to.z - h.pos.z, d = Math.hypot(dx, dz); hand.move.x = hand.move.y = 0;
    if (p.use?.()) { if (t - asked > 0.6) { asked = t; hand.tap('interact'); } return; } if (d > 0.05) look.yaw = Math.atan2(-dx, -dz) + turn;
    if (by === 'climb') { hand.move.y = 1; if (hand.isHeld('jump')) hand.release('jump'); return; }
    // (before a mouth that knocks or blows he stands still: it lies across his way, not two steps before him)
    if (h.grounded && by === 'run') for (const s of p.steam) if (s.state !== 'off' && p.leg === 0) { const ahead = h.pos.z - (door ? door.from(s.at) : s.at).z; if (ahead > 0.9 && ahead < 2.6) return; }
    if (d > 0.2) hand.move.y = 1; if (by === 'run') { if (hand.isHeld('jump')) hand.release('jump'); return; }
    if (h.grounded) { if (hand.isHeld('jump')) { hand.release('jump'); return; } if (d > 0.7 && t - left > 0.35) { left = t; second = false; hand.press('jump'); } return; }
    // (once more from the air, when the first leap has spent itself and he is not there yet)
    const u = t - left; if (hand.isHeld('jump') && u > 0.3 && !second) hand.release('jump'); else if (!second && u > 0.36 && h.vel.y < 2 && (d > 0.9 || h.pos.y < to.y + 0.1)) { second = true; hand.press('jump'); } else if (second && hand.isHeld('jump') && u > 0.75) hand.release('jump');
  };
}
