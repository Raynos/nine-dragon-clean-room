// The Break (Master Lo, M10): a heavy blow is not talked out of. One light blow on the way up, he takes at a quarter of its
// harm, and goes on, through the guard as well.
import type { Tell } from '../../combat/events';
import type { Vec } from '../../core/hook';
import { mindOf, type Art, type Moves, type Press } from '../moves';
import { THUMB, without } from './wrap';

export const TAKES = 0.25;
type Taker = { take(tell: Tell, mul: number, d: Vec, knock: number, how: 'flinch'): void };

export class Break implements Art {
  readonly id = 'break'; readonly button = 'heavy';
  private used: object | null = null;
  constructor(private readonly m: Moves) {}
  /** a light one is coming that a heavy blow, begun now, would meet on its way up */
  chance(): boolean { return this.m.ready && this.m.coming((t, left) => !t.attack.heavy && left < 0.7 && t.attack.strike !== 'shot' && t.attack.strike !== 'pull' && this.m.to(t.foe).d < 3.2) !== null; }
  /** On glass one button is both: its press began a light cut, and the heavy one came after that, too late for any of her blows. While there is one to go through, a thumb that stays down is the
   *  heavy blow from the start, and one that lets go at once is the light cut */
  private spent = false;
  hands(p: Press): void {
    const { c } = p, { fight } = this.m; if (!c.isHeld('attack')) { this.spent = this.waits = false; return; } if (this.spent) { p.c = without(c); return; }
    if (!fight.thumb || !this.m.knows.does('break') || !(this.waits || this.chance())) { this.waits = false; return; }
    if (c.heldFor('attack') < THUMB) { this.waits = true; p.c = without(c); return; }
    const was = this.waits; this.waits = false; if (!was || !c.consume('attack', 1)) return;
    this.spent = true; let once = true; const bare = without(c); /* (his other thumb steps back from her meanwhile: the blow went that way too, off into the air) */ p.c = { ...bare, move: { x: 0, y: 0 }, consume: (a, b) => (a === 'heavy' && once ? !(once = false) : bare.consume(a, b)) };
  }
  /** his thumb is down, and it is not said yet which of the two he means */ private waits = false;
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
