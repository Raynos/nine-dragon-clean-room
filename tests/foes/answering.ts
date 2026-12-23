// Gives the right answer to every blow that says what to do against it, at any moment between the light of the sign and a third of a second later, and keeps
// the book of what hurt him all the same. For right-answers.test.ts and right-answers-later.test.ts.
import { expect } from 'vitest';
import type { Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { Act } from '../../src/foes/mind';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';

/** the sign lights so long before the blow (mmo/hud/target.ts); and so long after the light he presses (s), by turns, every second time out of a cut */
export const LIGHT = 0.42, AFTER = [0, 0.1, 0.22, 0.35] as const;
interface One { act: Act; n: number; at: number; cuts: boolean; done: boolean; hurt: boolean; since: number; log: string }
/** Gives the right answer to each blow, and keeps the book */
export class Answers {
  private readonly count = new Map<string, number>(); readonly wrong: string[] = []; one: One | null = null;
  constructor(private readonly fight: Fight, private readonly foe: () => Foe, private readonly hand: Hand) { fight.on((e) => { if (this.one && ((e.type === 'hurt' && e.tell === this.one.act.tell) || e.type === 'scathed')) this.one.hurt = true; }); }
  get counts(): string { return [...this.count].map(([id, n]) => `${id} ${n}`).join(', '); }
  times(id: string): number { return this.count.get(id) ?? 0; }
  /** true: his hands are full with it */
  tick(): boolean {
    const { fight, hand } = this, foe = this.foe(), a = foe.act, h = fight.hero;
    // (several strokes may be one blow: Lady Sung's)
    const due = !!a && (!a.tell.struck || a.tell.strikeAt > fight.time);
    if (this.one && (a !== this.one.act || !due) && (this.one.since += M.tick) > 0.25) {
      const { one } = this; this.one = null; hand.release('parry'); if (one.act.tell.struck) { this.count.set(one.act.a.id, one.n); if (one.hurt) this.wrong.push(one.log); }
    }
    if (a && !this.one && due && a.a.does && !a.a.feint) { const n = this.times(a.a.id) + 1, first = a.tell.strikeAt - fight.time; this.one = { act: a, n, /* (a stroke that comes sooner after its sign than that leaves him less) */ at: Math.max(0.1, Math.min(first, LIGHT) - AFTER[(n - 1) % 4]!), cuts: (n - 1) % 8 > 3, done: false, hurt: false, since: 0, log: '' }; }
    const { one } = this; if (!one) return false; if (one.done) return true;
    const left = one.act.tell.strikeAt - fight.time, does = one.act.a.does!;
    if (one.cuts && left <= one.at + 0.12) { one.cuts = false; hand.tap('attack'); }
    if (left > one.at) return left < LIGHT + 0.15;
    one.done = true; const out = Math.hypot(foe.pos.x - h.pos.x, foe.pos.z - h.pos.z);
    one.log = `${one.act.a.id}: ${does} ${left.toFixed(2)} s before it, ${out.toFixed(1)} m from him${fight.fighter.act ? ', out of a cut' : ''}`;
    if (does === 'hold') hand.press('parry'); else if (does !== 'clear') hand.tap(does); return true;
  }
}
export interface Stage { fight: Fight; foe(): Foe; hand: Hand; look: { yaw: number; pitch: number }; tick(): void; far: readonly number[]; /** something else to do first */ busy?(t: number): boolean }
export function plays(s: Stage, secs: number, ids: readonly string[], least = 4): Answers {
  const { fight, hand, look } = s, { hero, fighter } = fight, by = new Answers(fight, s.foe, hand);
  for (let t = 0; t < secs && ids.some((id) => by.times(id) < 8); t += M.tick) {
    hand.now += M.tick; const f = s.foe(), dx = f.pos.x - hero.pos.x, dz = f.pos.z - hero.pos.z, d = Math.hypot(dx, dz); look.yaw = Math.atan2(-dx, -dz); hand.move.x = hand.move.y = 0; fighter.hp = fighter.maxHp;
    if (!by.tick() && !s.busy?.(t)) { const to = s.far[Math.floor(t / 9) % s.far.length]!; if (d > to + 0.3) hand.move.y = 0.9; else if (d < to - 0.4) hand.move.y = -0.6; }
    s.tick();
  }
  if (process.env.LOUD) console.info(by.counts);
  expect(by.wrong).toEqual([]); for (const id of ids) expect(by.times(id), id).toBeGreaterThanOrEqual(least); return by;
}
