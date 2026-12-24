// Somebody who fights Doctor Lin with the keys: for her own test (m14-lin.test.ts) and for the run through the whole mission (m14-through.test.ts). No test is in here.
import type { Hand } from '../../src/combat/bot';
import type { Fight as Real } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import type { Rng } from '../../src/core/rng';
import { over, type LinFight } from '../../src/one/m14/lin';

/** what he sees and holds: the fight, her, his own hands and where he looks */
export interface Plays { rng: Rng; w: LinFight; hand: Hand; hero: { pos: Vec }; look: { yaw: number; pitch: number }; fight: Real; readonly t: number }
/** the stick, that way in the world */
export function world(b: Plays, x: number, z: number): void { const l = Math.hypot(x, z) || 1, c = Math.cos(b.look.yaw), s = Math.sin(b.look.yaw); b.hand.move.x = (c * x - s * z) / l; b.hand.move.y = (-s * x - c * z) / l; }
/** round the table to where she is, and near enough */
function up(b: Plays, near: number): void {
  const p = b.hero.pos, f = b.w.foe.pos, { table: t } = b.w.o, d = Math.hypot(f.x - p.x, f.z - p.z), q = { x: p.x - t.x, z: p.z - t.z }; if (d < near && !over(t, p, f)) return;
  if (!over(t, p, f, 0.35)) { world(b, f.x - p.x, f.z - p.z); return; } const r = Math.hypot(q.x / 1.9, q.z / 1.3), turn = Math.sign(q.x * (f.z - t.z) - q.z * (f.x - t.x)) || 1; world(b, -q.z * turn + (r < 1 ? q.x : 0), q.x * turn + (r < 1 ? q.z : 0));
}
export interface Who { /** of her cuts he sees coming so many */ heeds: number; /** s until he uses an opening */ late: number; /** blows on the dead side until he turns it away; 99: never */ learns: number; /** he catches the sword */ catches: number; only?: boolean }
export function player(b: Plays, o: Who) {
  const { rng, w, hand, hero } = b, seen = new Map<object, { does: 'ward' | 'dodge' | 'miss'; at: number }>(); let next = 0, soft = -1, turned = 0, falls = -1;
  return () => {
    const p = hero.pos, f = w.foe.pos, act = w.foe.act; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0;
    if (o.only) { up(b, 1.9); if (b.t > next) { hand.tap('attack'); next = b.t + 0.25; } return; }
    if (w.less.falling !== null) { if (falls < 0) falls = b.t + (rng.next() < o.catches ? rng.range(0.2, 0.5) : 9); if (b.t > falls) hand.tap('attack'); return; }
    if (w.less.lies) { world(b, w.less.lies.x - p.x, w.less.lies.z - p.z); return; }
    if (act && !act.tell.struck) {
      let q = seen.get(act); if (!q) { seen.set(act, (q = { does: rng.next() > o.heeds ? 'miss' : rng.next() < 0.75 ? 'ward' : 'dodge', at: rng.range(0.08, 0.2) })); if (w.less.open) turned++; }
      const left = act.tell.strikeAt - b.fight.time, { open } = w.less;
      if (q.does !== 'miss' && left < 0.45 && q.does === 'ward' && open && turned > o.learns) { const a = Math.atan2(f.x - p.x, f.z - p.z) + (open === 'left' ? 0.5 : -0.5); world(b, Math.sin(a), Math.cos(a)); }
      if (q.does !== 'miss' && left < q.at) { if (q.does === 'dodge') hand.move.x = 1; hand.tap(q.does === 'ward' ? 'parry' : 'dodge'); q.does = 'miss'; } return;
    }
    soft = w.mind.open > 0 ? (soft < 0 ? b.t : soft) : -1;
    if (soft >= 0 && b.t - soft > o.late) { up(b, 1.8); if (Math.hypot(f.x - p.x, f.z - p.z) < 2.6 && !over(w.o.table, p, f) && b.t > next) { hand.tap('attack'); next = b.t + 0.3; } }
  };
}
export const WHO: Record<'knows' | 'new' | 'clumsy' | 'square' | 'cuts', Who> = {
  knows: { heeds: 0.95, late: 0.12, learns: 0, catches: 1 }, new: { heeds: 0.68, late: 0.3, learns: 3, catches: 0.6 }, clumsy: { heeds: 0.5, late: 0.4, learns: 5, catches: 0.3 },
  /** wards everything, and never turns */ square: { heeds: 0.9, late: 0.2, learns: 99, catches: 1 }, cuts: { heeds: 0, late: 0, learns: 99, catches: 0, only: true },
};
