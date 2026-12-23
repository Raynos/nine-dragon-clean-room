// The ground a fight is on, as foes use it: ledges to shoot from, ways out, lamps. And what they know of each other: who is
// a pack, whose turn it is. Kept beside the fight, not in it, so nothing that has no use for it needs to know.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { Foe } from './foe';

/** somewhere to stand over the street; `foot`: the ground (or air) straight below its edge, where somebody goes up or comes down */
export interface Perch { at: Vec; foot: Vec }
export interface Lamp { at: Vec; /** its light reaches so far (m) */ r: number; lit: boolean }

/** seconds to light a lamp again; how late a warning shows in the dark */
const RELIGHT = 5, LATE = 0.6;

export class Field {
  perches: Perch[] = [];
  /** where a man who has had enough leaves, and where help comes in */
  exits: Vec[] = [];
  lamps: Lamp[] = [];
  /** 0..1, how far each dead lamp is on its way back: somebody stands under it and nobody strikes at him */
  private readonly mending = new Map<Lamp, number>();
  private tended = 0;
  /** Call it once a tick, more often does no harm. A lamp that was put out is lit again by whoever stands under it, unstruck, for five seconds. */
  tend(): void {
    const { fight } = this, dt = Math.min(0.1, fight.time - this.tended), h = fight.heroGround;
    this.tended = fight.time;
    if (dt <= 0) return;
    const busy = fight.foes.some((f) => f.act && !f.act.tell.done && Math.hypot(f.pos.x - h.x, f.pos.z - h.z) < 6) || fight.time - this.hurtAt < 1;
    for (const l of this.lamps) {
      if (l.lit) { this.mending.delete(l); continue; }
      const near = Math.hypot(l.at.x - h.x, l.at.z - h.z) < 1.8 && Math.abs(l.at.y - h.y) < 6, k = near ? (this.mending.get(l) ?? 0) + (busy ? 0 : dt / RELIGHT) : 0;
      this.mending.set(l, k);
      if (k >= 1) { l.lit = true; this.mending.delete(l); }
    }
  }
  mended(l: Lamp): number { return this.mending.get(l) ?? 0; }
  /** In the dark a warning is seen only when the blow is close: so long before it lands (s), never less than the fight's own least. In the light, all of it. */
  seenFor(at: Vec): number { return this.dark(at) ? LATE : Infinity; }
  /** who sits on which perch */
  private readonly held = new Map<Perch, Foe>();
  private hurtAt = -9;
  constructor(readonly fight: Fight) { fight.on((e) => { if (e.type === 'hurt') this.hurtAt = fight.time; }); }

  /** no lamp reaches here, and there were lamps: the dark somebody made */
  dark(p: Vec): boolean {
    return this.lamps.length > 0 && !this.lamps.some((l) => l.lit && Math.hypot(l.at.x - p.x, l.at.z - p.z) < l.r && Math.abs(l.at.y - p.y) < 8);
  }
  holder(p: Perch): Foe | null {
    const f = this.held.get(p);
    return f && f.alive && !f.gone && !f.yielded ? f : null;
  }
  take(p: Perch, f: Foe): void { this.leave(f); this.held.set(p, f); }
  leave(f: Foe): void { for (const [p, g] of this.held) if (g === f) this.held.delete(p); }
  perchOf(f: Foe): Perch | null { for (const [p, g] of this.held) if (g === f) return p; return null; }
  /** the free perch that scores best; `score` null: not that one */
  pick(f: Foe, score: (p: Perch) => number | null): Perch | null {
    let best: Perch | null = null, bs = -Infinity;
    for (const p of this.perches) {
      const by = this.holder(p);
      if (by && by !== f) continue;
      const s = score(p);
      if (s !== null && s > bs) { bs = s; best = p; }
    }
    return best;
  }
  /** the way out furthest from the hero, of those a man can walk to */
  exit(f: Foe): Vec | null {
    const h = this.fight.hero.pos;
    return [...this.exits].filter((e) => f.nav.lineClear(f.pos, e) || f.nav.path(f.pos, e)).sort((a, b) => flat(b, h) - flat(b, f.pos) * 0.5 - (flat(a, h) - flat(a, f.pos) * 0.5))[0] ?? null;
  }
}

const fields = new WeakMap<Fight, Field>();
export function fieldOf(fight: Fight): Field {
  let f = fields.get(fight);
  if (!f) fields.set(fight, f = new Field(fight));
  return f;
}

export const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** unit and level, from one to the other, and how far */
export function way(a: Vec, b: Vec): { x: number; z: number; d: number } {
  const x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z) || 1e-6;
  return { x: x / d, z: z / d, d };
}
/** those who fight beside it: of its own camp, or near it where there are no camps */
export function pack(f: Foe, id?: string): Foe[] {
  return f.fight.foes.filter((o) => o !== f && o.alive && o.awake && !o.yielded && !o.gone && (id === undefined || o.kind.id === id) && (f.den ? o.den === f.den : flat(o.pos, f.pos) < 30));
}
/** From this level on a gang works together: one more thing to think about in a fight, and neither a blow more at once nor a shorter warning */
export const TOGETHER = 14;
/** the hero's blade is on its way now, or he is caught after a swing */
export const swinging = (f: Foe): boolean => { const a = f.fight.fighter.act; return !!a && a.t < a.move.wind + a.move.active; };
/** is that friend between it and where it means to shoot? */
export function blocked(f: Foe, to: Vec, wide = 0.7): Foe | null {
  const w = way(f.pos, to);
  for (const o of f.fight.foes) {
    if (o === f || !o.alive || o.yielded || Math.abs(o.pos.y - f.pos.y) > 1.6) continue;
    const x = o.pos.x - f.pos.x, z = o.pos.z - f.pos.z, s = x * w.x + z * w.z;
    if (s > 0.3 && s < w.d - 0.3 && Math.abs(x * w.z - z * w.x) < wide) return o;
  }
  return null;
}
export const isKind = (f: Foe, id: string): boolean => (f.kind.id as string) === id;
