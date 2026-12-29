// The contact word appears at the blade. On a repeat the existing hint box
// can light a bound action. Plain advice still waits for three weak cuts.
import type { FightEvent, Tip } from '../combat/events';
import type { WayId } from '../core/sheet';
import type { Foe } from '../foes/foe';

/** cuts in a row until it is said; s it stands; s until the same sentence may come again, and each time twice as long: whoever has read it three times knows it, and it stood a third of Tsang's fight */
export const ROW = 3, STAYS = 7, AGAIN = 20;
export class WeakCuts {
  private weak: { id: string; say: string; way?: WayId } | null = null;
  /** what stands in the box now: what the beat itself has to say goes first */ get now(): { id: string; say: string; way?: WayId } | null { return this.fight.tip ?? this.weak; }
  private of: Foe | null = null; private n = 0; private up = 0; private t = 0; private readonly said = new Map<string, { at: number; n: number }>();
  constructor(private readonly fight: { on(f: (e: FightEvent) => void): void; readonly tip?: Tip | null }) { fight.on((e) => { this.hears(e); }); }
  private hears(e: FightEvent): void {
    if (e.type === 'hero_down' || (e.type === 'kill' && e.foe === this.of) ||
        (this.weak?.way && (e.type === 'parry' || e.type === 'evade') && e.tell.foe === this.of)) {
      this.weak = null; this.n = 0; return;
    }
    if (e.type !== 'hit') return;
    const { hit: { foe, weak } } = e;
    if (this.weak?.way && (weak?.way !== this.weak.way || foe !== this.of)) this.weak = null;
    if (foe !== this.of) { this.of = foe; this.n = 0; }
    if (!weak) { this.n = 0; return; }
    if (++this.n < (weak.way ? 2 : ROW) || this.weak) return;
    this.n = 0;
    const last = this.said.get(weak.line);
    if (last && this.t - last.at < AGAIN * 2 ** (last.n - 1)) return;
    this.said.set(weak.line, { at: this.t, n: (last?.n ?? 0) + 1 });
    this.up = 0;
    this.weak = { id: `weak ${weak.word}`, say: weak.line, ...(weak.way && { way: weak.way }) };
  }
  /** `dt`: s */
  tick(dt: number): void { this.t += dt; if (this.weak && (this.up += dt) > (this.weak.way ? 2.5 : STAYS)) this.weak = null; }
}
