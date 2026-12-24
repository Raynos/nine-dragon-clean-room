// The exchange in the brick doorway (M6): "Two short cuts and the long thrust, twice over, and he may not leave the step."
// She has come to move him out of the way, not to hurt him, and she does not hurry: about forty seconds, which cost him what
// Kang's clicks say afterwards. She strikes when the script says, never sooner; nothing he does to her ends it; and its clock
// runs only while he stands there and she is on her feet, so there is nothing to skip. P5 builds her real fight: from it this
// needs the three blows and her guard, and she has both already (src/moves/zhen.ts).
import type { Fight } from '../combat/fight';
import type { Foe } from '../foes/foe';
import type { Nav } from '../foes/nav';
import type { Grip, OwnKind } from '../foes/mind';
import { Zhen, zhen, type Cut } from '../moves/zhen';
import { M } from '../metrics';

/** when each blow is asked for (s), and for the rest she stands off, so far away (m) */
export const EXCHANGE = {
  blows: [[5, 'cut'], [7.4, 'cut'], [10, 'long'], [24, 'cut'], [26, 'cut'], [28.6, 'long']] as readonly (readonly [number, Cut])[],
  lasts: 40, off: 4.2, near: { cut: 2.35, long: 3.7 } as Partial<Record<Cut, number>>,
} as const;

export class Exchange extends Zhen {
  /** how long it has gone on, and how many blows she has struck */
  t = 0; n = 0;
  constructor(private readonly she: Foe, private readonly body: Grip, private readonly may: () => boolean) { super(she, body, ['cut', 'long']); }
  get over(): boolean { return this.t >= EXCHANGE.lasts && this.n >= EXCHANGE.blows.length; }
  /** again, from the first cut */
  again(): void { this.t = 0; this.n = 0; }
  override tick(): void {
    super.tick();
    const next = EXCHANGE.blows[this.n];
    // (it waits for a blow that is late, so that there are always six)
    if (this.may() && !this.she.act && (!next || this.t < next[0] + 0.2)) this.t += M.tick;
    else if (this.may() && this.she.act) this.t += M.tick;
  }
  override fight(): boolean {
    const { she: f, body: b } = this, h = f.fight.hero.pos, x = h.x - f.pos.x, z = h.z - f.pos.z, d = Math.hypot(x, z) || 1, next = EXCHANGE.blows[this.n];
    b.face(h, this.guard.rate);
    if (!next || this.t < next[0] - 1.1 || !this.may()) {
      // off again, one slow step after another, and round to his other side
      if (d < EXCHANGE.off - 0.25) b.step(-x / d, -z / d, 1.3); else if (d > EXCHANGE.off + 0.4) b.step(x / d, z / d, 1.6);
      return true;
    }
    const near = EXCHANGE.near[next[1]] ?? 2.4;
    if (d > near) b.step(x / d, z / d, 2.6); else if (d < near - 0.5) b.step(-x / d, -z / d, 1.4);
    if (this.t >= next[0] && this.guard.ready && d < near + 0.35) b.ask(next[1]);
    return true;
  }
  override strike(act: Parameters<Zhen['strike']>[0]): boolean {
    if (act.t <= 0) this.n++;
    return super.strike(act);
  }
  /** he may cut her when he has stopped the long one; she goes on, and it is not health that comes off her */
  override blow(b: Parameters<Zhen['blow']>[0]) { const r = super.blow(b); return { ...r, amount: 0, poise: 0 }; }
  last(): boolean { return true; }
}
/** her, for the length of it. `may`: is he on his step, and nobody in a scene? */
export function comes(fight: Fight, level: number, at: Foe['pos'], facing: number, may: () => boolean, nav?: Nav): { foe: Foe; mind: Exchange } {
  let mind!: Exchange;
  const own: OwnKind = { ...zhen(['cut', 'long']), mind: (f, b) => (mind = new Exchange(f, b, may)) }, foe = fight.spawn('cleaver_boy', level, at, { own, facing, committed: true, ...(nav && { nav }) });
  foe.wake();
  return { foe, mind };
}
