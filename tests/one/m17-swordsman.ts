// Somebody who fights General Mok with the keys: for his own test (m17-mok.test.ts) and for the run through the whole mission. No test is in here.
import type { Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import type { Action } from '../../src/core/input';
import type { Rng } from '../../src/core/rng';
import { MOK, type MokFight } from '../../src/one/m17/mok';

export interface Plays { rng: Rng; w: MokFight; hand: Hand; hero: { pos: Vec }; look: { yaw: number; pitch: number }; fight: Fight; readonly t: number }
export interface Who { /** of the cuts he answers */ heeds: number; /** how far off he is with the parry (s) */ off: number; /** s until he acts on what he sees */ late: number; /** how often he strikes though the sword is in its sheath, a second; every time it costs him he does it less */ rash: number; /** how often he goes on holding, the first time; it goes up with every fall */ holds: number; /** he finds the Draw after so long (s) */ finds: number; only?: Action }
export const WHO = {
  knows: { heeds: 0.96, off: 0.05, late: 0.15, rash: 0, holds: 1, finds: 0 },
  fresh: { heeds: 0.72, off: 0.1, late: 0.32, rash: 0.25, holds: 0.3, finds: 25 },
  clumsy: { heeds: 0.55, off: 0.13, late: 0.45, rash: 0.4, holds: 0.15, finds: 60 },
} satisfies Record<string, Who>;
export function swordsman(b: Plays, o: Who): () => void {
  const { rng, w, hand, hero } = b, seen = new Map<object, number | null>(); let next = 0, holding = -1, keeps = 0, since = -1, stage = -1, ring = -1;
  return () => {
    const act = w.foe.act, p = hero.pos, f = w.foe.pos, d = Math.hypot(p.x - f.x, p.z - f.z); b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0;
    if (o.only) { if (d > 2) hand.move.y = 1; if (b.t > next) { hand.tap(o.only); next = b.t + 0.3; } return; }
    if (w.stage === 'draw' && stage < 0) stage = b.t; const draws = w.stage === 'draw' && b.t - stage > o.finds;
    if (draws) {
      // hold it back, and let go as the ring comes
      if (act && holding >= 0) { if (ring < 0) ring = b.t; if (b.t - ring > o.late + rng.range(0, 0.1) && w.draw?.full) { hand.release('heavy'); holding = -1; } } else if (!act) ring = -1;
      if (holding < 0 && !act && w.mind.open <= 0 && b.t > next && d < 4) { hand.press('heavy'); holding = b.t; next = b.t + 1.2; } else if (holding >= 0 && b.t - holding > 3) { hand.release('heavy'); holding = -1; }
      if (holding >= 0 || (act && ring < 0)) { if (holding >= 0) return; }
    }
    if (keeps && b.t > keeps) { hand.release('parry'); keeps = 0; }
    if (act && !seen.has(act)) seen.set(act, rng.next() < o.heeds ? act.tell.strikeAt - 0.12 + (rng.next() + rng.next() - 1) * o.off * 2 : null);
    const at = act && seen.get(act); if (act && typeof at === 'number' && b.fight.time >= at && !act.tell.struck) { seen.set(act, null); if (act.a.id === 'cut' && w.both) { if (rng.next() < o.holds + w.fell * 0.25) { hand.press('parry'); keeps = b.t + 1.3; } else hand.tap('parry'); } else if (!keeps) hand.tap('parry'); }
    const soft = w.mind.open > 0.15 && w.stage !== 'hers'; since = soft ? (since < 0 ? b.t : since) : -1; if (d > (soft ? 1.9 : 3.1)) hand.move.y = 1;
    if (w.stage === 'cut' && soft && b.t - since > o.late && w.mind.open > 0.25 && d < 2.6 && b.t > next) { hand.tap('attack'); next = b.t + 0.3; }
    else if (!soft && !act && w.guards && d < MOK.reach && b.t > next && rng.next() < (o.rash * 0.75 ** w.firsts) / 60) { hand.tap('attack'); next = b.t + 0.6; }
  };
}
