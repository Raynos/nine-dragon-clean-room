// Who fights Brother Shek in the tests and in the walk (m8-shek.test.ts, m8-keys.ts): hands that see late and miss things, and hands that only know one button. No test is in here.
import type { Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import type { Action } from '../../src/core/input';
import type { Rng } from '../../src/core/rng';
import { M } from '../../src/metrics';
import type { ShekFight } from '../../src/one/m8/shek';

export interface Plays { w: ShekFight; rng: Rng; hand: Hand; hero: { readonly pos: Vec }; look: { yaw: number; pitch: number }; fight: Fight; readonly t: number }
export function to(b: Plays, x: number, z: number, near = 0.2): boolean {
  const p = b.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), c = Math.cos(b.look.yaw), s = Math.sin(b.look.yaw), m = b.hand.move; m.x = m.y = 0; if (d < near) return true;
  m.x = (c * dx - s * dz) / d; m.y = (-s * dx - c * dz) / d; return false;
}
/** `heeds`: so many blows he sees coming; `late`: s until he acts on what he sees; `knows`: from which Wrap on, or which time wound, he turns with it by himself; `pipe`: s until he thinks of the pipe */
export interface Who { heeds: number; late: number; knows: number; pipe: number; shown?: number; /** once he has done it: so often he does it again */ keeps?: number; only?: boolean }
export function player(b: Plays, o: Who): () => void {
  const { rng, w, hand, hero } = b, seen = new Map<object, { how: 'miss' | 'parry' | 'dodge' | 'jump'; at: number }>(); let next = 0, since = -1, bound = -1, times = 0, does = false, dry = 0;
  return () => {
    const act = w.foe.act, p = hero.pos, f = w.foe.pos, d = Math.hypot(p.x - f.x, p.z - f.z); b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0;
    if (o.only) { to(b, f.x, f.z, 1.3); if (b.t > next) { hand.tap('attack'); next = b.t + 0.22; } return; }
    if (w.wound) {
      if (bound < 0) { bound = b.t; times++; does = w.wound.met && (times > o.knows || rng.next() < (w.wraps_ ? (o.keeps ?? 0.75) : w.offer ? (o.shown ?? 0.8) : 0)); }
      if (b.t - bound > o.late + 0.15) { if (does) hand.tap('heavy'); else if (w.stage === 1 || w.learns || !w.wound.met) to(b, f.x, f.z, 0.3); else to(b, 2 * p.x - f.x, 2 * p.z - f.z, 0); } return;
    }
    bound = -1;
    if (act && !act.tell.struck) {
      let q = seen.get(act); if (!q) { const id = act.a.id, r = rng.next(); seen.set(act, (q = { how: rng.next() > o.heeds ? 'miss' : id === 'low' ? (r < 0.6 ? 'jump' : 'parry') : id === 'high' ? (w.stage > 1 || r < 0.5 ? 'parry' : 'dodge') : 'dodge', at: rng.range(0.08, 0.2) })); }
      if (q.how !== 'miss' && act.tell.strikeAt - b.fight.time < q.at) { if (q.how === 'dodge') hand.move.x = 1; hand.tap(q.how as Action); q.how = 'miss'; return; }
    }
    if (w.less.lies) { to(b, w.less.lies.x, w.less.lies.z, 0.3); return; }
    if (w.dries) dry += M.tick;
    if (w.dries && dry > o.pipe) { if (to(b, w.o.pipe.x, w.o.pipe.z + 1.2, 0.3)) { b.look.yaw = 0; if (b.t > next) { hand.tap('attack'); next = b.t + 0.4; } } return; }
    const soft = w.mind.open > 0 || w.wrapped > 0 || (w.stage === 1 && w.mind.walking); since = soft ? (since < 0 ? b.t : since) : -1;
    if (soft && b.t - since > o.late) { to(b, f.x, f.z, 1.5); if (d < 2.3 && b.t > next) { hand.tap('attack'); next = b.t + 0.3; } return; }
    if (d < 3) to(b, 2 * p.x - f.x, 2 * p.z - f.z, 0); else if (d > 4.3) to(b, f.x, f.z, 4);
  };
}
export const WHO: Record<'knows' | 'new' | 'clumsy' | 'cuts', Who> = {
  knows: { heeds: 0.95, late: 0.15, knows: 0, pipe: 1 }, new: { heeds: 0.65, late: 0.4, knows: 99, pipe: 6 }, clumsy: { heeds: 0.4, late: 0.6, knows: 99, pipe: 12, shown: 0.55, keeps: 0.5 }, cuts: { heeds: 0, late: 0, knows: 99, pipe: 0, only: true },
};
