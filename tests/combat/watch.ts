// What every fight in the tests is watched for: how many attack at once, who sticks or strays, and whether each
// hit was told in time and landed inside what was drawn.
import { expect } from 'vitest';
import type { Tell } from '../../src/combat/events';
import type { Vec } from '../../src/core/hook';
import { angDiff } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import type { Ring } from './ring';

export const share = (r: Ring) => r.fighter.hp / r.fighter.maxHp;

/** what must hold on every tick of every fight, whoever is winning */
export class Watch {
  most = 0; ticks = 0; busy = 0; off: string[] = []; stuck: string[] = [];
  private off_ = new Map<Foe, number>();
  constructor(private r: Ring) {}
  tick(): void {
    const { fight } = this.r;
    this.ticks++;
    // counted from what is really going on, not from the director's own books
    const at = new Set(fight.foes.filter((f) => f.alive && f.act && !f.act.over).map((f) => f));
    for (const s of fight.shots.live) if (s.by !== 'hero') at.add(s.by);
    this.most = Math.max(this.most, at.size);
    if (at.size) this.busy++;
    for (const f of fight.foes) {
      if (!f.alive) continue;
      if (f.stuck > 3) this.stuck.push(`${f.kind.id} ${f.st}`);
      // standing somewhere no way leads
      const lost = f.grounded && !fight.nav.nearest(f.pos, 1);
      const t = lost ? (this.off_.get(f) ?? 0) + M.tick : 0;
      this.off_.set(f, t);
      if (t > 1) this.off.push(`${f.kind.id} ${f.st} at ${f.pos.x.toFixed(1)},${f.pos.y.toFixed(1)},${f.pos.z.toFixed(1)}`);
    }
  }
}

/** For each hurt, how far outside the last drawn warning the hero's body was, in metres: 0 is inside it. The shapes
 *  are the ones combat/view.ts draws, as they stood on the tick before the blow. */
export class Drawn {
  out: { what: string; by: number }[] = [];
  private seen = new Map<Tell, { at: Vec; yaw: number; spot: Vec | null; to: Vec | null }>();
  constructor(private r: Ring) { r.fight.on((e) => { if (e.type === 'hurt') this.judge(e.tell); }); }
  tick(): void {
    for (const f of this.r.fight.foes) {
      const t = f.act?.tell;
      if (t && (!t.struck || t.attack.strike === 'dash')) this.seen.set(t, { at: { ...t.at }, yaw: t.yaw, spot: t.spot && { ...t.spot }, to: t.to && { ...t.to } });
    }
  }
  private judge(t: Tell): void {
    const a = t.attack, s = this.seen.get(t), h = this.r.hero.pos, what = `${t.foe.kind.id} ${a.id}`;
    if (!s) { this.out.push({ what, by: Infinity }); return; }
    const c = s.spot ?? s.at, dx = h.x - c.x, dz = h.z - c.z, d = Math.hypot(dx, dz);
    let by: number;
    if (a.strike === 'leap') by = d - a.reach;
    else if (s.to) {
      // to the drawn line, turned by as much as a burst sweeps to either side
      const lx = s.to.x - s.at.x, lz = s.to.z - s.at.z, l = Math.hypot(lx, lz) || 1;
      const x = h.x - s.at.x, z = h.z - s.at.z, along = Math.max(0, Math.min(l, (x * lx + z * lz) / l));
      const off = Math.hypot(x - (lx / l) * along, z - (lz / l) * along);
      by = off - a.reach - along * Math.tan((((a.sweep ?? 0) / 2) * Math.PI) / 180);
    } else {
      const half = (((a.arc ?? 360) / 2) * Math.PI) / 180, turn = Math.abs(angDiff(s.yaw, Math.atan2(dx, dz)));
      by = Math.max(d - a.reach - (a.lunge ?? 0), turn > half && d > 0.5 ? d * Math.sin(Math.min(Math.PI / 2, turn - half)) : 0);
    }
    this.out.push({ what, by: Math.max(0, by - M.bodyRadius) });
  }
}

/** every hurt has a telegraph that stood long enough */
export function told(r: Ring): { hurts: number; least: number } {
  const tells = new Map(r.of('tell').map((e) => [e.tell.id, e.t]));
  let least = Infinity;
  const hurts = r.of('hurt');
  for (const h of hurts) {
    const a = h.tell.attack, shown = tells.get(h.tell.id);
    expect(shown, `${h.tell.foe.kind.id} ${a.id} was never told`).toBeDefined();
    const warn = h.t - shown!;
    expect(warn, `${h.tell.foe.kind.id} ${a.id}`).toBeGreaterThanOrEqual((a.strike === 'leap' ? 0.7 : 0.5) - 1e-6);
    least = Math.min(least, warn);
  }
  return { hurts: hurts.length, least };
}

/** the worst of each blow, and none of them outside by more than one tick of sprinting */
export function inside(out: Drawn['out']): void {
  const worst = new Map<string, number>(), n = new Map<string, number>();
  for (const o of out) { worst.set(o.what, Math.max(worst.get(o.what) ?? 0, o.by)); n.set(o.what, (n.get(o.what) ?? 0) + 1); }
  console.info('outside the drawn shape, worst in metres:', [...worst].map(([k, v]) => `${k} ${v.toFixed(2)} (${n.get(k)})`).join(', '));
  for (const [k, v] of worst) expect(v, k).toBeLessThanOrEqual(0.15);
}
