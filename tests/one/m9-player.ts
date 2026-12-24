// Whoever plays Lady Sung's two bets, in the tests of her rules and by keys in the page: he sees her strokes late, tells some of them wrong, and in the second bet lets a heavy blow go.
import type { Hand } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import type { Vec } from '../../src/core/hook';
import type { Rng } from '../../src/core/rng';
import type { SungFight } from '../../src/one/m9/sung';

/** `from`: her room's own metres, where the tables are at x -4.6 and 4.6 */
export interface Reader { rng: Rng; w: SungFight; hand: Hand; hero: { pos: Vec }; look: { yaw: number }; from?(p: Vec): Vec; readonly t: number }
/** `reads`: so many strokes he tells right by her eyes; `late`: s until he acts on it; `lies`: so often he thinks of the False Cut when a heavy blow would do; `only`: this button, all the time */
export interface Reads { reads: number; late: number; lies: number; only?: Action }
export const READS: Record<'knows' | 'new' | 'clumsy', Reads> = { knows: { reads: 0.95, late: 0.16, lies: 1 }, new: { reads: 0.68, late: 0.25, lies: 0.5 }, clumsy: { reads: 0.55, late: 0.28, lies: 0.3 } };
/** (the room is not turned in the city, only put elsewhere: so a way in its metres is the same way there) */
const own = (b: Reader, p: Vec): Vec => b.from?.(p) ?? p;
export function to(b: Reader, x: number, z: number, near = 0.2): boolean {
  const p = own(b, b.hero.pos), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), c = Math.cos(b.look.yaw), s = Math.sin(b.look.yaw), m = b.hand.move; m.x = m.y = 0; if (d < near) return true;
  m.x = (c * dx - s * dz) / d; m.y = (-s * dx - c * dz) / d; return false;
}
/** to her, round whatever table stands between; true: nothing does, and she is so near */
export function round(b: Reader, near = 2.2): boolean {
  const { fight, foe } = b.w, h = b.hero.pos, p = own(b, h), f = own(b, foe.pos); if (fight.clear({ ...h, y: h.y + 1.2 }, { ...foe.pos, y: foe.pos.y + 1.2 })) return to(b, f.x, f.z, near);
  // (the corner of that table that is the shortest way, going on along its side)
  const side = Math.sign(p.x + f.x), z = (p.z + f.z < 0 ? -1 : 1) * 1.35, inner = side * 3.25, outer = side * 6; if (Math.abs(p.z) < 1.2) to(b, Math.abs(p.x - inner) < Math.abs(p.x - outer) ? inner : outer, z, 0.05); else to(b, f.x, z, 0.1); return false;
}
export function reader(b: Reader, o: Reads): () => void {
  const { rng, w, hand, hero } = b; let next = 0, saw: object | null = null, bait = false, falls = false, eyes = false, trusts = true, press = 0, does: 'parry' | 'dodge' | null = null, goes = 0;
  return () => {
    const p = hero.pos, q = w.foe.pos, f = own(b, q), d = Math.hypot(p.x - q.x, p.z - q.z), s = w.mind.stroke; b.look.yaw = Math.atan2(p.x - q.x, p.z - q.z); hand.move.x = hand.move.y = 0;
    if (o.only) { to(b, f.x, f.z, 1.4); if (b.t > next) { hand.tap(o.only); next = b.t + 0.26; } return; }
    if (goes && b.t > goes) { goes = 0; hand.tap('attack'); return; }
    if (s && s !== saw) {
      // (told wrong, a lie is answered and the truth is not)
      saw = s; const { left } = w.mind.row!, right = rng.next() < o.reads, answers = right === s.true; does = answers ? (rng.next() < 0.7 ? 'parry' : 'dodge') : null; press = b.t + Math.max(o.late + rng.range(-0.05, 0.05), left - 0.14);
    }
    if (does && b.t > press) { if (does === 'dodge') hand.move.x = 1; hand.tap(does); does = null; return; }
    if (s) { round(b, 2.4); return; }
    // (she stands there open and is not: whoever does not see where her eyes are strikes)
    if (w.mind.bluff > 0 !== bait) { bait = !bait; falls = bait && rng.next() >= o.reads; }
    if (w.o.bet === 1) { if (w.mind.open > 0 || falls) { round(b, 1.7); if (d < 2.8 && b.t > next) { hand.tap('attack'); next = b.t + 0.35; } } else round(b, 2.4); return; }
    if (!round(b, 2.4)) return;
    // (and in the second bet, whether she would see his lie)
    if (w.mind.watches !== eyes) { eyes = !eyes; trusts = rng.next() < o.reads; if (!eyes) next = Math.max(next, b.t + o.late); }
    if (b.t > next && !w.foe.act && !(eyes && trusts)) { hand.tap('heavy'); if (rng.next() < o.lies) goes = b.t + rng.range(0.08, 0.2); next = b.t + 1.6; }
  };
}
