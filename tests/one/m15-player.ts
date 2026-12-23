// Whoever plays Old Sze's fight in the tests: sees late, misses things, and climbs back until it is time not to.
import type { Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Rng } from '../../src/core/rng';
import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import type { SzeFight } from '../../src/one/m15/sze';

export interface Plays { w: SzeFight; hand: Hand; hero: { pos: Vec; grounded: boolean }; look: { yaw: number; pitch: number }; rng: Rng; fight: Fight; readonly t: number }
/** heeds: how many of the blows he answers; late: how much later than best (s); climbs: always climbs back, also at the end */
export interface Who { heeds: number; late: number; climbs?: boolean; idle?: boolean }
export function player(b: Plays, o: Who): () => void {
  const { w, hand, hero, rng } = b; let seen: unknown = null, does = '', at = 0, next = 0, hung = 0;
  return () => {
    hand.move.x = hand.move.y = 0; hand.release('grapple'); if (o.idle) return; const r = w.rope, h = r.rel(hero.pos), s = r.rel(w.foe.pos), d = s.s - h.s, way = Math.sign(d) || 1;
    b.look.yaw = way > 0 ? Math.PI : 0;
    if (r.has) { hung += M.tick; if ((!r.comes || o.climbs) && hung > 0.8 && !r.up) hand.tap('jump'); return; } hung = 0;
    if (w.winds >= 0) { if (w.winds > 0.35 + o.late && o.heeds > 0.4) hand.press('grapple'); return; }
    const act = w.foe.act;
    if (act && !act.over) {
      if (act !== seen) { seen = act; does = rng.next() < o.heeds ? act.a.does ?? '' : 'miss'; at = 0.17 - o.late * 0.25 * rng.next(); }
      const left = act.tell.strikeAt - w.fight.time; if (left > 0 && left < at) { if (does === 'jump') hand.tap('jump'); if (does === 'parry') hand.tap('parry'); does = 'miss'; } return;
    }
    // on to her while she is open, and to where he can stand else; out in the middle of the planks, never at the edge
    const soft = w.open > 0.1 || r.braced, want = soft ? 1.5 : 4.4, n = w.plankAt(h.s), side = 0.7 - h.o; hand.move.y = Math.abs(d) > want ? 1 : Math.abs(d) < want - 0.8 && !soft && w.planks[n - way] === 'whole' ? -1 : 0;
    if (w.planks[n] === 'loose' && !hand.move.y) hand.move.y = w.planks[n + way] === 'whole' ? 1 : -1; hand.move.x = Math.abs(side) > 0.15 ? Math.sign(-side * way) * 0.5 : 0; if (w.planks[n + way] === 'gone' && hand.move.y > 0 && hero.grounded) hand.tap('jump');
    if (soft && Math.abs(d) < 2.4 && b.t > next) { hand.tap('attack'); next = b.t + 0.3; }
  };
}
export const WHO = { knows: { heeds: 0.95, late: 0.1 }, new: { heeds: 0.68, late: 0.3 }, clumsy: { heeds: 0.5, late: 0.45 }, climbs: { heeds: 0.95, late: 0.1, climbs: true }, idle: { heeds: 0, late: 0, idle: true } } satisfies Record<string, Who>;
