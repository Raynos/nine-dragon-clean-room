// The guards of the fourth mission: who has come, who is still up, and nobody who has lost his way keeps the mission waiting.
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import type { Nav } from '../../foes/nav';
import { dressed } from '../../foes/m1';
import type { GangRole } from '../../hero/gang';
import { Doorway } from '../m3/where';

/** s without a blow given or taken, and m from him, after which one of them is no longer waited for. Whoever stands where the others' ways don't lead can only be come to: one looks for the way up to him, so he waits longer */
export const LOST = { secs: 30, far: 9, up: 150 } as const;
export class Party {
  private readonly deaf: () => void;
  readonly men: Foe[] = []; private readonly apart = new Set<Foe>(); private still = 0; private live = true;
  /** `door`: whose metres the places are in that they come to. The fight itself is the city's */
  constructor(readonly game: Game, private readonly door = new Doorway(), /** the ground's own ways, where the city knows none: whoever has no floor under him counts as lost there, and goes */ private readonly nav?: Nav) { this.deaf = game.fight.on((e) => { if (this.live && (e.type === 'hit' || e.type === 'hurt' || e.type === 'parry' || e.type === 'evade')) this.still = 0; }); }
  comes(kind: string, at: Vec, facing: number, role?: GangRole, /** whoever stands where the others' ways don't lead */ own?: Nav): Foe { const { game, door } = this, f = send(game.fight, kind, game.fight.fighter.level, door.to(at.x, at.y, at.z), { facing: facing + door.out, committed: true, ...(own ?? this.nav ? { nav: own ?? this.nav } : {}) }); f.falls = 'his'; if (role) dressed(game, f, role); f.wake(); this.men.push(f); if (own) this.apart.add(f); return f; }
  static out(f: Foe): boolean { return !f.alive || f.gone || f.yielded; }
  get up(): Foe[] { return this.men.filter((f) => !Party.out(f)); }
  tick(dt: number): void {
    const { game } = this, h = game.fight.hero.pos; if ((this.still += dt) < LOST.secs) return;
    const lost = this.up.filter((f) => this.apart.has(f) ? this.still > LOST.up : Math.hypot(f.pos.x - h.x, (f.pos.y - h.y) * 3, f.pos.z - h.z) > LOST.far || this.still > LOST.secs * 2); for (const f of lost) game.fight.remove(f); if (lost.length) this.still = 0;
  }
  /** whoever is still here goes; those who lie there are the fight's own to take away */
  clear(): void { this.live = false; this.deaf(); for (const f of this.men) if (!f.gone && !Party.out(f)) this.game.fight.remove(f); }
}
