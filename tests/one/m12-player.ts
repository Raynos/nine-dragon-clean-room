// Somebody who fights Captain Yip with the keys: for her own test (m12-yip.test.ts) and for the run through the whole mission (m12-through.test.ts). No test is in here.
import type { Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import type { Action } from '../../src/core/input';
import type { Rng } from '../../src/core/rng';
import type { YipFight } from '../../src/one/m12/yip';

/** what he sees and holds: the fight, her, his own hands and where he looks */
export interface Plays { rng: Rng; w: YipFight; hand: Hand; hero: { pos: Vec }; look: { yaw: number; pitch: number }; fight: Fight; readonly t: number }
export interface Who { /** of her blows he answers */ heeds: number; /** s until he acts on what he sees */ late: number; /** how often he puts his weight into it at first; every time it sends him past her he does it less */ heavy: number; /** of the Turns he could do, he does */ turns: number; only?: Action }
export function player(b: Plays, o: Who): () => void {
  const { rng, w, hand, hero } = b, seen = new Map<object, { how: 'miss' | 'parry' | 'dodge'; at: number }>(); let next = 0, bound = -1, does = false, since = -1;
  return () => {
    const act = w.foe.act, p = hero.pos, f = w.foe.pos, d = Math.hypot(p.x - f.x, p.z - f.z); b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0;
    if (o.only) { if (d > 1.4) hand.move.y = 1; if (b.t > next) { hand.tap(o.only); next = b.t + 0.25; } return; }
    if (w.leans) { if (bound < 0) { bound = b.t; does = rng.next() < o.turns; } if (does && b.t - bound > o.late * 0.6) hand.move.y = -1; return; } bound = -1;
    if (act && !act.tell.struck) { let q = seen.get(act); if (!q) seen.set(act, (q = { how: rng.next() > o.heeds ? 'miss' : w.stage === 3 || rng.next() < 0.6 ? 'parry' : 'dodge', at: rng.range(0.07, 0.19) })); if (q.how !== 'miss' && act.tell.strikeAt - b.fight.time < q.at) { if (q.how === 'dodge') hand.move.x = 1; hand.tap(q.how as Action); q.how = 'miss'; return; } if (q.how === 'parry') return; }
    // an arm is on its way: out of the gap
    for (const g of w.wheels) if (g.state !== 'off' && Math.abs(p.z - g.at.z) < 0.9 && rng.next() < o.heeds) hand.move.y = d > 3 ? 1 : -1;
    const soft = w.mind.open > 0.2; since = soft ? (since < 0 ? b.t : since) : -1;
    if ((soft && b.t - since > o.late) || (w.stage < 3 && !act)) { if (d > 1.6) hand.move.y = 1; if (d < 2.4 && b.t > next) { hand.tap(rng.next() < o.heavy * 0.8 ** w.rode ? 'heavy' : 'attack'); next = b.t + rng.range(0.35, 0.9); } }
  };
}
/** as good as three kinds of people */
export const WHO = { knows: { heeds: 0.95, late: 0.15, heavy: 0, turns: 1 }, new: { heeds: 0.6, late: 0.4, heavy: 0.3, turns: 0.6 }, clumsy: { heeds: 0.4, late: 0.6, heavy: 0.4, turns: 0.45 } } satisfies Record<string, Who>;
