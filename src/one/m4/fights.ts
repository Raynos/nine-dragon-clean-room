// The guards of the fourth mission: who has come, who is still up, and nobody who has lost his way keeps the mission waiting.
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import { dressed } from '../../foes/m1';
import type { GangRole } from '../../hero/gang';

/** s without a blow given or taken, and m from him, after which one of them is no longer waited for */
export const LOST = { secs: 30, far: 9 } as const;
export class Party {
  readonly men: Foe[] = []; private still = 0; private live = true;
  constructor(readonly game: Game) { game.fight.on((e) => { if (this.live && (e.type === 'hit' || e.type === 'hurt' || e.type === 'parry' || e.type === 'evade')) this.still = 0; }); }
  comes(kind: string, at: Vec, facing: number, role?: GangRole): Foe { const { game } = this, f = send(game.fight, kind, game.fight.fighter.level, at, { facing, committed: true }); f.falls = 'his'; if (role) dressed(game, f, role); f.wake(); this.men.push(f); return f; }
  static out(f: Foe): boolean { return !f.alive || f.gone || f.yielded; }
  get up(): Foe[] { return this.men.filter((f) => !Party.out(f)); }
  tick(dt: number): void {
    const { game } = this, h = game.hero.pos; if ((this.still += dt) < LOST.secs) return;
    const lost = this.up.filter((f) => Math.hypot(f.pos.x - h.x, (f.pos.y - h.y) * 3, f.pos.z - h.z) > LOST.far || this.still > LOST.secs * 2); for (const f of lost) game.fight.remove(f); if (lost.length) this.still = 0;
  }
  /** whoever is still here goes; those who lie there are the fight's own to take away */
  clear(): void { this.live = false; for (const f of this.men) if (!f.gone && !Party.out(f)) this.game.fight.remove(f); }
}
