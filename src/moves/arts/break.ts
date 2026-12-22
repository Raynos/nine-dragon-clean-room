// The Break (Master Lo, M10): a heavy blow is not talked out of. One light blow on the way up, he takes at a quarter of its
// harm, and goes on, through the guard as well.
import type { Tell } from '../../combat/events';
import type { Vec } from '../../core/hook';
import { mindOf, type Art, type Moves } from '../moves';

export const TAKES = 0.25;
type Taker = { take(tell: Tell, mul: number, d: Vec, knock: number, how: 'flinch'): void };

export class Break implements Art {
  readonly id = 'break'; readonly button = 'heavy';
  private used: object | null = null;
  constructor(private readonly m: Moves) {}
  /** a light one is coming that a heavy blow, begun now, would meet on its way up */
  chance(): boolean { return this.m.ready && this.m.coming((t, left) => !t.attack.heavy && left < 0.7 && t.attack.strike !== 'shot' && t.attack.strike !== 'pull' && this.m.to(t.foe).d < 3.2) !== null; }
  meets(tell: Tell, mul: number, d: Vec, heavy: boolean): boolean {
    const f = this.m.fight.fighter, a = f.act;
    if (heavy || f.safe || !a?.move.heavy || a.kill || a.grab || a.t >= a.move.wind + a.move.active || this.used === a || !this.m.knows.does('break')) return false;
    this.used = a;
    (f as unknown as Taker).take(tell, mul * TAKES, d, 0, 'flinch');
    if (tell.foe.open) mindOf(tell.foe).broken?.();
    this.m.did('break', tell.foe);
    return true;
  }
}
