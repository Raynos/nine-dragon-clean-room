// The hall on top and its master: the Governor, who rules what runs in the tower, with a hook on a chain in either hand. The less is left of him, the faster the two belts of his hall run, and twice he
// whistles for two of his men, who give up when he falls. As long as he stands, the gate to the last stair is shut.
import type { Extra, Game } from '../../../pages/one/types';
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN, send } from '../../foes/kinds';
import { FLOORS, x, z } from './where';

export const CHIEF = 'last-roof.governor'; const Y = FLOORS[8], SEAT = { a: 13.5, c: 9.25 } as const;
export const GOVERNOR: DenFoe = { kind: 'cleaver_boy', at: { x: x(SEAT.a), y: Y + .05, z: z(SEAT.c) }, facing: -Math.PI / 2, own: { ...OWN.winchman!, name: 'The Governor', zh: '調速師', hp: 11.5, dmg: 1.25, levels: [20, 20] } };
/** m/s of the belts with all his health, and with none; and what is left of it when he whistles */
const PACE = [1.2, 4.2] as const, CALLS = [.66, .33] as const, /** s in his hall with nobody there: he was beaten before */ EMPTY = 5;
/** the men come from the stair and from the far corner */ const COMES = [[7.5, 15.4], [20.5, 3.4]] as const;

export class Hall implements Pick<Extra, 'stop'> {
  open = false; pace: number = PACE[0]; private seen: Foe | null = null; private alone = 0; private called = 0; private readonly men: Foe[] = [];
  constructor(private readonly game: Game) {}
  /** he is in the hall itself */ get inside(): boolean { const { pos } = this.game.hero; return pos.y > Y - .5 && pos.y < FLOORS[9] - 1 && pos.x > x(0) && pos.x < x(27.1) && pos.z > z(0) && pos.z < z(18.5); }
  tick(dt: number): void {
    const { fight } = this.game, it = fight.foes.find((f) => f.den === CHIEF && f.alive) ?? null;
    if (it) { this.seen = it; this.alone = 0; this.open = false; const left = it.hp / it.maxHp; this.pace = PACE[0] + (PACE[1] - PACE[0]) * (1 - left);
      if (left > .97) { /* (he lost, and comes again: whoever was whistled for is not there twice) */ if (this.called) this.clears(); this.called = 0; } else if (this.called < CALLS.length && left < CALLS[this.called]! && this.inside) { this.called++; this.game.sound('whistle', it.pos); for (const [a, c] of COMES) { const f = send(fight, 'shield', it.level, { x: x(a), y: Y + .05, z: z(c) }); f.awake = true; this.men.push(f); } }
    } else if (this.seen && !this.seen.alive) { /* (or they are after him for good, and he can't open the chest on the roof) */ if (!this.open) for (const f of this.men) if (f.alive && !f.yielded) f.yieldFight(); this.open = true; this.pace = Math.max(0, this.pace - dt * 1.5); } else if (this.inside && (this.alone += dt) > EMPTY) { this.open = true; this.pace = 0; }
  }
  private clears(): void { for (const f of this.men.splice(0)) if (f.alive) this.game.fight.remove?.(f); }
  stop(): void { this.clears(); }
}
