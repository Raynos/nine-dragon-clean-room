// The Drop (Siu, M16): a cut with his whole fall behind it. Out of any fall it is the fight's own (Fighter.startPlunge, which asks
// `may('drop')`); from a run along a wall he lets go of the wall for it.
import { RULES } from '../../combat/data';
import type { FightControls } from '../../combat/fighter';
import { type Art, type Moves, type Press } from '../moves';

type Wall = { leaveWall?(x: number, y: number, z: number): boolean };
export class Drop implements Art {
  readonly id = 'drop'; readonly button = 'attack';
  /** ticks for which the press that let go of the wall is still good */
  private again = 0;
  constructor(private readonly m: Moves) { m.fight.on((e) => { if (e.type === 'drop_strike' && !m.arts.some((a) => a.id === 'stoop' && a.busy)) m.did('drop', null); }); }
  private get high(): boolean { const p = this.m.fight.hero.pos, hit = this.m.fight.phys.cast(p.x, p.y + 0.2, p.z, 0, -1, 0, 60); return !hit || hit.t - 0.2 >= RULES.dropAir; }
  chance(): boolean { const h = this.m.fight.hero; return (h.st === 'wallrun' || (h.st === 'move' && !h.grounded)) && this.high && this.m.fight.fighting; }
  hands(p: Press): void {
    const h = this.m.fight.hero;
    if (h.st === 'wallrun' && this.m.knows.does('drop') && this.high && this.m.pressed(p.c, 'attack') && (h as unknown as Wall).leaveWall?.(h.vel.x * 0.5, 1, h.vel.z * 0.5)) this.again = 6;
    if (this.again <= 0) return;
    this.again--;
    const c = p.c;
    p.c = { move: c.move, isHeld: (a) => c.isHeld(a), heldFor: (a) => (a === 'attack' ? 0 : c.heldFor(a)), consume: (a, b) => { if (a !== 'attack') return c.consume(a, b); this.again = 0; return true; } } satisfies FightControls;
  }
}
