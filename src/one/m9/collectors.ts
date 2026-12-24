// Lady Sung's collectors, across the last stair (missions/m06-m10.md, M9, 2): two spears and three dash swords. The kinds are as they are everywhere; here is only who
// comes when. Two dash swords and a spear begin; the other two step up when the first is down. Never more than three at once,
// and whoever steps up takes his time: it is a job.
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import { Doorway } from '../m3/where';
import { STREET } from './place';

/** how many at once, and by his tries how strong they are (levels under his own) */
export const MOST = 3, /** s before the next one steps up, and how much more of a blow they stand than their kind elsewhere */ PAUSE = 3, STANDS = 1.6;
export interface Comer { kind: 'dashsword' | 'spear'; at: Vec }
/** They stand before the gate, in its metres, and he comes from the side; a spear walks backwards, so it has the floor behind it */
export const COMERS: readonly Comer[] = [{ kind: 'dashsword', at: { x: -1.3, y: 0, z: 3.5 } }, { kind: 'dashsword', at: { x: -1.3, y: 0, z: 1.1 } }, { kind: 'spear', at: { x: 0.4, y: 0, z: 2.3 } }, { kind: 'dashsword', at: { x: 1, y: 0, z: 3.7 } }, { kind: 'spear', at: { x: 1.2, y: 0, z: 1.3 } }];

export class Collectors {
  readonly foes: Foe[] = []; private woke = false; private wait = PAUSE;
  constructor(private readonly fight: Fight, private readonly o: { level: number; tries?: number; /** where the gate is in the city; left out: at zero */ at?: Doorway }) { for (let i = 0; i < MOST; i++) this.comes(); }
  private comes(): void { const at = this.o.at ?? new Doorway(), c = COMERS[this.foes.length]!, own = OWN[c.kind], f = this.fight.spawn('cleaver_boy', Math.max(5, this.o.level - Math.min(2, this.o.tries ?? 0)), at.to(c.at.x, c.at.y, c.at.z), { facing: at.out - STREET.facing, own: { ...own, hp: own.hp * STANDS } }); this.foes.push(f); if (this.woke) f.wake(); }
  /** the word is said */
  wake(): void { this.woke = true; for (const f of this.foes) f.wake(); }
  get up(): number { return this.foes.filter((f) => f.alive && !f.yielded).length; }
  get left(): number { return COMERS.length - this.foes.length + this.up; }
  tick(dt: number): 'on' | 'won' | 'lost' {
    if (this.fight.fighter.down || !this.fight.fighter.alive) return 'lost'; if (!this.woke) return 'on';
    if (this.foes.length < COMERS.length && this.up < MOST) { if ((this.wait -= dt) <= 0) { this.wait = PAUSE; this.comes(); } } return this.left ? 'on' : 'won';
  }
  stop(): void { for (const f of this.foes) if (!f.gone) this.fight.remove(f); }
}
