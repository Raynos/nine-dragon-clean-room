// The blow that a lesson opened. It lands harder than any other: both stand still for it a little longer, it is heard lower
// (`heavier`, below), and whoever took it is thrown off what he was doing. Nobody is moved by it: Zhen does not step back.
import type { Fight } from '../combat/fight';
import type { PlayOpts, SfxId } from '../audio/types';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import type { Moves } from './moves';

export const WEIGHT = { /** a blow that comes so soon after the lesson is the lesson's (s) */ within: 1.6, /** ticks that both stand still */ hold: 11, /** and how long he is off his balance after it (s) */ reel: 0.75 } as const;

export class Weight {
  private won: { id: string; foe: Foe | null; until: number } | null = null;
  /** the last clean blow: a fall strikes before it is known for a lesson */
  private hit: { foe: Foe; at: number } | null = null;
  private off: Foe | null = null;
  private readonly landed = new Set<string>();
  constructor(private readonly m: Moves, private readonly fight: Fight) {
    m.on((e) => {
      if (e.type !== 'did') return;
      this.won = { id: e.id, foe: e.foe, until: fight.time + WEIGHT.within };
      if (this.hit && fight.time - this.hit.at < M.tick / 2) this.lands(this.hit.foe);
    });
    fight.on((e) => {
      if (e.type !== 'hit' || e.hit.blocked || e.hit.amount <= 0) return;
      this.hit = { foe: e.hit.foe, at: fight.time };
      this.lands(e.hit.foe);
    });
  }
  private lands(foe: Foe): void {
    const w = this.won;
    if (!w || (w.foe && w.foe !== foe) || this.fight.time > w.until) return;
    this.won = null;
    this.fight.freeze(WEIGHT.hold, foe);
    this.off = foe; // (when the blow has been dealt with: he is still in the middle of taking it)
    const first = !this.landed.has(w.id);
    this.landed.add(w.id);
    this.m.emit({ type: 'lands', id: w.id, foe, first });
  }
  /** once a tick, after the fighter's own */
  after(): void { const f = this.off; this.off = null; if (f?.open && f.st !== 'broken' && f.st !== 'air') f.reel(WEIGHT.reel, false); }
}

export interface Speaker { play(id: SfxId, opts?: PlayOpts): void }
/** What is heard of the lessons, over the fight's own sounds (audio/fight-cues.ts). Call once for a fight. */
export function heavier(m: Moves, out: Speaker): void {
  m.on((e) => {
    if (e.type === 'full') out.play('parry', { pitch: 1.8, volume: 0.5 }); // (his own steel, high and alone: a hold is all there)
    if (e.type !== 'lands') return;
    const pos = { ...e.foe.chest };
    out.play('jian_heavy', { pos, pitch: 0.62, volume: 1.4 }); out.play('boss_slam', { pos, pitch: 0.8, volume: 0.7 });
    if (e.first) out.play('gong', { volume: 0.8, delay: 0.12 });
  });
}
