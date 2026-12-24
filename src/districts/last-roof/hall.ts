// The hall on top and its master: the Governor, a loading machine that nobody steers any more. The less is left of it, the faster the two belts of its hall run, and twice it whistles for two of the
// men who feed it. As long as it stands, the gate to the last stair is shut.
import type { Extra, Game } from '../../../pages/one/types';
import type { DenFoe } from '../../foes/dens';
import type { Foe } from '../../foes/foe';
import { OWN, send } from '../../foes/kinds';
import { FLOORS, x, z } from './where';

export const CHIEF = 'last-roof.governor'; const Y = FLOORS[8], SEAT = { a: 13.5, c: 9.25 } as const;
export const GOVERNOR: DenFoe = { kind: 'cleaver_boy', at: { x: x(SEAT.a), y: Y + .05, z: z(SEAT.c) }, facing: -Math.PI / 2, own: { ...OWN.loader!, elite: true, name: 'The Governor', zh: '調速機', hp: OWN.loader!.hp * 1.9, dmg: 1.25, speed: 2.7, levels: [20, 20],
  asks: 'Its front is plate, its engine is at the back. The belts run faster the less is left of it: let them carry you round behind it.' } };
/** m/s of the belts with all its health, and with none; and what is left of it when it whistles */
const PACE = [1.2, 4.2] as const, CALLS = [.66, .33] as const, /** s in its hall with nobody there: it was beaten before */ EMPTY = 5;
/** the men come from the stair and from the far corner */ const COMES = [[7.5, 15.4], [20.5, 3.4]] as const;

export class Hall implements Pick<Extra, 'stop'> {
  open = false; pace: number = PACE[0]; private seen: Foe | null = null; private alone = 0; private called = 0; private readonly men: Foe[] = [];
  constructor(private readonly game: Game) {}
  /** he is in the hall itself */ get inside(): boolean { const { pos } = this.game.hero; return pos.y > Y - .5 && pos.y < FLOORS[9] - 1 && pos.x > x(0) && pos.x < x(27.1) && pos.z > z(0) && pos.z < z(18.5); }
  tick(dt: number): void {
    const { fight } = this.game, it = fight.foes.find((f) => f.den === CHIEF && f.alive) ?? null;
    if (it) { this.seen = it; this.alone = 0; this.open = false; const left = it.hp / it.maxHp; this.pace = PACE[0] + (PACE[1] - PACE[0]) * (1 - left);
      if (left > .97) this.called = 0; else if (this.called < CALLS.length && left < CALLS[this.called]! && this.inside) { this.called++; this.game.sound('whistle', it.pos); for (const [a, c] of COMES) { const f = send(fight, 'shield', it.level, { x: x(a), y: Y + .05, z: z(c) }); f.awake = true; this.men.push(f); } }
    } else if (this.seen && !this.seen.alive) { this.open = true; this.pace = Math.max(0, this.pace - dt * 1.5); } else if (this.inside && (this.alone += dt) > EMPTY) { this.open = true; this.pace = 0; }
  }
  stop(): void { for (const f of this.men) if (f.alive) this.game.fight.remove?.(f); }
}
